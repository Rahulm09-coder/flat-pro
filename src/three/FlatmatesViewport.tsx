import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  ANCHOR_PINS,
  ROOM_ZONES,
  type AnchorPinConfig,
  type RoomZoneId,
} from '../data/apartmentData';
import { createApartmentTextures } from './textures';
import {
  createDustMotesSystem,
  createGoldenSkyDome,
  createSunbeamShafts,
} from './shaders';
import { checkManifestAndBuildApartment, loadOptionalGlbOverride } from './apartmentBuilder';
import { createCameraRailRig } from './cameraRig';

gsap.registerPlugin(ScrollTrigger);

export type ExperiencePhase = 'portal' | 'entering' | 'tour';

export interface TourController {
  jumpToProgress: (progress: number) => void;
  jumpToZone: (zoneId: RoomZoneId) => void;
  focusPin: (pin: AnchorPinConfig | null) => void;
  loadGlbFile: (file: File) => Promise<boolean>;
}

interface FlatmatesViewportProps {
  phase: ExperiencePhase;
  activePin: AnchorPinConfig | null;
  spinMode: boolean;
  onPhaseChange: (next: ExperiencePhase) => void;
  onEntranceTick: (progress: number) => void;
  onRoadProgress: (progress: number, zoneId: RoomZoneId) => void;
  onSelectPin: (pin: AnchorPinConfig) => void;
  onSpinModeChange: (active: boolean) => void;
  onUserScrollRelease?: () => void;
  onReady: (controller: TourController) => void;
  scrollTrackRef: React.RefObject<HTMLDivElement | null>;
}

function getZoneFromProgress(progress: number): RoomZoneId {
  for (let i = ROOM_ZONES.length - 1; i >= 0; i--) {
    const z = ROOM_ZONES[i];
    if (progress >= z.range[0] - 0.005) {
      return z.id;
    }
  }
  return 'entry';
}

