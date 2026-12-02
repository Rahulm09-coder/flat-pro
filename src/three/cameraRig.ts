import * as THREE from 'three';

export interface CameraRailRig {
  entrancePosCurve: THREE.CatmullRomCurve3;
  entranceLookCurve: THREE.CatmullRomCurve3;
  roadPosCurve: THREE.CatmullRomCurve3;
  roadLookCurve: THREE.CatmullRomCurve3;
  sampleEntrance: (t: number, outPos: THREE.Vector3, outLook: THREE.Vector3) => number;
  samplePageRoad: (t: number, outPos: THREE.Vector3, outLook: THREE.Vector3) => void;
}

export function createCameraRailRig(): CameraRailRig {
  // Seamless One-Take Entrance from Resting Portal (outside 4B) -> Zone 1 Entryway Foyer
  const entrancePosCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.0, 1.56, 10.65), // Resting Portal
      new THREE.Vector3(0.0, 1.57, 9.25),  // Approaching threshold as door opens
      new THREE.Vector3(0.02, 1.59, 7.65), // Stepping across sunlit threshold
      new THREE.Vector3(0.28, 1.60, 6.15), // Inside foyer passing credenza
      new THREE.Vector3(0.55, 1.59, 5.15), // Exact handoff point to Page Road t=0!
    ],
    false,
    'catmullrom',
    0.45
  );

  const entranceLookCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.0, 1.58, 6.2),
      new THREE.Vector3(-0.04, 1.52, 5.2),
      new THREE.Vector3(-0.18, 1.44, 3.8),
      new THREE.Vector3(-0.42, 1.32, 2.3),
      new THREE.Vector3(-0.65, 1.24, 1.4), // Exact handoff lookAt for Page Road t=0!
    ],
    false,
    'catmullrom',
    0.45
  );

  // Continuous "Page Road" spline through all 5 zones (Entry -> Living -> Kitchen -> Bedroom -> Balcony)
  const roadPosCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.55, 1.59, 5.15),  // 0.00 — Zone 1: Entryway Portal
      new THREE.Vector3(1.08, 1.57, 3.75),  // 0.14 — Opening into Living
      new THREE.Vector3(1.15, 1.55, 2.55),  // 0.28 — Zone 2: Living Room (sofa, terracotta, sunbeams)
      new THREE.Vector3(0.68, 1.57, 0.25),  // 0.41 — Central aisle between coffee table & dining
      new THREE.Vector3(0.15, 1.56, -2.05), // 0.54 — Zone 3: Kitchen (island, sage cabinets, fridge)
      new THREE.Vector3(1.52, 1.54, -1.05), // 0.65 — Rounding oak slats into wide Bedroom portal
      new THREE.Vector3(1.88, 1.50, -3.55), // 0.77 — Zone 4: Bedroom & Desk (platform bed & WFH desk)
      new THREE.Vector3(1.78, 1.54, -6.35), // 0.88 — Passing through wide open sliding glass doors
      new THREE.Vector3(1.15, 1.62, -8.35), // 1.00 — Zone 5: Sunlit Balcony overlooking metro skyline
    ],
    false,
    'catmullrom',
    0.5
  );

  const roadLookCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.65, 1.24, 1.4),   // 0.00 — Glance toward entryway & living room light
      new THREE.Vector3(-1.35, 1.15, 1.5),   // 0.14
      new THREE.Vector3(-1.45, 1.02, 1.45),  // 0.28 — Sofa, terracotta pillows & coffee table
      new THREE.Vector3(-1.65, 1.15, -2.2),  // 0.41 — Sweeping toward kitchen island
      new THREE.Vector3(-2.45, 1.22, -4.15), // 0.54 — Fridge, sage cabinets & terrazzo island
      new THREE.Vector3(2.15, 1.16, -4.15),  // 0.65 — Looking cleanly into bedroom portal
      new THREE.Vector3(2.10, 1.04, -4.85),  // 0.77 — Framing platform bed & sunlit desk
      new THREE.Vector3(0.75, 1.38, -10.5),  // 0.88 — Looking onto balcony & string lights
      new THREE.Vector3(-0.35, 1.42, -14.8), // 1.00 — Golden-hour city skyline horizon
    ],
    false,
    'catmullrom',
    0.5
  );

  return {
    entrancePosCurve,
    entranceLookCurve,
    roadPosCurve,
    roadLookCurve,
    sampleEntrance: (t: number, outPos: THREE.Vector3, outLook: THREE.Vector3) => {
      const clamped = THREE.MathUtils.clamp(t, 0, 1);
      entrancePosCurve.getPoint(clamped, outPos);
      entranceLookCurve.getPoint(clamped, outLook);
      // Door opens smoothly between t = 0.04 and t = 0.48
      const doorProgress = THREE.MathUtils.smoothstep(clamped, 0.03, 0.48);
      return doorProgress * 1.62; // ~93 degrees inward swing
    },
    samplePageRoad: (t: number, outPos: THREE.Vector3, outLook: THREE.Vector3) => {
      const clamped = THREE.MathUtils.clamp(t, 0, 1);
      roadPosCurve.getPoint(clamped, outPos);
      roadLookCurve.getPoint(clamped, outLook);
    },
  };
}
