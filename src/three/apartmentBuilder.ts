import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { INITIAL_CANDIDATES } from '../data/apartmentData';
import type { ProceduralTextureSet } from './textures';

export interface RoommateCardSlot {
  id: string;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  basePos: THREE.Vector3;
  baseRotY: number;
  forwardSpring: number;
  forwardVel: number;
  tiltX: number;
  tiltY: number;
}

export interface MaterialPalette {
  oakFloor: THREE.MeshStandardMaterial;
  oakFurniture: THREE.MeshStandardMaterial;
  oakDark: THREE.MeshStandardMaterial;
  plaster: THREE.MeshStandardMaterial;
  plasterWarm: THREE.MeshStandardMaterial;
  ceiling: THREE.MeshStandardMaterial;
  charcoalMetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  sageCabinet: THREE.MeshStandardMaterial;
  terrazzo: THREE.MeshStandardMaterial;
  linen: THREE.MeshStandardMaterial;
  terracottaFabric: THREE.MeshStandardMaterial;
  terracottaPot: THREE.MeshStandardMaterial;
  wovenRug: THREE.MeshStandardMaterial;
  balconyTile: THREE.MeshStandardMaterial;
  hallwayStone: THREE.MeshStandardMaterial;
  glassWindow: THREE.MeshPhysicalMaterial;
  flutedGlass: THREE.MeshPhysicalMaterial;
  leafRich: THREE.MeshStandardMaterial;
  leafBright: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  warmBulbEmissive: THREE.MeshStandardMaterial;
  lampShade: THREE.MeshStandardMaterial;
  ceramicCream: THREE.MeshStandardMaterial;
  roommateCardMats: Record<string, THREE.MeshStandardMaterial>;
  skylineMat: THREE.MeshBasicMaterial;
  fridgeBody: THREE.MeshStandardMaterial;
  screenGlow: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface ApartmentSceneRig {
  root: THREE.Group;
  doorPivot: THREE.Group;
  stringBulbs: THREE.Mesh[];
  monsteraGroups: THREE.Group[];
  roommateCards: RoommateCardSlot[];
  isCustomGlb: boolean;
  dispose: () => void;
}

function createMaterials(tex: ProceduralTextureSet): MaterialPalette {
  const mats: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  return {
    oakFloor: track(
      new THREE.MeshStandardMaterial({
        map: tex.oakFloorColor,
        roughnessMap: tex.oakFloorRoughness,
        bumpMap: tex.oakFloorBump,
        bumpScale: 0.008,
        roughness: 0.62,
        metalness: 0.04,
      })
    ),
    oakFurniture: track(
      new THREE.MeshStandardMaterial({
        map: tex.oakFurniture,
        roughness: 0.54,
        metalness: 0.05,
      })
    ),
    oakDark: track(
      new THREE.MeshStandardMaterial({
        map: tex.oakFurniture,
        color: new THREE.Color('#7D5836'),
        roughness: 0.52,
        metalness: 0.06,
      })
    ),
    plaster: track(
      new THREE.MeshStandardMaterial({
        map: tex.plasterWall,
        bumpMap: tex.plasterBump,
        bumpScale: 0.006,
        roughness: 0.9,
        metalness: 0.0,
      })
    ),
    plasterWarm: track(
      new THREE.MeshStandardMaterial({
        map: tex.plasterWall,
        color: new THREE.Color('#E8DDD0'),
        bumpMap: tex.plasterBump,
        bumpScale: 0.006,
        roughness: 0.92,
      })
    ),
    ceiling: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#F5EFE5'),
        roughness: 0.95,
      })
    ),
    charcoalMetal: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#23201E'),
        roughness: 0.36,
        metalness: 0.72,
      })
    ),
    brass: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#C99D5B'),
        roughness: 0.24,
        metalness: 0.88,
      })
    ),
    sageCabinet: track(
      new THREE.MeshStandardMaterial({
        map: tex.sageCabinet,
        roughness: 0.68,
        metalness: 0.05,
      })
    ),
    terrazzo: track(
      new THREE.MeshStandardMaterial({
        map: tex.terrazzo,
        roughness: 0.34,
        metalness: 0.08,
      })
    ),
    linen: track(
      new THREE.MeshStandardMaterial({
        map: tex.linenFabric,
        roughness: 0.92,
        metalness: 0.0,
      })
    ),
    terracottaFabric: track(
      new THREE.MeshStandardMaterial({
        map: tex.terracottaFabric,
        roughness: 0.88,
        metalness: 0.0,
      })
    ),
    terracottaPot: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#BC5C3E'),
        roughness: 0.82,
        metalness: 0.02,
      })
    ),
    wovenRug: track(
      new THREE.MeshStandardMaterial({
        map: tex.wovenRug,
        roughness: 0.95,
        metalness: 0.0,
      })
    ),
    balconyTile: track(
      new THREE.MeshStandardMaterial({
        map: tex.balconyTile,
        roughness: 0.76,
        metalness: 0.04,
      })
    ),
    hallwayStone: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#D5CBBF'),
        roughness: 0.78,
        metalness: 0.03,
      })
    ),
    glassWindow: track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#FFF8EC'),
        transparent: true,
        opacity: 0.16,
        roughness: 0.06,
        metalness: 0.05,
        reflectivity: 0.9,
      })
    ),
    flutedGlass: track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#FFF4DE'),
        transparent: true,
        opacity: 0.45,
        roughness: 0.38,
        metalness: 0.02,
        emissive: new THREE.Color('#FFB969'),
        emissiveIntensity: 0.22,
      })
    ),
    leafRich: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#355739'),
        roughness: 0.46,
        metalness: 0.04,
        side: THREE.DoubleSide,
      })
    ),
    leafBright: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#4B7247'),
        roughness: 0.44,
        metalness: 0.04,
        side: THREE.DoubleSide,
      })
    ),
    soil: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#3B2B20'),
        roughness: 0.96,
      })
    ),
    warmBulbEmissive: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#FFF1CE'),
        emissive: new THREE.Color('#FFB85C'),
        emissiveIntensity: 2.2,
        roughness: 0.2,
      })
    ),
    lampShade: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#FAF2E3'),
        emissive: new THREE.Color('#FFD18B'),
        emissiveIntensity: 0.55,
        roughness: 0.85,
      })
    ),
    ceramicCream: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#F0E8DA'),
        roughness: 0.32,
        metalness: 0.06,
      })
    ),
    roommateCardMats: Object.fromEntries(
      Object.entries(tex.roommateCards).map(([id, cardTex]) => [
        id,
        track(
          new THREE.MeshStandardMaterial({
            map: cardTex,
            roughness: 0.52,
            metalness: 0.04,
          })
        ),
      ])
    ),
    skylineMat: track(
      new THREE.MeshBasicMaterial({
        map: tex.skyline,
        side: THREE.BackSide,
        toneMapped: false,
        fog: false,
      })
    ),
    fridgeBody: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#2E2C2A'),
        roughness: 0.34,
        metalness: 0.55,
      })
    ),
    screenGlow: track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#24201C'),
        emissive: new THREE.Color('#F3DEC2'),
        emissiveIntensity: 0.38,
        roughness: 0.2,
      })
    ),
    dispose: () => {
      mats.forEach((m) => m.dispose());
    },
  };
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