export function FlatmatesViewport({
  phase,
  activePin,
  spinMode,
  onPhaseChange,
  onEntranceTick,
  onRoadProgress,
  onSelectPin,
  onSpinModeChange,
  onUserScrollRelease,
  onReady,
  scrollTrackRef,
}: FlatmatesViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pinLayerRef = useRef<HTMLDivElement | null>(null);
  const pinButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Mutable animation state read by the 60fps Three.js loop
  const stateRef = useRef({
    phase: phase as ExperiencePhase,
    entranceT: 0,
    roadT: 0,
    doorAngle: 0,
    focusMix: 0,
    activePin: null as AnchorPinConfig | null,
    targetPinPos: new THREE.Vector3(),
    targetPinLook: new THREE.Vector3(),
    spinMode: false,
    spinMix: 0,
    spinYaw: 0,
    spinPitch: 0.05,
    spinYawVel: 0,
    spinPitchVel: 0,
    spinCenter: new THREE.Vector3(-0.35, 1.32, 1.45),
    spinRadius: 1.65,
    pointerX: 0,
    pointerY: 0,
    smoothPointerX: 0,
    smoothPointerY: 0,
    lastZoneId: 'entry' as RoomZoneId,
    currentCamPos: new THREE.Vector3(0, 1.56, 10.65),
  });

  const lenisRef = useRef<Lenis | null>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const entranceTlRef = useRef<gsap.core.Tween | null>(null);
  const focusTweenRef = useRef<gsap.core.Tween | null>(null);
  const sceneRigRef = useRef<Awaited<ReturnType<typeof checkManifestAndBuildApartment>> | null>(null);

  const callbacksRef = useRef({
    onPhaseChange,
    onEntranceTick,
    onRoadProgress,
    onSelectPin,
    onSpinModeChange,
    onUserScrollRelease,
    onReady,
  });
  useEffect(() => {
    callbacksRef.current = {
      onPhaseChange,
      onEntranceTick,
      onRoadProgress,
      onSelectPin,
      onSpinModeChange,
      onUserScrollRelease,
      onReady,
    };
  });

  // Sync 360 Spin mode activation & initialize seamless spherical orbit around current room
  useEffect(() => {
    const st = stateRef.current;
    const wasSpinning = st.spinMode;
    st.spinMode = spinMode;

    if (spinMode && !wasSpinning) {
      const zoneCfg =
        ROOM_ZONES.find((z) => z.id === st.lastZoneId) ?? ROOM_ZONES[1];
      st.spinCenter.set(...zoneCfg.orbitCenter);
      st.spinRadius = zoneCfg.orbitRadius;
      const dx = st.currentCamPos.x - st.spinCenter.x;
      const dz = st.currentCamPos.z - st.spinCenter.z;
      st.spinYaw = Math.atan2(dx, dz);
      st.spinPitch = THREE.MathUtils.clamp(
        (st.currentCamPos.y - st.spinCenter.y) * 0.25,
        -0.2,
        0.25
      );
      st.spinYawVel = 0.008; // Gentle initial turn cue
      st.spinPitchVel = 0;
    }
  }, [spinMode]);

  // Sync React phase transitions into GSAP entrance / Lenis scroll rig
  useEffect(() => {
    const st = stateRef.current;
    st.phase = phase;

    if (phase === 'portal') {
      entranceTlRef.current?.kill();
      focusTweenRef.current?.kill();
      st.entranceT = 0;
      st.roadT = 0;
      st.doorAngle = 0;
      st.focusMix = 0;
      st.spinMode = false;
      st.spinMix = 0;
      st.activePin = null;
      window.scrollTo(0, 0);
      return;
    }

    if (phase === 'entering') {
      entranceTlRef.current?.kill();
      st.entranceT = 0;
      st.focusMix = 0;
      st.spinMode = false;
      st.spinMix = 0;
      st.activePin = null;
      window.scrollTo(0, 0);

      const proxy = { t: 0 };
      entranceTlRef.current = gsap.to(proxy, {
        t: 1,
        duration: 5.2,
        ease: 'power2.inOut',
        onUpdate: () => {
          st.entranceT = proxy.t;
          callbacksRef.current.onEntranceTick(proxy.t);
        },
        onComplete: () => {
          st.entranceT = 1;
          st.roadT = 0;
          callbacksRef.current.onEntranceTick(1);
          callbacksRef.current.onPhaseChange('tour');
        },
      });
      return;
    }

    if (phase === 'tour') {
      entranceTlRef.current?.kill();
      st.entranceT = 1;
      st.doorAngle = 1.62;
    }
  }, [phase]);

  // Focus camera smoothly on a clicked 3D pin
  useEffect(() => {
    const st = stateRef.current;
    focusTweenRef.current?.kill();

    if (activePin) {
      st.activePin = activePin;
      st.targetPinPos.set(...activePin.focusCameraPos);
      st.targetPinLook.set(...activePin.focusLookAt);
      const proxy = { mix: st.focusMix };
      focusTweenRef.current = gsap.to(proxy, {
        mix: 1,
        duration: 0.85,
        ease: 'power3.out',
        onUpdate: () => {
          st.focusMix = proxy.mix;
        },
      });
    } else {
      const proxy = { mix: st.focusMix };
      focusTweenRef.current = gsap.to(proxy, {
        mix: 0,
        duration: 0.7,
        ease: 'power2.out',
        onUpdate: () => {
          st.focusMix = proxy.mix;
        },
        onComplete: () => {
          st.activePin = null;
        },
      });
    }
  }, [activePin]);

  // Lenis + ScrollTrigger lifecycle when phase === 'tour'
  useEffect(() => {
    if (phase !== 'tour') {
      scrollTriggerRef.current?.kill();
      scrollTriggerRef.current = null;
      lenisRef.current?.destroy();
      lenisRef.current = null;
      return;
    }

    const track = scrollTrackRef.current;
    if (!track) return;

    const lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;

    const onLenisScroll = () => {
      ScrollTrigger.update();
      if (Math.abs(lenis.velocity) > 0.35) {
        if (stateRef.current.activePin) {
          callbacksRef.current.onUserScrollRelease?.();
        }
        if (stateRef.current.spinMode) {
          callbacksRef.current.onSpinModeChange(false);
        }
      }
    };
    lenis.on('scroll', onLenisScroll);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    const stTrigger = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        const p = THREE.MathUtils.clamp(self.progress, 0, 1);
        stateRef.current.roadT = p;
        const zone = getZoneFromProgress(p);
        stateRef.current.lastZoneId = zone;
        callbacksRef.current.onRoadProgress(p, zone);
      },
    });
    scrollTriggerRef.current = stTrigger;
    ScrollTrigger.refresh();

    return () => {
      gsap.ticker.remove(tickerFn);
      stTrigger.kill();
      scrollTriggerRef.current = null;
      lenis.off('scroll', onLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [phase, scrollTrackRef]);

  // Core Three.js scene, lighting, textures, shaders, and 60fps loop
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, width < 768 ? 1.5 : 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.replaceChildren();
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EEDCC4');
    scene.fog = new THREE.FogExp2('#EBD5B9', 0.011);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.24;

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.12, 120);
    const updateResponsiveFov = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      camera.aspect = aspect;
      camera.fov = aspect < 0.85 ? THREE.MathUtils.clamp(46 + (0.88 - aspect) * 34, 46, 62) : 46;
      camera.updateProjectionMatrix();
    };
    updateResponsiveFov(width, height);

    const hemi = new THREE.HemisphereLight('#FFF3DC', '#9C734E', 0.92);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#FFD18C', 3.15);
    sun.position.set(13.5, 6.8, 2.8);
    sun.target.position.set(-0.5, 0.4, -0.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1.0;
    sun.shadow.camera.far = 36;
    sun.shadow.camera.left = -11;
    sun.shadow.camera.right = 11;
    sun.shadow.camera.top = 10;
    sun.shadow.camera.bottom = -10;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.022;
    scene.add(sun, sun.target);

    const foyerWarmLight = new THREE.PointLight('#FFDFB0', 1.9, 11.5, 1.75);
    foyerWarmLight.position.set(0.15, 2.55, 5.2);
    const kitchenWarmLight = new THREE.PointLight('#FFE2B8', 1.65, 9.5, 1.75);
    kitchenWarmLight.position.set(-1.7, 2.45, -3.5);
    const balconyWarmLight = new THREE.PointLight('#FFC374', 2.0, 10.5, 1.75);
    balconyWarmLight.position.set(1.3, 2.45, -7.8);
    scene.add(foyerWarmLight, kitchenWarmLight, balconyWarmLight);

    const textures = createApartmentTextures();
    const skyDome = createGoldenSkyDome();
    const sunbeams = createSunbeamShafts();
    const dustMotes = createDustMotesSystem(textures.dustParticle);
    const cameraRig = createCameraRailRig();

    scene.add(skyDome.mesh, skyDome.portalGlowPlane, sunbeams.group, dustMotes.points);

    checkManifestAndBuildApartment(textures).then((rig) => {
      if (disposed) {
        rig.dispose();
        return;
      }
      sceneRigRef.current = rig;
      scene.add(rig.root);
    });

    const controller: TourController = {
      jumpToProgress: (progress: number) => {
        const clamped = THREE.MathUtils.clamp(progress, 0, 1);
        const track = scrollTrackRef.current;
        if (lenisRef.current && track) {
          const maxScroll = Math.max(1, track.scrollHeight - window.innerHeight);
          lenisRef.current.scrollTo(clamped * maxScroll, { duration: 1.25 });
        } else {
          stateRef.current.roadT = clamped;
          callbacksRef.current.onRoadProgress(clamped, getZoneFromProgress(clamped));
        }
      },
      jumpToZone: (zoneId: RoomZoneId) => {
        const zone = ROOM_ZONES.find((z) => z.id === zoneId);
        if (!zone) return;
        controller.jumpToProgress(zone.scrollTarget);
      },
      focusPin: (pin: AnchorPinConfig | null) => {
        if (pin) {
          callbacksRef.current.onSelectPin(pin);
        }
      },
      loadGlbFile: async (file: File) => {
        const url = URL.createObjectURL(file);
        const loaded = await loadOptionalGlbOverride(url);
        URL.revokeObjectURL(url);
        if (loaded && sceneRigRef.current) {
          sceneRigRef.current.root.clear();
          sceneRigRef.current.root.add(loaded);
          sceneRigRef.current.isCustomGlb = true;
          return true;
        }
        return false;
      },
    };
    callbacksRef.current.onReady(controller);

    // Drag gesture tracking for 360° Spin (respecting vertical page scroll on touch!)
    const drag = {
      active: false,
      pointerId: -1,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      locked: 'undecided' as 'undecided' | 'spin' | 'scroll',
      pointerType: 'mouse',
    };

    const onPointerDown = (e: PointerEvent) => {
      const st = stateRef.current;
      if (st.phase !== 'tour' || st.activePin) return;
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.pointerType = e.pointerType;
      drag.locked = st.spinMode ? 'spin' : 'undecided';
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      stateRef.current.pointerX = nx;
      stateRef.current.pointerY = ny;

      if (!drag.active || e.pointerId !== drag.pointerId) return;
      const st = stateRef.current;
      if (st.phase !== 'tour' || st.activePin) return;

      const totalDx = e.clientX - drag.startX;
      const totalDy = e.clientY - drag.startY;

      if (drag.locked === 'undecided') {
        if (drag.pointerType === 'mouse' && Math.hypot(totalDx, totalDy) > 5) {
          drag.locked = 'spin';
          if (!st.spinMode) callbacksRef.current.onSpinModeChange(true);
        } else if (drag.pointerType !== 'mouse') {
          // On touch, only engage horizontal 360° spin if clearly horizontal, leaving vertical scroll free
          if (Math.abs(totalDx) > Math.abs(totalDy) * 1.35 && Math.abs(totalDx) > 10) {
            drag.locked = 'spin';
            if (!st.spinMode) callbacksRef.current.onSpinModeChange(true);
          } else if (Math.abs(totalDy) > 10) {
            drag.locked = 'scroll';
            drag.active = false;
            return;
          } else {
            return;
          }
        } else {
          return;
        }
      }

      if (drag.locked === 'spin') {
        const dx = e.clientX - drag.lastX;
        const dy = e.clientY - drag.lastY;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;

        st.spinYawVel = -dx * 0.0052;
        if (drag.pointerType === 'mouse' || st.spinMode) {
          st.spinPitchVel = -dy * 0.0028;
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId === drag.pointerId) {
        drag.active = false;
        drag.locked = 'undecided';
      }
    };

    container.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 768 ? 1.5 : 2));
      renderer.setSize(w, h);
      updateResponsiveFov(w, h);
      ScrollTrigger.refresh();
    };
    window.addEventListener('resize', onResize);

    const basePos = new THREE.Vector3();
    const baseLook = new THREE.Vector3();
    const spinPos = new THREE.Vector3();
    const spinLook = new THREE.Vector3();
    const finalPos = new THREE.Vector3();
    const finalLook = new THREE.Vector3();
    const projVec = new THREE.Vector3();
    const pinWorldVec = new THREE.Vector3();
    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;

      st.smoothPointerX += (st.pointerX - st.smoothPointerX) * 0.055;
      st.smoothPointerY += (st.pointerY - st.smoothPointerY) * 0.055;

      skyDome.update(elapsed, st.roadT);
      sunbeams.update(elapsed);
      dustMotes.update(elapsed);

      if (sceneRigRef.current) {
        const rig = sceneRigRef.current;
        rig.monsteraGroups.forEach((plant, idx) => {
          plant.rotation.z = Math.sin(elapsed * 0.8 + idx) * 0.012;
        });
        rig.stringBulbs.forEach((bulb, idx) => {
          const mat = bulb.material as THREE.MeshStandardMaterial;
          if (idx === 0) {
            mat.emissiveIntensity = 2.0 + Math.sin(elapsed * 2.2) * 0.25;
          }
        });
      }

      if (st.phase === 'portal') {
        const doorAngle = cameraRig.sampleEntrance(0, basePos, baseLook);
        if (sceneRigRef.current) {
          sceneRigRef.current.doorPivot.rotation.y = doorAngle;
        }
        skyDome.portalGlowPlane.visible = true;
        finalPos.copy(basePos);
        finalPos.x += st.smoothPointerX * 0.06;
        finalPos.y += -st.smoothPointerY * 0.035 + Math.sin(elapsed * 0.7) * 0.012;
        finalLook.copy(baseLook);
        finalLook.x += st.smoothPointerX * 0.09;
        finalLook.y += -st.smoothPointerY * 0.04;
      } else if (st.phase === 'entering') {
        const doorAngle = cameraRig.sampleEntrance(st.entranceT, basePos, baseLook);
        if (sceneRigRef.current) {
          sceneRigRef.current.doorPivot.rotation.y = doorAngle;
        }
        skyDome.portalGlowPlane.visible = st.entranceT < 0.7;
        finalPos.copy(basePos);
        finalLook.copy(baseLook);
      } else {
        if (sceneRigRef.current) {
          sceneRigRef.current.doorPivot.rotation.y = 1.62;
        }
        skyDome.portalGlowPlane.visible = false;
        cameraRig.samplePageRoad(st.roadT, basePos, baseLook);
        finalPos.copy(basePos);
        finalLook.copy(baseLook);

        // Smooth 360° Spin inertia blend
        const targetSpinMix = st.spinMode && !st.activePin ? 1 : 0;
        st.spinMix += (targetSpinMix - st.spinMix) * 0.09;

        if (st.spinMix > 0.001) {
          st.spinYaw += st.spinYawVel;
          st.spinPitch = THREE.MathUtils.clamp(st.spinPitch + st.spinPitchVel, -0.3, 0.4);
          st.spinYawVel *= 0.92;
          st.spinPitchVel *= 0.9;

          const cosP = Math.cos(st.spinPitch);
          const r = st.spinRadius;
          spinPos.set(
            st.spinCenter.x + Math.sin(st.spinYaw) * cosP * r,
            THREE.MathUtils.clamp(
              st.spinCenter.y + Math.sin(st.spinPitch) * r * 0.6 + 0.16,
              0.74,
              2.55
            ),
            st.spinCenter.z + Math.cos(st.spinYaw) * cosP * r
          );
          spinLook.copy(st.spinCenter);
          finalPos.lerp(spinPos, st.spinMix);
          finalLook.lerp(spinLook, st.spinMix);
        }

        const parallaxScale = (1 - st.focusMix) * (1 - st.spinMix);
        finalPos.x += st.smoothPointerX * 0.055 * parallaxScale;
        finalPos.y += -st.smoothPointerY * 0.03 * parallaxScale;
        finalLook.x += st.smoothPointerX * 0.09 * parallaxScale;

        if (st.focusMix > 0.001 && st.activePin) {
          finalPos.lerp(st.targetPinPos, st.focusMix);
          finalLook.lerp(st.targetPinLook, st.focusMix);
        }
      }

      st.currentCamPos.copy(finalPos);
      camera.position.copy(finalPos);
      camera.lookAt(finalLook);

      renderer.render(scene, camera);

      if (pinLayerRef.current) {
        const vpW = renderer.domElement.clientWidth;
        const vpH = renderer.domElement.clientHeight;
        const showPins = st.phase === 'tour' && !st.spinMode;

        ANCHOR_PINS.forEach((pin) => {
          const el = pinButtonRefs.current[pin.id];
          if (!el) return;

          if (!showPins) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            return;
          }

          const delta = Math.abs(st.roadT - pin.zoneProgress);
          const isFocused = st.activePin?.id === pin.id;
          const zoneVisible = isFocused || delta < 0.22;

          pinWorldVec.set(pin.worldPos[0], pin.worldPos[1], pin.worldPos[2]);
          projVec.copy(pinWorldVec).project(camera);

          const inFront = projVec.z > -1 && projVec.z < 1;
          const sx = (projVec.x * 0.5 + 0.5) * vpW;
          const sy = (-projVec.y * 0.5 + 0.5) * vpH;
          const onScreen = sx > 44 && sx < vpW - 44 && sy > 66 && sy < vpH - 96;

          if (!zoneVisible || !inFront || !onScreen) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            return;
          }

          const fade = isFocused ? 1 : THREE.MathUtils.clamp(1 - (delta - 0.1) / 0.12, 0.25, 1);
          el.style.opacity = String(fade);
          el.style.pointerEvents = 'auto';
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        });
      }
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', onResize);
      sceneRigRef.current?.dispose();
      sunbeams.dispose();
      dustMotes.dispose();
      skyDome.dispose();
      textures.dispose();
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.forceContextLoss();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollTrackRef]);

  return (
    <div className="viewport-fixed">
      <div
        ref={containerRef}
        className={`webgl-canvas-host ${phase === 'tour' && !activePin ? 'is-draggable' : ''} ${spinMode ? 'is-spinning' : ''}`}
        aria-label="3D Flatmates Apartment Tour"
      />

      <div ref={pinLayerRef} className="pin-overlay-layer" aria-hidden={phase !== 'tour' || spinMode}>
        {ANCHOR_PINS.map((pin) => {
          const isSelected = activePin?.id === pin.id;
          return (
            <button
              key={pin.id}
              ref={(node) => {
                pinButtonRefs.current[pin.id] = node;
              }}
              type="button"
              className={`anchor-pin ${isSelected ? 'is-selected' : ''}`}
              onClick={() => onSelectPin(pin)}
              style={{ opacity: 0, pointerEvents: 'none' }}
            >
              <span className="anchor-pin__dot" />
              <span className="anchor-pin__card">
                <span className="anchor-pin__badge">{pin.badge}</span>
                <span className="anchor-pin__title">{pin.title}</span>
              </span>
              <span className="anchor-pin__stem" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
