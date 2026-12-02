import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SHADER_GRADIENT_NOISE_GLSL } from '../three/shaders';

interface ShaderGradientBackdropProps {
  colors?: [string, string, string];
  opacity?: number;
  speed?: number;
  className?: string;
}

/**
 * Living atmospheric ShaderGradient backdrop powered by the 3D cnoise
 * undulating surface algorithm using warm terracotta, sand & plaster tones.
 * Automatically pauses WebGL rendering when off-screen via IntersectionObserver.
 */
export function ShaderGradientBackdrop({
  colors = ['#E6D5C3', '#C86D51', '#F4EFEA'],
  opacity = 0.55,
  speed = 0.24,
  className = '',
}: ShaderGradientBackdropProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const colorsRef = useRef(colors);

  useEffect(() => {
    colorsRef.current = colors;
  }, [colors]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let isVisible = true;
    let rafId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      return;
    }

    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 30);
    camera.position.set(0, 0, 3.6);

    const uniforms = {
      uTime: { value: 0 },
      uSpeed: { value: speed },
      uC1: { value: new THREE.Color(colorsRef.current[0]) },
      uC2: { value: new THREE.Color(colorsRef.current[1]) },
      uC3: { value: new THREE.Color(colorsRef.current[2]) },
      uOpacity: { value: opacity },
    };

    const geometry = new THREE.PlaneGeometry(7.5, 5.2, 42, 32);
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `
        uniform float uTime;
        uniform float uSpeed;
        varying vec3 vPos;
        varying float vWave;
        ${SHADER_GRADIENT_NOISE_GLSL}
        void main() {
          float t = uTime * uSpeed;
          float n = cnoise(vec3(position.xy * 0.58, t));
          vWave = n;
          vec3 displaced = position + normal * n * 0.42;
          vPos = displaced;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uC1;
        uniform vec3 uC2;
        uniform vec3 uC3;
        uniform float uOpacity;
        varying vec3 vPos;
        varying float vWave;
        void main() {
          float mx = smoothstep(-2.4, 2.4, vPos.x + vWave * 0.9);
          float my = smoothstep(-1.8, 1.8, vPos.y + vWave * 0.55);
          vec3 base = mix(uC1, uC2, mx);
          vec3 finalCol = mix(base, uC3, my * 0.72);
          // Subtle warm film grain
          float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
          finalCol += (grain - 0.5) * 0.025;
          gl_FragColor = vec4(finalCol, uOpacity);
        }
      `,
    });

    const plane = new THREE.Mesh(geometry, material);
    plane.rotation.x = -0.22;
    scene.add(plane);

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(host);

    const resizeObserver = new ResizeObserver(() => {
      if (!host) return;
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(host);

    const clock = new THREE.Clock();
    const renderFrame = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(renderFrame);
      if (!isVisible || document.hidden) return;

      uniforms.uTime.value = clock.getElapsedTime();
      uniforms.uC1.value.lerp(new THREE.Color(colorsRef.current[0]), 0.04);
      uniforms.uC2.value.lerp(new THREE.Color(colorsRef.current[1]), 0.04);
      uniforms.uC3.value.lerp(new THREE.Color(colorsRef.current[2]), 0.04);
      renderer.render(scene, camera);
    };
    renderFrame();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      resizeObserver.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [opacity, speed]);

  return (
    <div
      ref={hostRef}
      className={`shader-gradient-backdrop ${className}`}
      aria-hidden="true"
    />
  );
}