function addCylinder(
  parent: THREE.Object3D,
  rt: number,
  rb: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  seg = 18,
  castShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildPottedMonstera(
  x: number,
  y: number,
  z: number,
  scale: number,
  mats: MaterialPalette,
  trailing = false
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.scale.setScalar(scale);

  // Terracotta planter + soil
  addCylinder(group, 0.22, 0.16, 0.36, 0, 0.18, 0, mats.terracottaPot, 20);
  addCylinder(group, 0.2, 0.2, 0.04, 0, 0.34, 0, mats.soil, 16, false);

  // Botanical arched stems + heart-shaped leaves
  const leafCount = trailing ? 11 : 10;
  for (let i = 0; i < leafCount; i++) {
    const angle = (i / leafCount) * Math.PI * 2 + (i % 2) * 0.25;
    const stemLen = trailing ? 0.28 + (i % 3) * 0.12 : 0.42 + (i % 3) * 0.18;
    const stemGroup = new THREE.Group();
    stemGroup.position.set(0, 0.34, 0);
    stemGroup.rotation.y = angle;
    stemGroup.rotation.x = trailing ? 1.15 + (i % 3) * 0.22 : 0.38 + (i % 3) * 0.18;

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.014, stemLen, 6),
      mats.leafRich
    );
    stem.position.y = stemLen * 0.5;
    stemGroup.add(stem);

    // Leaf blade (beveled scaled sphere flattened into organic spade shape)
    const leafMat = i % 2 === 0 ? mats.leafRich : mats.leafBright;
    const leaf = new THREE.Mesh(new THREE.CircleGeometry(trailing ? 0.11 : 0.19, 8), leafMat);
    leaf.position.set(0, stemLen, 0);
    leaf.rotation.x = -Math.PI * 0.36;
    leaf.scale.set(0.85, 1.25, 1);
    leaf.castShadow = true;
    stemGroup.add(leaf);

    group.add(stemGroup);
  }

  return group;
}

