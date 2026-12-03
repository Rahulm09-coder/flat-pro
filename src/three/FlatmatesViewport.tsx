import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  ANCHOR_PINS,
  INITIAL_CANDIDATES,
  QUIET_MODES,
  ROOM_ZONES,
  type AnchorPinConfig,
  type ExpenseItem,
  type QuietModeId,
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
import { TactilePaperSurface } from '../components/TactilePaperSurface';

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
  selectedCandidateId: string;
  expenses: ExpenseItem[];
  monthlyRent: number;
  quietMode: QuietModeId;
  onPhaseChange: (next: ExperiencePhase) => void;
  onEntranceTick: (progress: number) => void;
  onRoadProgress: (progress: number, zoneId: RoomZoneId) => void;
  onSelectPin: (pin: AnchorPinConfig) => void;
  onSelectRoommateCard: (candidateId: string) => void;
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
  selectedCandidateId,
  expenses,
  monthlyRent,
  quietMode,
  onPhaseChange,
  onEntranceTick,
  onRoadProgress,
  onSelectPin,
  onSelectRoommateCard,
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
    targetRoadT: 0,
    smoothRoadT: 0,
    doorAngle: 0,
    focusMix: 0,
    activePin: null as AnchorPinConfig | null,
    selectedCandidateId,
    hoveredCardId: null as string | null,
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
    dampedCamPos: new THREE.Vector3(0, 1.56, 10.65),
    dampedCamLook: new THREE.Vector3(0, 1.58, 6.2),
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
    onSelectRoommateCard,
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
      onSelectRoommateCard,
      onSpinModeChange,
      onUserScrollRelease,
      onReady,
    };
  });

  useEffect(() => {
    stateRef.current.selectedCandidateId = selectedCandidateId;
  }, [selectedCandidateId]);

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
      st.spinYawVel = 0.008;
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
      st.targetRoadT = 0;
      st.smoothRoadT = 0;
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
      st.targetRoadT = 0;
      st.smoothRoadT = 0;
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
          st.targetRoadT = 0;
          st.smoothRoadT = 0;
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

  // Focus camera smoothly on a clicked editorial 3D pin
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
        duration: 0.9,
        ease: 'power3.out',
        onUpdate: () => {
          st.focusMix = proxy.mix;
        },
      });
    } else {
      const proxy = { mix: st.focusMix };
      focusTweenRef.current = gsap.to(proxy, {
        mix: 0,
        duration: 0.72,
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
      duration: 1.3,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;

    const onLenisScroll = () => {
      ScrollTrigger.update();
      if (Math.abs(lenis.velocity) > 0.32) {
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
        stateRef.current.targetRoadT = p;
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
    let baseResponsiveFov = 46;
    const updateResponsiveFov = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      camera.aspect = aspect;
      baseResponsiveFov =
        aspect < 0.85 ? THREE.MathUtils.clamp(46 + (0.88 - aspect) * 34, 46, 62) : 46;
      camera.fov = baseResponsiveFov;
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
          stateRef.current.targetRoadT = clamped;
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

    const raycaster = new THREE.Raycaster();
    const ndcPointer = new THREE.Vector2();

    const drag = {
      active: false,
      moved: false,
      pointerId: -1,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      locked: 'undecided' as 'undecided' | 'spin' | 'scroll',
      pointerType: 'mouse',
    };

    const raycastRoommateCard = (clientX: number, clientY: number): string | null => {
      const rig = sceneRigRef.current;
      if (!rig || rig.roommateCards.length === 0) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      ndcPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndcPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndcPointer, camera);
      const hitTargets = rig.roommateCards.map((c) => c.hitMesh);
      const hits = raycaster.intersectObjects(hitTargets, false);
      const first = hits[0];
      if (!first) return null;
      return (first.object.userData.roommateId as string | undefined) ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      const st = stateRef.current;
      if (st.phase !== 'tour' || st.activePin) return;
      drag.active = true;
      drag.moved = false;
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

      if (stateRef.current.phase === 'tour' && !drag.active) {
        const hitCard = raycastRoommateCard(e.clientX, e.clientY);
        stateRef.current.hoveredCardId = hitCard;
        container.style.cursor = hitCard
          ? 'pointer'
          : stateRef.current.spinMode
            ? 'grabbing'
            : 'grab';
      }

      if (!drag.active || e.pointerId !== drag.pointerId) return;
      const st = stateRef.current;
      if (st.phase !== 'tour' || st.activePin) return;

      const totalDx = e.clientX - drag.startX;
      const totalDy = e.clientY - drag.startY;
      if (Math.hypot(totalDx, totalDy) > 6) {
        drag.moved = true;
      }

      if (drag.locked === 'undecided') {
        if (drag.pointerType === 'mouse' && Math.hypot(totalDx, totalDy) > 6) {
          drag.locked = 'spin';
          if (!st.spinMode) callbacksRef.current.onSpinModeChange(true);
        } else if (drag.pointerType !== 'mouse') {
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
        if (!drag.moved && stateRef.current.phase === 'tour') {
          const hitId = raycastRoommateCard(e.clientX, e.clientY);
          if (hitId) {
            callbacksRef.current.onSelectRoommateCard(hitId);
          }
        }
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

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const st = stateRef.current;

      st.smoothPointerX += (st.pointerX - st.smoothPointerX) * 0.06;
      st.smoothPointerY += (st.pointerY - st.smoothPointerY) * 0.06;

      // Smooth 0.072 weightless camera rail lerp damping along Page Road
      const roadLerp = 1 - Math.pow(1 - 0.072, Math.max(0.5, dt * 60));
      st.smoothRoadT += (st.targetRoadT - st.smoothRoadT) * roadLerp;
      const glideSpeed = Math.abs(st.targetRoadT - st.smoothRoadT);

      skyDome.update(elapsed, st.smoothRoadT);
      sunbeams.update(elapsed);
      dustMotes.update(elapsed);

      if (sceneRigRef.current) {
        const rig = sceneRigRef.current;
        rig.monsteraGroups.forEach((plant, idx) => {
          plant.rotation.z = Math.sin(elapsed * 0.8 + idx) * 0.014;
        });
        rig.stringBulbs.forEach((bulb, idx) => {
          const mat = bulb.material as THREE.MeshStandardMaterial;
          if (idx === 0) {
            mat.emissiveIntensity = 2.0 + Math.sin(elapsed * 2.2) * 0.25;
          }
        });

        // Animate 3D Floating Roommate Portrait Cards (spring fan-forward + 360° mouse tilt + stagger float)
        rig.roommateCards.forEach((card, idx) => {
          const isSelected =
            st.selectedCandidateId === card.id &&
            (st.activePin?.widget === 'compatibility' || st.hoveredCardId === card.id);
          const isHovered = st.hoveredCardId === card.id;
          const targetForward = isSelected ? 0.38 : isHovered ? 0.16 : 0;

          // Spring-damped forward pop
          const force = (targetForward - card.forwardSpring) * 145;
          card.forwardVel = (card.forwardVel + force * dt) * Math.exp(-13 * dt);
          card.forwardSpring += card.forwardVel * dt;

          // Subtle 360° tilt responding to cursor when hovered or focused
          const targetTiltX = isHovered || isSelected ? -st.smoothPointerY * 0.14 : 0;
          const targetTiltY = isHovered || isSelected ? st.smoothPointerX * 0.18 : 0;
          card.tiltX += (targetTiltX - card.tiltX) * 0.1;
          card.tiltY += (targetTiltY - card.tiltY) * 0.1;

          const floatY = Math.sin(elapsed * 1.15 + idx * 1.55) * 0.022;
          const nx = Math.sin(card.baseRotY);
          const nz = Math.cos(card.baseRotY);

          card.group.position.set(
            card.basePos.x + nx * card.forwardSpring,
            card.basePos.y + floatY,
            card.basePos.z + nz * card.forwardSpring
          );
          card.group.rotation.y = card.baseRotY + card.tiltY;
          card.group.rotation.x = card.tiltX;
          const scaleTarget = isSelected ? 1.07 : isHovered ? 1.04 : 1.0;
          card.group.scale.setScalar(
            THREE.MathUtils.lerp(card.group.scale.x, scaleTarget, 0.12)
          );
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
        finalPos.y += -st.smoothPointerY * 0.035 + Math.sin(elapsed * 0.72) * 0.015;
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
        cameraRig.samplePageRoad(st.smoothRoadT, basePos, baseLook);
        finalPos.copy(basePos);
        finalLook.copy(baseLook);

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

        // Organic handheld/breathing idle sway when scrolling settles
        const idleFactor = THREE.MathUtils.clamp(1 - glideSpeed * 32, 0, 1);
        const swayWeight = idleFactor * (1 - st.focusMix) * (1 - st.spinMix);
        finalPos.x +=
          st.smoothPointerX * 0.055 * (1 - st.focusMix) * (1 - st.spinMix) +
          Math.sin(elapsed * 0.68) * 0.018 * swayWeight;
        finalPos.y +=
          -st.smoothPointerY * 0.03 * (1 - st.focusMix) * (1 - st.spinMix) +
          Math.cos(elapsed * 0.52) * 0.014 * swayWeight;
        finalLook.x +=
          st.smoothPointerX * 0.09 * (1 - st.focusMix) * (1 - st.spinMix) +
          Math.cos(elapsed * 0.44) * 0.02 * swayWeight;

        if (st.focusMix > 0.001 && st.activePin) {
          finalPos.lerp(st.targetPinPos, st.focusMix);
          finalLook.lerp(st.targetPinLook, st.focusMix);
        }
      }

      // Dynamic FOV widens gently during fast inter-room glides, settling back on arrival
      const speedFovBoost =
        st.phase === 'tour'
          ? THREE.MathUtils.clamp(glideSpeed * 74, 0, 5.8) * (1 - st.focusMix)
          : st.phase === 'entering'
            ? Math.sin(st.entranceT * Math.PI) * 3.8
            : 0;
      const targetFov = baseResponsiveFov + speedFovBoost;
      if (Math.abs(targetFov - camera.fov) > 0.02) {
        camera.fov += (targetFov - camera.fov) * 0.09;
        camera.updateProjectionMatrix();
      }

      st.dampedCamPos.lerp(finalPos, st.phase === 'entering' ? 0.35 : 0.16);
      st.dampedCamLook.lerp(finalLook, st.phase === 'entering' ? 0.35 : 0.16);
      st.currentCamPos.copy(st.dampedCamPos);
      camera.position.copy(st.dampedCamPos);
      camera.lookAt(st.dampedCamLook);

      renderer.render(scene, camera);

      // Project oversized tactile editorial 3D buttons at 60fps
      if (pinLayerRef.current) {
        const vpW = renderer.domElement.clientWidth;
        const vpH = renderer.domElement.clientHeight;
        const showPins = st.phase === 'tour' && !st.spinMode;
        const isNarrowMobile = vpW < 560;

        ANCHOR_PINS.forEach((pin) => {
          const el = pinButtonRefs.current[pin.id];
          if (!el) return;

          if (!showPins) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            el.classList.remove('is-revealed');
            return;
          }

          const delta = Math.abs(st.smoothRoadT - pin.zoneProgress);
          const isFocused = st.activePin?.id === pin.id;
          const visibilityWindow = isNarrowMobile ? 0.14 : 0.21;
          const zoneVisible = isFocused || delta < visibilityWindow;

          pinWorldVec.set(pin.worldPos[0], pin.worldPos[1], pin.worldPos[2]);
          projVec.copy(pinWorldVec).project(camera);

          const inFront = projVec.z > -1 && projVec.z < 1;
          const rawX = (projVec.x * 0.5 + 0.5) * vpW;
          const rawY = (-projVec.y * 0.5 + 0.5) * vpH;

          const padX = isNarrowMobile ? 105 : 145;
          const sx = THREE.MathUtils.clamp(rawX, padX, Math.max(padX, vpW - padX));
          const sy = THREE.MathUtils.clamp(rawY, 128, Math.max(140, vpH - 122));
          const insideFrustum = rawX > -120 && rawX < vpW + 120 && rawY > -80 && rawY < vpH + 80;

          if (!zoneVisible || !inFront || !insideFrustum) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            el.classList.remove('is-revealed');
            return;
          }

          const fade = isFocused
            ? 1
            : THREE.MathUtils.clamp(1 - (delta - 0.11) / 0.1, 0.35, 1);
          el.style.opacity = String(fade);
          el.style.pointerEvents = 'auto';
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          if (!el.classList.contains('is-revealed')) {
            el.classList.add('is-revealed');
          }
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

  const unsettledTotal = expenses
    .filter((e) => !e.settled)
    .reduce((sum, e) => sum + e.amount, 0);
  const perPersonRent = Math.round(monthlyRent * 0.39);
  const activeQuiet = QUIET_MODES.find((m) => m.id === quietMode) ?? QUIET_MODES[0];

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
              className={`editorial-3d-btn ${pin.isHero ? 'is-hero' : ''} ${isSelected ? 'is-selected' : ''}`}
              style={{
                opacity: 0,
                pointerEvents: 'none',
                transitionDelay: `${pin.staggerIndex * 110}ms`,
              }}
              onClick={() => onSelectPin(pin)}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const mx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
                const my = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
                e.currentTarget.style.setProperty('--mx', mx.toFixed(2));
                e.currentTarget.style.setProperty('--my', my.toFixed(2));
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.setProperty('--mx', '0');
                e.currentTarget.style.setProperty('--my', '0');
              }}
            >
              <span className="editorial-3d-btn__surface has-paper-surface">
                {pin.isHero && <TactilePaperSurface variant="dither" animated />}
                <span className="editorial-3d-btn__grain" aria-hidden="true" />

                <span className="editorial-3d-btn__inner">
                  <span className="editorial-3d-btn__top">
                    <span className="editorial-3d-btn__badge">{pin.badge}</span>
                    {pin.widget === 'compatibility' && (
                      <span className="editorial-avatar-stack" aria-hidden="true">
                        {INITIAL_CANDIDATES.map((c) => (
                          <span
                            key={c.id}
                            className="editorial-mini-avatar"
                            style={{ backgroundColor: c.accentColor }}
                          >
                            {c.initials}
                          </span>
                        ))}
                      </span>
                    )}
                    {pin.widget === 'bills-groceries' && (
                      <span className="editorial-avatar-stack" aria-hidden="true">
                        {expenses.slice(0, 3).map((ex) => (
                          <span
                            key={ex.id}
                            className="editorial-mini-avatar"
                            style={{ backgroundColor: ex.payerColor }}
                            title={`${ex.paidBy} paid ₹${ex.amount}`}
                          >
                            {ex.payerInitials}
                          </span>
                        ))}
                      </span>
                    )}
                    {pin.widget === 'rent-split' && (
                      <span className="editorial-status-chip" style={{ borderColor: activeQuiet.accent }}>
                        {activeQuiet.label}
                      </span>
                    )}
                  </span>

                  <span className="editorial-3d-btn__title">{pin.title}</span>

                  <span className="editorial-3d-btn__sub">
                    {pin.widget === 'bills-groceries'
                      ? `₹${unsettledTotal.toLocaleString('en-IN')} shared pool · Paid by Aarav & Meera`
                      : pin.widget === 'rent-split'
                        ? `₹${perPersonRent.toLocaleString('en-IN')}/mo suite share · ${activeQuiet.short}`
                        : pin.subtitle}
                  </span>

                  <span className="editorial-3d-btn__cta">{pin.ctaLabel}</span>
                </span>
              </span>
              <span className="editorial-3d-btn__stem" />
              <span className="editorial-3d-btn__dot" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
