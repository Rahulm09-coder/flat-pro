import * as THREE from 'three';

export interface VolumetricSunbeamHandle {
  group: THREE.Group;
  update: (elapsedTime: number) => void;
  dispose: () => void;
}

export function createSunbeamShafts(): VolumetricSunbeamHandle {
  const group = new THREE.Group();
  group.name = 'VolumetricSunbeams';

  const vertexShader = `
    varying vec2 vUv;
    varying vec3 vNormalView;
    varying vec3 vViewPos;
    void main() {
      vUv = uv;
      vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
      vViewPos = -mvPos.xyz;
      vNormalView = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * mvPos;
    }
  `;

  const fragmentShader = `
    uniform float uTime;
    uniform float uOpacity;
    uniform vec3 uColor;
    varying vec2 vUv;
    varying vec3 vNormalView;
    varying vec3 vViewPos;

    void main() {
      float edgeX = smoothstep(0.0, 0.28, vUv.x) * smoothstep(1.0, 0.72, vUv.x);
      float edgeY = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
      float verticalDecay = pow(vUv.y, 0.65);

      vec3 viewDir = normalize(vViewPos);
      float facing = abs(dot(normalize(vNormalView), viewDir));
      float angleFade = smoothstep(0.08, 0.55, facing);

      float shimmer = 0.92 + 0.08 * sin(uTime * 0.45 + vUv.x * 4.0);
      float alpha = edgeX * edgeY * verticalDecay * angleFade * uOpacity * shimmer;
      gl_FragColor = vec4(uColor, alpha);
    }
  `;

  const uniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0.11 },
    uColor: { value: new THREE.Color('#FFD996') },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const shaftGeom = new THREE.PlaneGeometry(2.1, 4.8);

  const placements: Array<{
    pos: [number, number, number];
    rot: [number, number, number];
    scale?: [number, number, number];
  }> = [
      { pos: [2.65, 1.55, 2.7], rot: [0.05, 0.12, 0.68], scale: [1.0, 1.0, 1] },
      { pos: [2.55, 1.52, 0.95], rot: [0.04, 0.1, 0.68], scale: [1.15, 1.0, 1] },
      { pos: [2.6, 1.48, -0.55], rot: [0.04, 0.08, 0.68], scale: [0.95, 0.95, 1] },
      { pos: [2.95, 1.48, -4.65], rot: [0.05, 0.1, 0.72], scale: [0.85, 0.9, 1] },
      { pos: [0.25, 1.35, 8.65], rot: [-0.45, 0.25, 0.18], scale: [0.75, 0.65, 1] },
    ];

  placements.forEach((cfg) => {
    const mesh = new THREE.Mesh(shaftGeom, material);
    mesh.position.set(...cfg.pos);
    mesh.rotation.set(...cfg.rot);
    if (cfg.scale) mesh.scale.set(...cfg.scale);
    group.add(mesh);

    const cross = new THREE.Mesh(shaftGeom, material);
    cross.position.set(cfg.pos[0] - 0.12, cfg.pos[1], cfg.pos[2] + 0.05);
    cross.rotation.set(cfg.rot[0], cfg.rot[1] + 0.42, cfg.rot[2]);
    if (cfg.scale) cross.scale.set(cfg.scale[0] * 0.85, cfg.scale[1], 1);
    group.add(cross);
  });

  return {
    group,
    update: (elapsedTime: number) => {
      uniforms.uTime.value = elapsedTime;
    },
    dispose: () => {
      shaftGeom.dispose();
      material.dispose();
    },
  };
}

export interface DustMotesHandle {
  points: THREE.Points;
  update: (elapsedTime: number) => void;
  dispose: () => void;
}