function buildStructure(root: THREE.Group, mats: MaterialPalette) {
  const arch = new THREE.Group();
  arch.name = 'ArchitectureShell';

  // 1. Continuous Floors
  // Interior Oak Floor (x: -4.35..+4.35, z: -6.85..+8.1)
  const oakFloor = new THREE.Mesh(new THREE.PlaneGeometry(8.7, 15.0), mats.oakFloor);
  oakFloor.rotation.x = -Math.PI / 2;
  oakFloor.position.set(0, 0, 0.62);
  oakFloor.receiveShadow = true;
  arch.add(oakFloor);

  // Exterior Entry Corridor Stone Floor (z: +8.1..+12.8)
  const hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.8), mats.hallwayStone);
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(0, -0.005, 10.45);
  hallFloor.receiveShadow = true;
  arch.add(hallFloor);

  // Balcony Terracotta Tile Floor (x: -2.65..+4.45, z: -6.85..-10.25)
  const balcFloor = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 3.45), mats.balconyTile);
  balcFloor.rotation.x = -Math.PI / 2;
  balcFloor.position.set(0.9, -0.01, -8.55);
  balcFloor.receiveShadow = true;
  arch.add(balcFloor);

  // Ceilings + Exposed Oak Architectural Ceiling Beams
  addBox(arch, 8.8, 0.14, 15.0, 0, 3.27, 0.6, mats.ceiling, false, false);
  addBox(arch, 4.4, 0.14, 4.8, 0, 3.17, 10.4, mats.plasterWarm, false, false);

  const beamZs = [4.5, 2.2, -0.1, -2.5, -5.0];
  beamZs.forEach((bz) => {
    addBox(arch, 8.4, 0.16, 0.18, 0, 3.12, bz, mats.oakDark, true, false);
  });

  // 2. Exterior Entryway Corridor Walls (z: 8.0..12.8)
  addBox(arch, 0.16, 3.2, 4.8, -2.15, 1.6, 10.4, mats.plasterWarm, false, true);
  addBox(arch, 0.16, 3.2, 4.8, 2.15, 1.6, 10.4, mats.plasterWarm, false, true);
  // Subtle corridor wall sconces
  addBox(arch, 0.06, 0.24, 0.12, -2.04, 1.85, 9.6, mats.brass, false, false);
  addBox(arch, 0.06, 0.24, 0.12, 2.04, 1.85, 9.6, mats.brass, false, false);
  addBox(arch, 0.08, 0.12, 0.08, -2.01, 1.98, 9.6, mats.lampShade, false, false);
  addBox(arch, 0.08, 0.12, 0.08, 2.01, 1.98, 9.6, mats.lampShade, false, false);

  // 3. Portal Wall at z = +8.0 (doorway x: -0.70..+0.70, sidelight x: +0.70..+1.35)
  addBox(arch, 3.6, 3.2, 0.16, -2.5, 1.6, 8.0, mats.plaster);
  addBox(arch, 2.95, 3.2, 0.16, 2.825, 1.6, 8.0, mats.plaster);
  addBox(arch, 2.05, 0.75, 0.16, 0.325, 2.825, 8.0, mats.plaster);

  // Portal Frame + Fluted Frosted Glass Sidelight
  addBox(arch, 0.07, 2.48, 0.2, -0.71, 1.24, 8.0, mats.oakDark);
  addBox(arch, 0.07, 2.48, 0.2, 0.71, 1.24, 8.0, mats.oakDark);
  addBox(arch, 0.07, 2.48, 0.2, 1.35, 1.24, 8.0, mats.charcoalMetal);
  addBox(arch, 2.12, 0.08, 0.2, 0.32, 2.46, 8.0, mats.oakDark);
  addBox(arch, 0.62, 2.4, 0.03, 1.03, 1.22, 8.0, mats.flutedGlass, false, false);

  // 4. West Outer Wall (x = -4.25) & Entryway Alcove Return
  addBox(arch, 0.18, 3.2, 15.0, -4.28, 1.6, 0.6, mats.plaster);
  // Subtle cozy foyer left wall section (x = -2.65, z = 4.6..8.0)
  addBox(arch, 0.16, 3.2, 3.4, -2.65, 1.6, 6.3, mats.plaster);
  addBox(arch, 1.65, 3.2, 0.16, -3.45, 1.6, 4.65, mats.plaster);

  // 5. East Outer Wall (x = +4.25) with Floor-to-Ceiling Living Windows + Bedroom Window
  // Entryway solid east wall (z = 4.2..8.1)
  addBox(arch, 0.18, 3.2, 3.9, 4.28, 1.6, 6.15, mats.plaster);
  // Living room low sill + lintel (z = -1.6..+4.2)
  addBox(arch, 0.2, 0.32, 5.8, 4.28, 0.16, 1.3, mats.plaster);
  addBox(arch, 0.2, 0.28, 5.8, 4.28, 3.06, 1.3, mats.plaster);
  // Black-steel tall window mullions & glass
  [4.15, 2.25, 0.35, -1.52].forEach((mz) => {
    addBox(arch, 0.09, 2.68, 0.08, 4.24, 1.62, mz, mats.charcoalMetal);
  });
  addBox(arch, 0.02, 2.64, 5.65, 4.24, 1.62, 1.31, mats.glassWindow, false, false);

  // Bedroom East Wall (z = -1.6..-6.8) with tall afternoon window (z = -3.6..-5.9)
  addBox(arch, 0.18, 3.2, 2.05, 4.28, 1.6, -2.6, mats.plaster);
  addBox(arch, 0.18, 3.2, 0.95, 4.28, 1.6, -6.35, mats.plaster);
  addBox(arch, 0.18, 0.52, 2.35, 4.28, 0.26, -4.75, mats.plaster);
  addBox(arch, 0.18, 0.35, 2.35, 4.28, 3.025, -4.75, mats.plaster);
  [-3.6, -4.75, -5.9].forEach((mz) => {
    addBox(arch, 0.08, 2.38, 0.07, 4.24, 1.7, mz, mats.charcoalMetal);
  });
  addBox(arch, 0.02, 2.34, 2.28, 4.24, 1.7, -4.75, mats.glassWindow, false, false);

  // 6. Bedroom/Kitchen Partition & Vertical Oak Slat Screen
  // Dividing wall between Kitchen (x < 0.45) and Bedroom (x > 0.45)
  addBox(arch, 0.16, 3.2, 4.65, 0.45, 1.6, -4.5, mats.plaster);
  // Open-plan vertical oak architectural slats between Living/Kitchen & Bedroom entry
  for (let s = 0; s < 6; s++) {
    addBox(arch, 0.06, 3.2, 0.11, -0.2 + s * 0.12, 1.6, -1.65, mats.oakFurniture);
  }
  // Bedroom archway header (x = 0.45..3.25) + east pier (x = 3.25..4.25)
  addBox(arch, 2.8, 0.55, 0.16, 1.85, 2.925, -1.65, mats.plaster);
  addBox(arch, 1.05, 3.2, 0.16, 3.72, 1.6, -1.65, mats.plaster);

  // 7. North Wall (z = -6.8): Kitchen Garden Window + Wide Open Balcony Sliding Doors
  // Kitchen North Wall (x = -4.25..+0.45) with window cutout (x = -2.8..-0.7, y = 1.1..2.55)
  addBox(arch, 1.48, 3.2, 0.18, -3.55, 1.6, -6.8, mats.plaster);
  addBox(arch, 1.2, 3.2, 0.18, -0.1, 1.6, -6.8, mats.plaster);
  addBox(arch, 2.15, 1.12, 0.18, -1.75, 0.56, -6.8, mats.plaster);
  addBox(arch, 2.15, 0.65, 0.18, -1.75, 2.875, -6.8, mats.plaster);
  addBox(arch, 2.1, 0.05, 0.08, -1.75, 1.12, -6.8, mats.charcoalMetal);
  addBox(arch, 2.1, 0.05, 0.08, -1.75, 2.55, -6.8, mats.charcoalMetal);
  addBox(arch, 2.08, 1.4, 0.02, -1.75, 1.84, -6.8, mats.glassWindow, false, false);

  // Balcony Header & Slid-Open Glass Door Panels (Clear walkway x = +0.55..+2.85!)
  addBox(arch, 3.85, 0.45, 0.18, 2.38, 2.975, -6.8, mats.plaster);
  addBox(arch, 3.85, 0.06, 0.1, 2.38, 2.74, -6.8, mats.charcoalMetal);
  // Stacked open glass doors neatly tucked on far right (x = +2.90..+4.20)
  addBox(arch, 1.25, 2.7, 0.05, 3.55, 1.36, -6.76, mats.glassWindow, false, false);
  addBox(arch, 0.05, 2.72, 0.07, 2.93, 1.36, -6.76, mats.charcoalMetal);
  addBox(arch, 0.05, 2.72, 0.07, 4.18, 1.36, -6.76, mats.charcoalMetal);

  // 8. Balcony Balustrade + Pergola Rafters
  addBox(arch, 7.1, 0.28, 0.16, 0.9, 0.14, -10.2, mats.plasterWarm);
  addBox(arch, 7.1, 0.82, 0.03, 0.9, 0.69, -10.2, mats.glassWindow, false, false);
  addBox(arch, 7.15, 0.06, 0.12, 0.9, 1.12, -10.2, mats.oakFurniture);
  // Side returns of balustrade
  addBox(arch, 0.14, 0.28, 3.45, -2.6, 0.14, -8.52, mats.plasterWarm);
  addBox(arch, 0.03, 0.82, 3.45, -2.6, 0.69, -8.52, mats.glassWindow, false, false);
  addBox(arch, 0.1, 0.06, 3.45, -2.6, 1.12, -8.52, mats.oakFurniture);
  addBox(arch, 0.14, 0.28, 3.45, 4.35, 0.14, -8.52, mats.plasterWarm);
  addBox(arch, 0.03, 0.82, 3.45, 4.35, 0.69, -8.52, mats.glassWindow, false, false);
  addBox(arch, 0.1, 0.06, 3.45, 4.35, 1.12, -8.52, mats.oakFurniture);
  // Overhead pergola beams
  [-7.2, -8.4, -9.6].forEach((pz) => {
    addBox(arch, 7.1, 0.12, 0.1, 0.9, 2.95, pz, mats.charcoalMetal);
  });
  [-2.5, 4.3].forEach((px) => {
    addBox(arch, 0.12, 3.05, 0.12, px, 1.52, -10.15, mats.charcoalMetal);
  });

  // 9. Photorealistic Curved Golden-Hour City Skyline Panorama Backdrop
  // Wraps gently outside the East Living Windows (+X) & North Balcony Vista (-Z)
  const skyArcGeom = new THREE.CylinderGeometry(26, 26, 18, 48, 1, true, Math.PI * 0.22, Math.PI * 1.15);
  const skyArc = new THREE.Mesh(skyArcGeom, mats.skylineMat);
  skyArc.position.set(0.5, 1.5, -2.0);
  arch.add(skyArc);

  root.add(arch);
}

