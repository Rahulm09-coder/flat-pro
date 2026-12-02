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
 * Lightweight WebGL undulating ShaderGradient backdrop using the 3D cnoise
 * gradient algorithm with warm terracotta, sand & plaster tones.
 * Explicitly releases its WebGL context on unmount so React 19 StrictMode
 * remounts never exhaust browser WebGL context slots.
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

    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false })
      ?? canvas.getContext('webgl', { alpha: true, antialias: false, depth: false });

    if (!gl) {
      host.style.background = `radial-gradient(circle at 30% 30%, ${colorsRef.current[0]}, ${colorsRef.current[1]} 55%, ${colorsRef.current[2]})`;
      host.style.opacity = String(opacity);
      return;
    }

    host.replaceChildren(canvas);

    const vsSource = `
      attribute vec2 aPos;
      varying vec2 vUv;
      void main() {
        vUv = aPos * 0.5 + 0.5;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision mediump float;
      uniform float uTime;
      uniform float uSpeed;
      uniform vec3 uC1;
      uniform vec3 uC2;
      uniform vec3 uC3;
      uniform float uOpacity;
      varying vec2 vUv;
      ${SHADER_GRADIENT_NOISE_GLSL}
      void main() {
        float t = uTime * uSpeed;
        float wave = cnoise(vec3((vUv - 0.5) * 2.2, t));
        float mx = smoothstep(-0.7, 0.7, (vUv.x - 0.5) * 1.4 + wave * 0.65);
        float my = smoothstep(-0.7, 0.7, (vUv.y - 0.5) * 1.4 + wave * 0.45);
        vec3 base = mix(uC1, uC2, mx);
        vec3 finalCol = mix(base, uC3, my * 0.75);
        float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        finalCol += (grain - 0.5) * 0.02;
        gl_FragColor = vec4(finalCol, uOpacity);
      }
    `;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, vsSource);
    const fs = compile(gl.FRAGMENT_SHADER, fsSource);
    const prog = vs && fs ? gl.createProgram() : null;
    if (!prog || !vs || !fs) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      host.replaceChildren();
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      host.replaceChildren();
      return;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const locPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    const uTimeLoc = gl.getUniformLocation(prog, 'uTime');
    const uSpeedLoc = gl.getUniformLocation(prog, 'uSpeed');
    const uC1Loc = gl.getUniformLocation(prog, 'uC1');
    const uC2Loc = gl.getUniformLocation(prog, 'uC2');
    const uC3Loc = gl.getUniformLocation(prog, 'uC3');
    const uOpacityLoc = gl.getUniformLocation(prog, 'uOpacity');

    const c1 = new THREE.Color(colorsRef.current[0]);
    const c2 = new THREE.Color(colorsRef.current[1]);
    const c3 = new THREE.Color(colorsRef.current[2]);
    const t1 = new THREE.Color();
    const t2 = new THREE.Color();
    const t3 = new THREE.Color();

    const syncSize = () => {
      const w = Math.max(1, Math.round(host.clientWidth));
      const h = Math.max(1, Math.round(host.clientHeight));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    syncSize();

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(host);

    const resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(host);

    const startTime = performance.now();
    const renderFrame = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(renderFrame);
      if (!isVisible || document.hidden) return;

      const elapsed = (performance.now() - startTime) * 0.001;
      t1.set(colorsRef.current[0]);
      t2.set(colorsRef.current[1]);
      t3.set(colorsRef.current[2]);
      c1.lerp(t1, 0.05);
      c2.lerp(t2, 0.05);
      c3.lerp(t3, 0.05);

      gl.useProgram(prog);
      gl.uniform1f(uTimeLoc, elapsed);
      gl.uniform1f(uSpeedLoc, speed);
      gl.uniform3f(uC1Loc, c1.r, c1.g, c1.b);
      gl.uniform3f(uC2Loc, c2.r, c2.g, c2.b);
      gl.uniform3f(uC3Loc, c3.r, c3.g, c3.b);
      gl.uniform1f(uOpacityLoc, opacity);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
    renderFrame();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      resizeObserver.disconnect();
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      host.replaceChildren();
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
