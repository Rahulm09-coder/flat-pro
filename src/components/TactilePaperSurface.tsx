import { useEffect, useRef, useState } from 'react';
import {
  DitheringShapes,
  DitheringTypes,
  ShaderFitOptions,
  ShaderMount,
  defaultObjectSizing,
  defaultPatternSizing,
  ditheringFragmentShader,
  emptyPixel,
  getShaderColorFromString,
  getShaderNoiseTexture,
  paperTextureFragmentShader,
} from '@paper-design/shaders';

export type PaperOverlayVariant = 'paper' | 'dither';

interface TactilePaperSurfaceProps {
  variant?: PaperOverlayVariant;
  animated?: boolean;
  className?: string;
}

// Keep active Paper Shader WebGL2 contexts strictly bounded so main 3D & Globe contexts stay healthy
const MAX_ACTIVE_PAPER_SHADERS = 2;
let activePaperShaderCount = 0;

/**
 * Tactile architectural Paper Shader overlay powered by @paper-design/shaders.
 * - Uses IntersectionObserver to mount only while visible.
 * - Cancels cleanly across React 19 StrictMode double-mounts without leaking WebGL2 contexts.
 * - Falls back smoothly to CSS architectural grain if WebGL2 context budget is reached.
 */
export function TactilePaperSurface({
  variant = 'paper',
  animated = false,
  className = '',
}: TactilePaperSurfaceProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin: '60px', threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = hostRef.current;
    if (!inView || !el) return;

    if (activePaperShaderCount >= MAX_ACTIVE_PAPER_SHADERS) {
      el.classList.add('is-fallback');
      return;
    }

    let cancelled = false;
    let mount: ShaderMount | null = null;
    let counted = false;

    const init = async () => {
      try {
        if (variant === 'dither') {
          if (cancelled || activePaperShaderCount >= MAX_ACTIVE_PAPER_SHADERS) {
            if (!cancelled) el.classList.add('is-fallback');
            return;
          }
          activePaperShaderCount++;
          counted = true;
          mount = new ShaderMount(
            el,
            ditheringFragmentShader,
            {
              u_colorBack: getShaderColorFromString('#FBF8F2'),
              u_colorFront: getShaderColorFromString('#C86D51'),
              u_shape: DitheringShapes.warp,
              u_type: DitheringTypes['4x4'],
              u_pxSize: 2,
              u_fit: ShaderFitOptions[defaultPatternSizing.fit],
              u_scale: 0.85,
              u_rotation: defaultPatternSizing.rotation,
              u_offsetX: defaultPatternSizing.offsetX,
              u_offsetY: defaultPatternSizing.offsetY,
              u_originX: defaultPatternSizing.originX,
              u_originY: defaultPatternSizing.originY,
              u_worldWidth: defaultPatternSizing.worldWidth,
              u_worldHeight: defaultPatternSizing.worldHeight,
            },
            undefined,
            animated ? 0.16 : 0,
            0,
            1,
            800000
          );
          el.classList.remove('is-fallback');
          return;
        }

        const blankImg = new Image();
        blankImg.src = emptyPixel;
        const noiseImg = getShaderNoiseTexture();
        await Promise.all([
          blankImg.decode().catch(() => undefined),
          noiseImg ? noiseImg.decode().catch(() => undefined) : Promise.resolve(),
        ]);

        if (cancelled || activePaperShaderCount >= MAX_ACTIVE_PAPER_SHADERS) {
          if (!cancelled) el.classList.add('is-fallback');
          return;
        }
        activePaperShaderCount++;
        counted = true;
        mount = new ShaderMount(
          el,
          paperTextureFragmentShader,
          {
            u_image: blankImg,
            u_isImage: false,
            u_colorBack: getShaderColorFromString('#F4EFE6'),
            u_colorPaper: getShaderColorFromString('#FBF8F2'),
            u_colorShadow: getShaderColorFromString('#D7C7B2'),
            u_blending: 1,
            u_distortion: 0.25,
            u_clip: false,
            u_angle: 300,
            u_seed: 42,
            u_roughness: 0.42,
            u_roughnessSize: 0.55,
            u_roughnessRows: 0,
            u_fiber: 0.28,
            u_fiberSize: 0.4,
            u_folds: 0.08,
            u_foldSizeX: 1,
            u_foldSizeY: 1,
            u_foldOffsetX: 0,
            u_foldOffsetY: 0,
            u_wrinkles: 0.35,
            u_wrinkleSize: 0.65,
            u_crumples: 0.14,
            u_crumpleCount: 5,
            u_drops: 0.06,
            ...(noiseImg ? { u_noiseTexture: noiseImg } : {}),
            u_fit: ShaderFitOptions.cover,
            u_scale: 1,
            u_rotation: defaultObjectSizing.rotation,
            u_offsetX: defaultObjectSizing.offsetX,
            u_offsetY: defaultObjectSizing.offsetY,
            u_originX: defaultObjectSizing.originX,
            u_originY: defaultObjectSizing.originY,
            u_worldWidth: defaultObjectSizing.worldWidth,
            u_worldHeight: defaultObjectSizing.worldHeight,
          },
          undefined,
          0,
          0,
          1,
          800000,
          ['u_image']
        );
        el.classList.remove('is-fallback');
      } catch {
        if (counted) {
          activePaperShaderCount = Math.max(0, activePaperShaderCount - 1);
          counted = false;
        }
        if (!cancelled) el.classList.add('is-fallback');
      }
    };

    void init();

    return () => {
      cancelled = true;
      if (mount) {
        mount.dispose();
        mount = null;
      }
      if (counted) {
        activePaperShaderCount = Math.max(0, activePaperShaderCount - 1);
      }
    };
  }, [inView, variant, animated]);

  return (
    <div
      ref={hostRef}
      className={`tactile-paper-overlay ${variant === 'dither' ? 'is-dither' : 'is-paper'} ${className}`}
      aria-hidden="true"
    />
  );
}