function buildPortalAndEntry(root: THREE.Group, mats: MaterialPalette, monsteraGroups: THREE.Group[]) {
  // Hinged Architectural Oak Portal Door at (-0.68, 0, 8.0)
  const doorPivot = new THREE.Group();
  doorPivot.name = 'PortalDoorPivot';
  doorPivot.position.set(-0.68, 0, 8.0);

  // Main oak door slab (extends x: 0..1.35)
  addBox(doorPivot, 1.34, 2.42, 0.065, 0.67, 1.21, 0, mats.oakFurniture);
  // Architectural recessed inner panel trim
  addBox(doorPivot, 0.96, 2.02, 0.075, 0.67, 1.21, 0, mats.oakDark);
  // Long vertical brushed brass pull handle (outside & inside)
  addCylinder(doorPivot, 0.015, 0.015, 0.85, 1.14, 1.18, 0.07, mats.brass, 12);
  addCylinder(doorPivot, 0.015, 0.015, 0.85, 1.14, 1.18, -0.07, mats.brass, 12);
  // Subtle charcoal house badge "4B"
  addBox(doorPivot, 0.18, 0.12, 0.015, 0.67, 1.65, 0.045, mats.charcoalMetal);

  root.add(doorPivot);

  // Exterior Welcome Mat & Hallway Planter
  addBox(root, 1.05, 0.018, 0.62, 0, 0.008, 8.72, mats.wovenRug, false, true);
  const hallPlant = buildPottedMonstera(-1.42, 0, 8.65, 0.9, mats);
  root.add(hallPlant);
  monsteraGroups.push(hallPlant);

  // Zone 1 Entryway Foyer Furniture (left side x = -2.1)
  // Floating oak credenza
  addBox(root, 0.48, 0.52, 1.65, -2.35, 0.62, 6.25, mats.oakFurniture);
  addBox(root, 0.46, 0.03, 1.62, -2.35, 0.9, 6.25, mats.terrazzo);
  // Brass key tray + ceramic vase + trailing pothos
  addCylinder(root, 0.13, 0.11, 0.025, -2.32, 0.93, 6.58, mats.brass, 16);
  addCylinder(root, 0.09, 0.11, 0.24, -2.35, 1.03, 5.88, mats.ceramicCream, 16);
  const entryPothos = buildPottedMonstera(-2.3, 0.91, 6.22, 0.45, mats, true);
  root.add(entryPothos);
  monsteraGroups.push(entryPothos);

  // Arched Tall Mirror on Entryway Wall (x = -2.55)
  addBox(root, 0.04, 1.48, 0.72, -2.54, 1.72, 6.25, mats.oakDark);
  addBox(root, 0.02, 1.38, 0.62, -2.52, 1.72, 6.25, mats.glassWindow, false, false);

  return doorPivot;
}