export function createDustMotesSystem(spriteTexture: THREE.Texture): DustMotesHandle {
  const count = 240;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const zonePick = i % 5;
    let x = 0;
    const y = 0.4 + Math.random() * 2.3;
    let z = 0;

    if (zonePick === 0) {
      x = (Math.random() - 0.5) * 2.2;
      z = 4.5 + Math.random() * 5.2;
    } else if (zonePick === 1 || zonePick === 2) {
      x = -2.6 + Math.random() * 6.4;
      z = -1.2 + Math.random() * 5.2;
    } else if (zonePick === 3) {
      x = -3.4 + Math.random() * 7.2;
      z = -6.2 + Math.random() * 4.5;
    } else {
      x = -1.8 + Math.random() * 5.5;
      z = -9.6 + Math.random() * 2.8;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    phases[i] = Math.random() * Math.PI * 2;
    sizes[i] = 0.025 + Math.random() * 0.045;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const uniforms = {
    uTime: { value: 0 },
    uTexture: { value: spriteTexture },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      varying float vAlpha;

      void main() {
        vec3 pos = position;
        pos.y += sin(uTime * 0.32 + aPhase) * 0.14;
        pos.x += cos(uTime * 0.24 + aPhase * 1.3) * 0.11;
        pos.z += sin(uTime * 0.21 + aPhase * 0.7) * 0.09;

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        float dist = max(1.0, -mvPos.z);
        gl_PointSize = (aSize * 520.0) / dist;
        vAlpha = 0.28 + 0.24 * sin(uTime * 0.8 + aPhase * 2.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uTexture;
      varying float vAlpha;

      void main() {
        vec4 tex = texture2D(uTexture, gl_PointCoord);
        if (tex.a < 0.02) discard;
        gl_FragColor = vec4(tex.rgb, tex.a * vAlpha);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'GoldenDustMotes';

  return {
    points,
    update: (elapsedTime: number) => {
      uniforms.uTime.value = elapsedTime;
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * Shared 3D cnoise ShaderGradient atmospheric sky & portal veil.
 * Uses warm terracotta (#C86D51), sand (#E6D5C3), and plaster (#F4EFEA)
 * and transitions smoothly as the camera moves across apartment zones.
 */
export const SHADER_GRADIENT_NOISE_GLSL = `
  vec3 mod289v3(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289v4(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289v4(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  vec3 fade(vec3 t) { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }

  float cnoise(vec3 P) {
    vec3 Pi0 = floor(P);
    vec3 Pi1 = Pi0 + vec3(1.0);
    Pi0 = mod289v3(Pi0);
    Pi1 = mod289v3(Pi1);
    vec3 Pf0 = fract(P);
    vec3 Pf1 = Pf0 - vec3(1.0);
    vec4 ix = vec4(Pi0.x, Pi1.x, Pi0.x, Pi1.x);
    vec4 iy = vec4(Pi0.yy, Pi1.yy);
    vec4 iz0 = Pi0.zzzz;
    vec4 iz1 = Pi1.zzzz;

    vec4 ixy = permute(permute(ix) + iy);
    vec4 ixy0 = permute(ixy + iz0);
    vec4 ixy1 = permute(ixy + iz1);

    vec4 gx0 = ixy0 * (1.0 / 7.0);
    vec4 gy0 = fract(floor(gx0) * (1.0 / 7.0)) - 0.5;
    gx0 = fract(gx0);
    vec4 gz0 = vec4(0.5) - abs(gx0) - abs(gy0);
    vec4 sz0 = step(gz0, vec4(0.0));
    gx0 -= sz0 * (step(0.0, gx0) - 0.5);
    gy0 -= sz0 * (step(0.0, gy0) - 0.5);

    vec4 gx1 = ixy1 * (1.0 / 7.0);
    vec4 gy1 = fract(floor(gx1) * (1.0 / 7.0)) - 0.5;
    gx1 = fract(gx1);
    vec4 gz1 = vec4(0.5) - abs(gx1) - abs(gy1);
    vec4 sz1 = step(gz1, vec4(0.0));
    gx1 -= sz1 * (step(0.0, gx1) - 0.5);
    gy1 -= sz1 * (step(0.0, gy1) - 0.5);

    vec3 g000 = vec3(gx0.x, gy0.x, gz0.x);
    vec3 g100 = vec3(gx0.y, gy0.y, gz0.y);
    vec3 g010 = vec3(gx0.z, gy0.z, gz0.z);
    vec3 g110 = vec3(gx0.w, gy0.w, gz0.w);
    vec3 g001 = vec3(gx1.x, gy1.x, gz1.x);
    vec3 g101 = vec3(gx1.y, gy1.y, gz1.y);
    vec3 g011 = vec3(gx1.z, gy1.z, gz1.z);
    vec3 g111 = vec3(gx1.w, gy1.w, gz1.w);

    vec4 norm0 = taylorInvSqrt(vec4(dot(g000, g000), dot(g010, g010), dot(g100, g100), dot(g110, g110)));
    g000 *= norm0.x; g010 *= norm0.y; g100 *= norm0.z; g110 *= norm0.w;
    vec4 norm1 = taylorInvSqrt(vec4(dot(g001, g001), dot(g011, g011), dot(g101, g101), dot(g111, g111)));
    g001 *= norm1.x; g011 *= norm1.y; g101 *= norm1.z; g111 *= norm1.w;

    float n000 = dot(g000, Pf0);
    float n100 = dot(g100, vec3(Pf1.x, Pf0.yz));
    float n010 = dot(g010, vec3(Pf0.x, Pf1.y, Pf0.z));
    float n110 = dot(g110, vec3(Pf1.xy, Pf0.z));
    float n001 = dot(g001, vec3(Pf0.xy, Pf1.z));
    float n101 = dot(g101, vec3(Pf1.x, Pf0.y, Pf1.z));
    float n011 = dot(g011, vec3(Pf0.x, Pf1.yz));
    float n111 = dot(g111, Pf1);

    vec3 fade_xyz = fade(Pf0);
    vec4 n_z = mix(vec4(n000, n100, n010, n110), vec4(n001, n101, n011, n111), fade_xyz.z);
    vec2 n_yz = mix(n_z.xy, n_z.zw, fade_xyz.y);
    return 2.2 * mix(n_yz.x, n_yz.y, fade_xyz.x);
  }
`;

export interface GoldenSkyAtmosphereHandle {
  mesh: THREE.Mesh;
  portalGlowPlane: THREE.Mesh;
  update: (elapsedTime: number, roadProgress: number) => void;
  dispose: () => void;
}

export function createGoldenSkyDome(): GoldenSkyAtmosphereHandle {
  const skyGeom = new THREE.SphereGeometry(56, 36, 22);
  const uniforms = {
    uTime: { value: 0 },
    uRoadT: { value: 0 },
    uColorSand: { value: new THREE.Color('#E6D5C3') },
    uColorTerracotta: { value: new THREE.Color('#C86D51') },
    uColorPlaster: { value: new THREE.Color('#F4EFEA') },
    uColorAmber: { value: new THREE.Color('#F2C58A') },
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uRoadT;
      uniform vec3 uColorSand;
      uniform vec3 uColorTerracotta;
      uniform vec3 uColorPlaster;
      uniform vec3 uColorAmber;
      varying vec3 vWorldPos;
      ${SHADER_GRADIENT_NOISE_GLSL}

      void main() {
        vec3 dir = normalize(vWorldPos);
        float wave = cnoise(vec3(dir.xz * 2.2, uTime * 0.08 + uRoadT * 0.9)) * 0.5 + 0.5;
        float h = clamp(dir.y * 1.45 + 0.15, 0.0, 1.0);

        vec3 horizon = mix(uColorAmber, uColorTerracotta, wave * 0.42 + uRoadT * 0.18);
        vec3 mid = mix(uColorSand, uColorPlaster, wave * 0.6);
        vec3 zenith = mix(uColorSand, vec3(0.83, 0.65, 0.51), 0.4 + 0.25 * wave);

        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.35, h));
        col = mix(col, zenith, smoothstep(0.35, 0.92, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(skyGeom, skyMat);
  mesh.name = 'GoldenHourShaderGradientSky';

  // Soft living ShaderGradient aura just inside the frosted doorway sidelight (visible in Resting Portal)
  const portalPlaneGeom = new THREE.PlaneGeometry(0.95, 2.38, 12, 18);
  const portalPlaneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: uniforms.uTime,
      uColor1: uniforms.uColorSand,
      uColor2: uniforms.uColorTerracotta,
      uColor3: uniforms.uColorPlaster,
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vNoise;
      ${SHADER_GRADIENT_NOISE_GLSL}
      void main() {
        vUv = uv;
        float n = cnoise(vec3(position.xy * 1.8, uTime * 0.28));
        vNoise = n;
        vec3 displaced = position + normal * n * 0.04;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor1;
      uniform vec3 uColor2;
      uniform vec3 uColor3;
      varying vec2 vUv;
      varying float vNoise;
      void main() {
        float mixA = smoothstep(-0.6, 0.6, vNoise + (vUv.x - 0.5));
        float mixB = smoothstep(0.0, 1.0, vUv.y + vNoise * 0.25);
        vec3 col = mix(mix(uColor1, uColor2, mixA), uColor3, mixB * 0.72);
        float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x)
                   * smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
        gl_FragColor = vec4(col, 0.42 * edge);
      }
    `,
  });

  const portalGlowPlane = new THREE.Mesh(portalPlaneGeom, portalPlaneMat);
  portalGlowPlane.position.set(1.03, 1.24, 7.82);
  portalGlowPlane.name = 'PortalShaderGradientGlow';

  return {
    mesh,
    portalGlowPlane,
    update: (elapsedTime: number, roadProgress: number) => {
      uniforms.uTime.value = elapsedTime;
      uniforms.uRoadT.value = roadProgress;
    },
    dispose: () => {
      skyGeom.dispose();
      skyMat.dispose();
      portalPlaneGeom.dispose();
      portalPlaneMat.dispose();
    },
  };
}