function buildLivingAndDining(
  root: THREE.Group,
  mats: MaterialPalette,
  monsteraGroups: THREE.Group[],
  roommateCards: RoommateCardSlot[]
) {
  const group = new THREE.Group();
  group.name = 'LivingAndDining';

  // Woven Artisanal Area Rug
  const rug = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.02, 4.1), mats.wovenRug);
  rug.position.set(-1.35, 0.01, 1.5);
  rug.receiveShadow = true;
  group.add(rug);

  // Hero 3-Seater Low Linen Sofa (facing +X toward the sunlit East windows!)
  const sofa = new THREE.Group();
  sofa.position.set(-2.65, 0, 1.55);
  // Oak plinth & legs
  addBox(sofa, 0.92, 0.08, 2.55, 0, 0.16, 0, mats.oakDark);
  [-1.12, 1.12].forEach((lz) => {
    [-0.36, 0.36].forEach((lx) => addCylinder(sofa, 0.028, 0.022, 0.14, lx, 0.07, lz, mats.oakDark, 10));
  });
  // Seat & backrest cushions (warm oatmeal linen)
  [-0.78, 0, 0.78].forEach((cz) => {
    addBox(sofa, 0.84, 0.22, 0.76, 0.06, 0.31, cz, mats.linen);
    addBox(sofa, 0.22, 0.46, 0.75, -0.34, 0.56, cz, mats.linen);
  });
  // Side armrests
  addBox(sofa, 0.9, 0.38, 0.18, 0, 0.42, -1.2, mats.linen);
  addBox(sofa, 0.9, 0.38, 0.18, 0, 0.42, 1.2, mats.linen);
  // Sculptural Terracotta Accent Cushions!
  [
    { z: -0.82, rotZ: -0.22, rotY: 0.18 },
    { z: 0.08, rotZ: -0.2, rotY: -0.14 },
    { z: 0.88, rotZ: -0.24, rotY: -0.22 },
  ].forEach((c) => {
    const pillow = addBox(sofa, 0.14, 0.38, 0.4, -0.13, 0.57, c.z, mats.terracottaFabric);
    pillow.rotation.set(0, c.rotY, c.rotZ);
  });
  group.add(sofa);

  // 3 Floating 3D Roommate Portrait Cards arranged in a subtle curved arc above/behind the Living Sofa
  const arcSpecs = [
    {
      cand: INITIAL_CANDIDATES[1], // Meera (left wing)
      pos: new THREE.Vector3(-2.02, 1.62, 0.42),
      rotY: Math.PI * 0.5 - 0.24,
      w: 0.72,
      h: 0.96,
    },
    {
      cand: INITIAL_CANDIDATES[0], // Aarav (center hero centerpiece)
      pos: new THREE.Vector3(-2.14, 1.72, 1.55),
      rotY: Math.PI * 0.5,
      w: 0.84,
      h: 1.12,
    },
    {
      cand: INITIAL_CANDIDATES[2], // Kabir (right wing)
      pos: new THREE.Vector3(-2.02, 1.62, 2.68),
      rotY: Math.PI * 0.5 + 0.22,
      w: 0.72,
      h: 0.96,
    },
  ];

  arcSpecs.forEach((spec) => {
    const cardGroup = new THREE.Group();
    cardGroup.position.copy(spec.pos);
    cardGroup.rotation.y = spec.rotY;

    // Warm oak card backing plate
    addBox(cardGroup, spec.w + 0.04, spec.h + 0.04, 0.022, 0, 0, -0.012, mats.oakDark, true, true);
    // Subtle brass corner pin trim
    addCylinder(cardGroup, 0.016, 0.016, 0.03, 0, spec.h * 0.5 + 0.015, 0, mats.brass, 12, false);

    // Front tactile portrait print face
    const cardMat = mats.roommateCardMats[spec.cand.id] ?? mats.ceramicCream;
    const faceMesh = new THREE.Mesh(new THREE.PlaneGeometry(spec.w, spec.h), cardMat);
    faceMesh.position.z = 0.002;
    faceMesh.userData.roommateId = spec.cand.id;
    cardGroup.add(faceMesh);

    group.add(cardGroup);
    roommateCards.push({
      id: spec.cand.id,
      group: cardGroup,
      hitMesh: faceMesh,
      basePos: spec.pos.clone(),
      baseRotY: spec.rotY,
      forwardSpring: 0,
      forwardVel: 0,
      tiltX: 0,
      tiltY: 0,
    });
  });

  // Sculptural Solid Oak Coffee Table (x = -0.35, z = 1.45)
  const coffee = new THREE.Group();
  coffee.position.set(-0.35, 0, 1.45);
  addCylinder(coffee, 0.58, 0.56, 0.05, 0, 0.41, 0, mats.oakFurniture, 28);
  addCylinder(coffee, 0.18, 0.24, 0.39, 0, 0.195, 0, mats.oakDark, 20);
  // Art monograph books + ceramic mugs
  addBox(coffee, 0.28, 0.035, 0.22, -0.16, 0.455, -0.12, mats.plasterWarm);
  addBox(coffee, 0.24, 0.025, 0.19, -0.15, 0.485, -0.11, mats.terracottaFabric);
  addCylinder(coffee, 0.045, 0.042, 0.09, 0.18, 0.48, 0.16, mats.ceramicCream, 14);
  addCylinder(coffee, 0.045, 0.042, 0.09, 0.04, 0.48, 0.24, mats.terracottaPot, 14);
  group.add(coffee);

  // Floor-standing Lush Monstera in Sunlit East Corner (x = 3.45, z = 3.45)
  const livingMonstera = buildPottedMonstera(3.42, 0, 3.45, 1.28, mats);
  group.add(livingMonstera);
  monsteraGroups.push(livingMonstera);

  // Warm Wooden Dining Table + 4 Minimalist Chairs (x = 2.45, z = 0.85 — clear of Page Road!)
  const dining = new THREE.Group();
  dining.position.set(2.45, 0, 0.85);
  addBox(dining, 1.15, 0.055, 1.65, 0, 0.74, 0, mats.oakFurniture);
  [
    [-0.46, -0.68],
    [0.46, -0.68],
    [-0.46, 0.68],
    [0.46, 0.68],
  ].forEach(([lx, lz]) => {
    addCylinder(dining, 0.03, 0.024, 0.72, lx, 0.36, lz, mats.oakDark, 10);
  });
  // Ceramic centerpiece bowl
  addCylinder(dining, 0.18, 0.09, 0.08, 0, 0.81, 0, mats.ceramicCream, 18);
  // 4 minimalist dining chairs
  [
    { x: -0.7, z: -0.36, rot: 0 },
    { x: -0.7, z: 0.36, rot: 0 },
    { x: 0.7, z: -0.36, rot: Math.PI },
    { x: 0.7, z: 0.36, rot: Math.PI },
  ].forEach((ch) => {
    const chair = new THREE.Group();
    chair.position.set(ch.x, 0, ch.z);
    chair.rotation.y = ch.rot;
    addBox(chair, 0.42, 0.04, 0.42, 0, 0.45, 0, mats.oakFurniture);
    addBox(chair, 0.04, 0.42, 0.42, -0.19, 0.66, 0, mats.oakDark);
    [
      [-0.17, -0.17],
      [0.17, -0.17],
      [-0.17, 0.17],
      [0.17, 0.17],
    ].forEach(([cx, cz]) => addCylinder(chair, 0.016, 0.013, 0.44, cx, 0.22, cz, mats.oakDark, 8));
    dining.add(chair);
  });
  // Dining warm linen pendant dome light
  addCylinder(dining, 0.008, 0.008, 1.15, 0, 2.6, 0, mats.charcoalMetal, 8, false);
  addCylinder(dining, 0.16, 0.34, 0.22, 0, 1.98, 0, mats.lampShade, 20, false);
  addCylinder(dining, 0.05, 0.05, 0.07, 0, 1.92, 0, mats.warmBulbEmissive, 12, false);
  group.add(dining);

  root.add(group);
}

function buildKitchen(root: THREE.Group, mats: MaterialPalette, monsteraGroups: THREE.Group[]) {
  const group = new THREE.Group();
  group.name = 'ModularKitchen';

  // Matte Sage Base Cabinets along West (x = -3.75) & North (z = -6.25)
  addBox(group, 0.78, 0.88, 3.8, -3.78, 0.44, -4.1, mats.sageCabinet);
  addBox(group, 2.8, 0.88, 0.78, -2.05, 0.44, -6.28, mats.sageCabinet);
  // Terrazzo Countertops
  addBox(group, 0.82, 0.05, 3.84, -3.76, 0.905, -4.1, mats.terrazzo);
  addBox(group, 2.84, 0.05, 0.82, -2.05, 0.905, -6.26, mats.terrazzo);

  // Brass cabinet pulls
  [-2.6, -3.25, -3.9, -4.55].forEach((pz) => {
    addBox(group, 0.02, 0.16, 0.02, -3.37, 0.68, pz, mats.brass, false);
  });
  [-2.8, -2.15, -1.5, -0.85].forEach((px) => {
    addBox(group, 0.16, 0.02, 0.02, px, 0.74, -5.87, mats.brass, false);
  });

  // Brass Gooseneck Faucet & Basin on North Counter under Kitchen Window
  addBox(group, 0.62, 0.02, 0.45, -1.75, 0.935, -6.25, mats.charcoalMetal, false);
  addCylinder(group, 0.018, 0.02, 0.28, -1.75, 1.07, -6.48, mats.brass, 10);
  addBox(group, 0.03, 0.03, 0.15, -1.75, 1.2, -6.4, mats.brass, false);

  // Induction Hob + Warm Copper Kettle on West Counter
  addBox(group, 0.56, 0.02, 0.72, -3.76, 0.935, -3.2, mats.charcoalMetal, false);
  addCylinder(group, 0.09, 0.11, 0.15, -3.76, 1.01, -3.05, mats.brass, 16);

  // Floating Oak Shelves on West Kitchen Wall + Ceramic Jars + Trailing Pothos
  addBox(group, 0.34, 0.04, 2.2, -4.02, 1.78, -3.2, mats.oakFurniture);
  addBox(group, 0.34, 0.04, 2.2, -4.02, 2.24, -3.2, mats.oakFurniture);
  for (let i = 0; i < 4; i++) {
    addCylinder(group, 0.065, 0.065, 0.15, -3.98, 1.87, -2.4 - i * 0.45, mats.ceramicCream, 12);
  }
  const kitchenPothos = buildPottedMonstera(-3.98, 2.26, -2.55, 0.48, mats, true);
  group.add(kitchenPothos);
  monsteraGroups.push(kitchenPothos);

  // Matte Charcoal / Brushed Steel Double-Door Fridge (x = -3.68, z = -4.95)
  addBox(group, 0.86, 2.08, 0.92, -3.7, 1.04, -5.0, mats.fridgeBody);
  addBox(group, 0.02, 0.55, 0.025, -3.25, 1.38, -4.75, mats.brass, false);
  addBox(group, 0.02, 0.55, 0.025, -3.25, 1.38, -5.22, mats.brass, false);
  // Subtle magnetic paper notes on fridge door!
  addBox(group, 0.01, 0.18, 0.14, -3.26, 1.62, -4.88, mats.linen, false);
  addBox(group, 0.01, 0.14, 0.14, -3.26, 1.48, -5.08, mats.terracottaFabric, false);

  // Central Breakfast Island (x = -1.5, z = -3.15)
  addBox(group, 0.88, 0.88, 1.85, -1.52, 0.44, -3.15, mats.sageCabinet);
  addBox(group, 0.96, 0.06, 1.94, -1.52, 0.91, -3.15, mats.terrazzo);
  // Ceramic bowl & fruit + grocery canvas bag on island
  addCylinder(group, 0.16, 0.08, 0.08, -1.48, 0.98, -2.75, mats.ceramicCream, 16);
  addBox(group, 0.24, 0.28, 0.16, -1.52, 1.08, -3.55, mats.linen);
  // Two oak & matte charcoal counter stools on east side of island
  [-2.68, -3.58].forEach((sz) => {
    addCylinder(group, 0.17, 0.17, 0.045, -0.86, 0.66, sz, mats.oakFurniture, 16);
    addCylinder(group, 0.02, 0.04, 0.64, -0.86, 0.32, sz, mats.charcoalMetal, 10);
  });

  root.add(group);
}

function buildBedroomAndDesk(root: THREE.Group, mats: MaterialPalette, monsteraGroups: THREE.Group[]) {
  const group = new THREE.Group();
  group.name = 'BedroomAndDesk';

  // Warm Oak Platform Bed against East Wall (x = +3.24, z = -3.85)
  const bed = new THREE.Group();
  bed.position.set(3.24, 0, -3.85);
  // Oak headboard + platform base
  addBox(bed, 0.1, 1.08, 1.68, 0.95, 0.54, 0, mats.oakFurniture);
  addBox(bed, 1.92, 0.24, 1.62, 0, 0.16, 0, mats.oakDark);
  // Crisp off-white linen mattress & duvet
  addBox(bed, 1.82, 0.24, 1.54, -0.02, 0.38, 0, mats.linen);
  // Terracotta knit throw blanket across foot of bed
  addBox(bed, 0.72, 0.265, 1.57, -0.52, 0.385, 0, mats.terracottaFabric);
  // Plush sleeping pillows
  addBox(bed, 0.36, 0.14, 0.62, 0.66, 0.56, -0.38, mats.linen);
  addBox(bed, 0.36, 0.14, 0.62, 0.66, 0.56, 0.38, mats.linen);
  // Bedside Oak Nightstand + Warm Pendant Globe
  addBox(bed, 0.42, 0.46, 0.44, 0.72, 0.23, -1.12, mats.oakFurniture);
  addCylinder(bed, 0.008, 0.008, 1.85, 0.72, 2.25, -1.12, mats.charcoalMetal, 8, false);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 14), mats.lampShade);
  globe.position.set(0.72, 1.26, -1.12);
  bed.add(globe);
  group.add(bed);

  // Architectural WFH Desk against Inner Wall (x = +0.86, z = -4.95)
  const desk = new THREE.Group();
  desk.position.set(0.86, 0, -4.95);
  addBox(desk, 0.68, 0.045, 1.48, 0, 0.74, 0, mats.oakFurniture);
  [
    [-0.28, -0.66],
    [0.28, -0.66],
    [-0.28, 0.66],
    [0.28, 0.66],
  ].forEach(([lx, lz]) => addCylinder(desk, 0.018, 0.014, 0.72, lx, 0.36, lz, mats.charcoalMetal, 8));

  // Sleek Monitor + Laptop + Brass Articulating Desk Lamp
  addBox(desk, 0.03, 0.36, 0.62, -0.18, 1.04, -0.05, mats.charcoalMetal);
  addBox(desk, 0.015, 0.32, 0.58, -0.16, 1.04, -0.05, mats.screenGlow, false);
  addBox(desk, 0.14, 0.14, 0.08, -0.2, 0.82, -0.05, mats.charcoalMetal);
  // Open laptop base + angled lid
  addBox(desk, 0.22, 0.015, 0.3, 0.06, 0.77, 0.38, mats.charcoalMetal);
  const lid = addBox(desk, 0.012, 0.2, 0.3, -0.04, 0.87, 0.38, mats.screenGlow);
  lid.rotation.z = 0.22;
  // Brass lamp
  addCylinder(desk, 0.08, 0.09, 0.025, -0.14, 0.775, -0.52, mats.brass, 14);
  addCylinder(desk, 0.01, 0.01, 0.42, -0.16, 0.98, -0.52, mats.brass, 8);
  addCylinder(desk, 0.05, 0.09, 0.12, -0.08, 1.18, -0.5, mats.brass, 12);

  // Boucle Task Chair tucked nicely beside desk
  addCylinder(desk, 0.22, 0.21, 0.055, 0.38, 0.46, 0, mats.linen, 16);
  addBox(desk, 0.055, 0.36, 0.38, 0.56, 0.66, 0, mats.linen);
  addCylinder(desk, 0.024, 0.024, 0.36, 0.38, 0.26, 0, mats.charcoalMetal, 10);
  addCylinder(desk, 0.24, 0.24, 0.03, 0.38, 0.06, 0, mats.charcoalMetal, 12);
  group.add(desk);

  // Trailing Shelf & Plant near Bedroom Corner
  const bedPlant = buildPottedMonstera(3.75, 0, -6.15, 0.85, mats);
  group.add(bedPlant);
  monsteraGroups.push(bedPlant);

  root.add(group);
}

function buildBalcony(root: THREE.Group, mats: MaterialPalette, monsteraGroups: THREE.Group[]): THREE.Mesh[] {
  const group = new THREE.Group();
  group.name = 'SunlitBalcony';
  const stringBulbs: THREE.Mesh[] = [];

  // Bistro Table & 2 Lounge Chairs on Left Side of Balcony (x = -0.85, z = -8.65)
  addCylinder(group, 0.38, 0.38, 0.035, -0.85, 0.72, -8.65, mats.oakFurniture, 22);
  addCylinder(group, 0.028, 0.032, 0.7, -0.85, 0.35, -8.65, mats.charcoalMetal, 10);
  addCylinder(group, 0.22, 0.22, 0.025, -0.85, 0.015, -8.65, mats.charcoalMetal, 16);
  // Warm ceramic coffee cups & brass lantern on table
  addCylinder(group, 0.04, 0.038, 0.08, -0.74, 0.78, -8.56, mats.ceramicCream, 12);
  addCylinder(group, 0.075, 0.075, 0.18, -0.96, 0.83, -8.72, mats.brass, 12);
  addCylinder(group, 0.045, 0.045, 0.09, -0.96, 0.83, -8.72, mats.warmBulbEmissive, 10, false);

  [
    { x: -1.55, z: -8.65, rot: 0.35 },
    { x: -0.15, z: -8.95, rot: -2.45 },
  ].forEach((ch) => {
    const chair = new THREE.Group();
    chair.position.set(ch.x, 0, ch.z);
    chair.rotation.y = ch.rot;
    addCylinder(chair, 0.24, 0.24, 0.05, 0, 0.44, 0, mats.terracottaFabric, 14);
    addBox(chair, 0.05, 0.4, 0.42, -0.22, 0.64, 0, mats.oakDark);
    [
      [-0.18, -0.18],
      [0.18, -0.18],
      [-0.18, 0.18],
      [0.18, 0.18],
    ].forEach(([lx, lz]) => addCylinder(chair, 0.016, 0.014, 0.43, lx, 0.215, lz, mats.charcoalMetal, 8));
    group.add(chair);
  });

  // Balcony Terracotta Planters lining the Railing
  const p1 = buildPottedMonstera(-2.1, 0, -9.65, 1.05, mats);
  const p2 = buildPottedMonstera(3.75, 0, -9.55, 1.15, mats);
  const p3 = buildPottedMonstera(2.9, 0, -9.7, 0.78, mats);
  group.add(p1, p2, p3);
  monsteraGroups.push(p1, p2, p3);

  // Warm Festoon String Lights suspended in gentle catenary curves across pergola
  const bulbGeom = new THREE.SphereGeometry(0.036, 10, 8);
  const wirePointsA: THREE.Vector3[] = [];
  const wirePointsB: THREE.Vector3[] = [];

  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const x = -2.3 + u * 6.4;
    const sag = Math.sin(u * Math.PI) * 0.32;
    const y = 2.86 - sag;
    wirePointsA.push(new THREE.Vector3(x, y, -8.35));
    wirePointsB.push(new THREE.Vector3(x, y - 0.05, -9.65));

    if (i > 0 && i < 14) {
      const bulbA = new THREE.Mesh(bulbGeom, mats.warmBulbEmissive);
      bulbA.position.set(x, y - 0.04, -8.35);
      group.add(bulbA);
      stringBulbs.push(bulbA);

      if (i % 2 === 1) {
        const bulbB = new THREE.Mesh(bulbGeom, mats.warmBulbEmissive);
        bulbB.position.set(x, y - 0.09, -9.65);
        group.add(bulbB);
        stringBulbs.push(bulbB);
      }
    }
  }

  const wireMat = mats.charcoalMetal;
  const curveA = new THREE.CatmullRomCurve3(wirePointsA);
  const curveB = new THREE.CatmullRomCurve3(wirePointsB);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curveA, 24, 0.006, 5, false), wireMat));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curveB, 24, 0.006, 5, false), wireMat));

  root.add(group);
  return stringBulbs;
}

export function buildProceduralApartment(textures: ProceduralTextureSet): ApartmentSceneRig {
  const root = new THREE.Group();
  root.name = 'Flatmates2BHKProcedural';

  const mats = createMaterials(textures);
  const monsteraGroups: THREE.Group[] = [];
  const roommateCards: RoommateCardSlot[] = [];

  buildStructure(root, mats);
  const doorPivot = buildPortalAndEntry(root, mats, monsteraGroups);
  buildLivingAndDining(root, mats, monsteraGroups, roommateCards);
  buildKitchen(root, mats, monsteraGroups);
  buildBedroomAndDesk(root, mats, monsteraGroups);
  const stringBulbs = buildBalcony(root, mats, monsteraGroups);

  return {
    root,
    doorPivot,
    stringBulbs,
    monsteraGroups,
    roommateCards,
    isCustomGlb: false,
    dispose: () => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      mats.dispose();
    },
  };
}

export async function loadOptionalGlbOverride(url: string): Promise<THREE.Group | null> {
  try {
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    loader.setDRACOLoader(draco);

    const gltf = await loader.loadAsync(url);
    gltf.scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    draco.dispose();
    return gltf.scene;
  } catch {
    return null;
  }
}

export async function checkManifestAndBuildApartment(
  textures: ProceduralTextureSet
): Promise<ApartmentSceneRig> {
  // Always construct our rich procedural architectural rig so the doorway, string lights,
  // and golden sunbeam environment work seamlessly out of the box.
  const rig = buildProceduralApartment(textures);

  try {
    const params = new URLSearchParams(window.location.search);
    const paramModel = params.get('model');
    let customUrl: string | null = paramModel;

    if (!customUrl) {
      const res = await fetch('/models/manifest.json');
      if (res.ok) {
        const json = (await res.json()) as { customModelUrl?: string | null };
        customUrl = json.customModelUrl ?? null;
      }
    }

    if (customUrl) {
      const customGroup = await loadOptionalGlbOverride(customUrl);
      if (customGroup) {
        rig.root.clear();
        rig.root.add(customGroup);
        rig.isCustomGlb = true;
      }
    }
  } catch {
    // Graceful fallback: built-in procedural architectural 2BHK stays active.
  }

  return rig;
}
