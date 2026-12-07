'use client';

import { useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  MachineMode,
  MotionBlock,
  MotionSegment,
  Position,
} from './CncToolpathSimulator';

type ThreeNamespace = typeof import('three');
type VisualKind = 'rapid' | 'cut' | 'arc';
type VisualSegment = { start: Position; end: Position; kind: VisualKind };
type CameraPreset = 'isometric' | 'front' | 'top' | 'reset';

interface CncToolpath3DViewProps {
  active: boolean;
  machine: MachineMode;
  blocks: MotionBlock[];
  completedCount: number;
  activeIndex: number | null;
  progress: number;
  currentPosition: Position;
  toolName: string;
  spindleDirection: -1 | 0 | 1;
  spindleSpeed: number | null;
  coolant: boolean;
}

interface SceneResources {
  three: ThreeNamespace;
  scene: THREE.Scene;
  environmentTexture: THREE.Texture;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  tool: THREE.Group;
  spindle: THREE.Group;
  stock: THREE.Mesh;
  coolantSpray: THREE.Group;
  sparks: THREE.Group;
  machiningMarks: THREE.Group;
  drilledHoles: THREE.Group;
  labels: THREE.Group;
  cuttingLight: THREE.PointLight;
  rapidPath: THREE.Group;
  cuttingPath: THREE.Group;
  homePosition: THREE.Vector3;
  homeTarget: THREE.Vector3;
  lastVisualKey: string;
}

const buttonClass =
  'min-h-8 rounded-md border border-slate-700 px-2.5 text-[10px] font-semibold text-slate-300 transition hover:border-sky-400 hover:text-sky-200';

function distance(first: Position, second: Position) {
  return Math.hypot(
    second.x - first.x,
    second.y - first.y,
    second.z - first.z
  );
}

function interpolate(first: Position, second: Position, fraction: number): Position {
  return {
    x: first.x + (second.x - first.x) * fraction,
    y: first.y + (second.y - first.y) * fraction,
    z: first.z + (second.z - first.z) * fraction,
  };
}

function positionToWorld(
  position: Position,
  machine: MachineMode,
  three: ThreeNamespace
) {
  return machine === 'lathe'
    ? new three.Vector3(0, position.x / 2, position.z)
    : new three.Vector3(position.x, position.y, position.z);
}

function arcPoints(block: MotionBlock, machine: MachineMode): Position[] {
  if (block.kind !== 'arc-cw' && block.kind !== 'arc-ccw') {
    return [block.pathStart, block.pathEnd];
  }

  const start = machine === 'lathe'
    ? { u: block.pathStart.z, v: block.pathStart.x / 2 }
    : { u: block.pathStart.x, v: block.pathStart.y };
  const end = machine === 'lathe'
    ? { u: block.pathEnd.z, v: block.pathEnd.x / 2 }
    : { u: block.pathEnd.x, v: block.pathEnd.y };
  const dx = end.u - start.u;
  const dy = end.v - start.v;
  const chord = Math.hypot(dx, dy);
  if (chord < 0.001) return [block.pathStart, block.pathEnd];

  const radius = Math.max(Math.abs(block.radius ?? chord / 2), chord / 2);
  const midpoint = { u: (start.u + end.u) / 2, v: (start.v + end.v) / 2 };
  const height = Math.sqrt(Math.max(0, radius * radius - (chord * chord) / 4));
  const perpendicular = { u: -dy / chord, v: dx / chord };
  const centers = [
    { u: midpoint.u + perpendicular.u * height, v: midpoint.v + perpendicular.v * height },
    { u: midpoint.u - perpendicular.u * height, v: midpoint.v - perpendicular.v * height },
  ];
  const candidates = centers.map((center) => {
    const startAngle = Math.atan2(start.v - center.v, start.u - center.u);
    const endAngle = Math.atan2(end.v - center.v, end.u - center.u);
    let sweep = endAngle - startAngle;
    if (block.kind === 'arc-cw' && sweep >= 0) sweep -= Math.PI * 2;
    if (block.kind === 'arc-ccw' && sweep <= 0) sweep += Math.PI * 2;
    return { center, startAngle, sweep };
  });
  const arc = candidates.reduce((best, candidate) =>
    Math.abs(candidate.sweep) < Math.abs(best.sweep) ? candidate : best
  );
  const count = Math.max(12, Math.ceil(Math.abs(arc.sweep) * 12));

  return Array.from({ length: count + 1 }, (_, index) => {
    const fraction = index / count;
    const angle = arc.startAngle + arc.sweep * fraction;
    const u = arc.center.u + radius * Math.cos(angle);
    const v = arc.center.v + radius * Math.sin(angle);
    if (machine === 'lathe') {
      return {
        x: v * 2,
        y: interpolate(block.pathStart, block.pathEnd, fraction).y,
        z: u,
      };
    }
    return {
      x: u,
      y: v,
      z: block.pathStart.z + (block.pathEnd.z - block.pathStart.z) * fraction,
    };
  });
}

function getBlockSegments(block: MotionBlock, machine: MachineMode): VisualSegment[] {
  if (block.segments?.length) {
    return block.segments.map((segment: MotionSegment) => ({
      ...segment,
      kind: segment.kind === 'rapid' ? 'rapid' : 'cut',
    }));
  }
  if (block.distance < 0.001) return [];

  const points = arcPoints(block, machine);
  const kind: VisualKind =
    block.kind === 'rapid'
      ? 'rapid'
      : block.kind === 'arc-cw' || block.kind === 'arc-ccw'
        ? 'arc'
        : 'cut';

  return points.slice(1).map((point, index) => ({
    start: points[index],
    end: point,
    kind,
  }));
}

function getVisibleSegments(
  blocks: MotionBlock[],
  completedCount: number,
  activeIndex: number | null,
  progress: number,
  machine: MachineMode
): VisualSegment[] {
  const visible: VisualSegment[] = [];
  for (let index = 0; index < Math.min(completedCount, blocks.length); index += 1) {
    visible.push(...getBlockSegments(blocks[index], machine));
  }
  if (activeIndex === null || !blocks[activeIndex]) return visible;

  const activeSegments = getBlockSegments(blocks[activeIndex], machine);
  const activeDistance = activeSegments.reduce(
    (total, segment) => total + distance(segment.start, segment.end),
    0
  );
  const targetDistance = activeDistance * Math.max(0, Math.min(1, progress));
  let traversed = 0;
  for (const segment of activeSegments) {
    const segmentDistance = distance(segment.start, segment.end);
    const nextTraversed = traversed + segmentDistance;
    if (targetDistance >= nextTraversed) {
      visible.push(segment);
    } else if (targetDistance > traversed && segmentDistance > 0) {
      visible.push({
        ...segment,
        end: interpolate(segment.start, segment.end, (targetDistance - traversed) / segmentDistance),
      });
      break;
    } else {
      break;
    }
    traversed = nextTraversed;
  }
  return visible;
}

function allProgramPositions(blocks: MotionBlock[]) {
  return blocks.flatMap((block) => [
    block.start,
    block.end,
    block.pathStart,
    block.pathEnd,
    ...(block.segments ?? []).flatMap((segment) => [segment.start, segment.end]),
  ]);
}

function createTurningGeometry(
  three: ThreeNamespace,
  blocks: MotionBlock[],
  visibleSegments: VisualSegment[]
) {
  const cuttingPositions = blocks.flatMap((block) => {
    if (block.segments?.length) {
      return block.segments
        .filter((segment) => segment.kind !== 'rapid')
        .flatMap((segment) => [segment.start, segment.end]);
    }
    return block.kind === 'rapid' || block.kind === 'modal'
      ? []
      : [block.start, block.end, block.pathStart, block.pathEnd];
  });
  const positions = cuttingPositions.length ? cuttingPositions : allProgramPositions(blocks);
  const zValues = positions.map((position) => position.z);
  const inStockZValues = zValues.filter((value) => value <= 0);
  const stockRadius = Math.max(12, ...positions.map((position) => Math.abs(position.x) / 2)) + 3;
  const minZ = Math.min(-Math.max(30, stockRadius * 2.4), ...inStockZValues) - 3;
  const maxZ = 0;
  const sliceCount = 150;
  const radii = Array.from({ length: sliceCount + 1 }, () => stockRadius);
  const sliceZ = (index: number) => minZ + ((maxZ - minZ) * index) / sliceCount;

  visibleSegments.forEach((segment) => {
    if (segment.kind === 'rapid') return;
    if (segment.start.z === segment.end.z) {
      const nearest = Math.round(((segment.start.z - minZ) / (maxZ - minZ)) * sliceCount);
      const radius = Math.max(0.5, Math.min(Math.abs(segment.start.x), Math.abs(segment.end.x)) / 2);
      for (let index = Math.max(0, nearest - 1); index <= Math.min(sliceCount, nearest + 1); index += 1) {
        radii[index] = Math.min(radii[index], radius);
      }
      return;
    }
    const lowZ = Math.max(minZ, Math.min(segment.start.z, segment.end.z));
    const highZ = Math.min(maxZ, Math.max(segment.start.z, segment.end.z));
    const lowIndex = Math.max(0, Math.ceil(((lowZ - minZ) / (maxZ - minZ)) * sliceCount));
    const highIndex = Math.min(sliceCount, Math.floor(((highZ - minZ) / (maxZ - minZ)) * sliceCount));
    for (let index = lowIndex; index <= highIndex; index += 1) {
      const z = sliceZ(index);
      const fraction = (z - segment.start.z) / (segment.end.z - segment.start.z);
      const x = segment.start.x + (segment.end.x - segment.start.x) * fraction;
      radii[index] = Math.min(radii[index], Math.max(0.5, Math.abs(x) / 2));
    }
  });

  const profile: THREE.Vector2[] = [new three.Vector2(0, minZ)];
  radii.forEach((radius, index) => profile.push(new three.Vector2(radius, sliceZ(index))));
  profile.push(new three.Vector2(0, maxZ));

  const geometry = new three.LatheGeometry(profile, 64);
  geometry.rotateX(Math.PI / 2);
  const profileSegmentCount = profile.length - 1;
  const indexCount = geometry.getIndex()?.count ?? 0;
  let groupStart = 0;
  let groupMaterial = radii[0] < stockRadius - 0.05 ? 1 : 0;
  for (let face = 0; face < indexCount / 6; face += 1) {
    const segment = face % profileSegmentCount;
    const firstRadius = segment === 0
      ? radii[0]
      : radii[Math.min(sliceCount, segment - 1)];
    const secondRadius = segment >= sliceCount + 1
      ? radii[sliceCount]
      : radii[Math.min(sliceCount, segment)];
    const materialIndex =
      Math.min(firstRadius, secondRadius) < stockRadius - 0.05 ? 1 : 0;
    if (materialIndex !== groupMaterial) {
      geometry.addGroup(groupStart, face * 6 - groupStart, groupMaterial);
      groupStart = face * 6;
      groupMaterial = materialIndex;
    }
  }
  if (indexCount > groupStart) {
    geometry.addGroup(groupStart, indexCount - groupStart, groupMaterial);
  }
  return { geometry, minZ, maxZ, stockRadius, sliceCount, radii, sliceZ };
}

function addLine(
  three: ThreeNamespace,
  target: THREE.Group,
  segment: VisualSegment,
  machine: MachineMode
) {
  const start = positionToWorld(segment.start, machine, three);
  const end = positionToWorld(segment.end, machine, three);
  const geometry = new three.BufferGeometry().setFromPoints([start, end]);
  const material =
    segment.kind === 'rapid'
      ? new three.LineDashedMaterial({ color: 0xff5555, dashSize: 1.5, gapSize: 1 })
      : new three.LineBasicMaterial({
          color: segment.kind === 'arc' ? 0x4ade80 : 0x38bdf8,
          transparent: true,
          opacity: 0.95,
        });
  const line = new three.Line(geometry, material);
  if (segment.kind === 'rapid') line.computeLineDistances();
  target.add(line);
}

function clearGroup(group: THREE.Group) {
  for (const child of [...group.children]) {
    group.remove(child);
    child.traverse((object) => {
      if ('geometry' in object) {
        const mesh = object as THREE.Mesh | THREE.Line;
        mesh.geometry.dispose();
        const material = mesh.material;
        const materials = Array.isArray(material) ? material : [material];
        materials.forEach((item) => {
          item.dispose();
        });
      }
    });
  }
}

function disposeScene(resources: SceneResources) {
  resources.controls.dispose();
  resources.renderer.dispose();
  resources.environmentTexture.dispose();
  resources.scene.traverse((object) => {
    if (
      object instanceof resources.three.Mesh ||
      object instanceof resources.three.Line ||
      object instanceof resources.three.Sprite
    ) {
      if ('geometry' in object) object.geometry.dispose();
      const material = object.material;
      const materials = Array.isArray(material) ? material : [material];
      materials.forEach((item) => {
        if ('map' in item && item.map instanceof resources.three.Texture) {
          item.map.dispose();
        }
        item.dispose();
      });
    }
  });
  resources.renderer.domElement.remove();
}

function addSceneLabel(
  three: ThreeNamespace,
  group: THREE.Group,
  text: string,
  position: THREE.Vector3
) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.fillStyle = 'rgba(7, 17, 30, 0.88)';
  context.strokeStyle = '#38bdf8';
  context.lineWidth = 5;
  context.beginPath();
  context.roundRect(8, 8, 496, 112, 22);
  context.fill();
  context.stroke();
  context.font = 'bold 42px Arial, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#e0f2fe';
  context.fillText(text, 256, 64, 460);
  const texture = new three.CanvasTexture(canvas);
  texture.colorSpace = three.SRGBColorSpace;
  const sprite = new three.Sprite(
    new three.SpriteMaterial({ map: texture, transparent: true, depthTest: false })
  );
  sprite.position.copy(position);
  sprite.scale.set(16, 4, 1);
  group.add(sprite);
}

function createEffectParticles(
  three: ThreeNamespace,
  group: THREE.Group,
  count: number,
  color: number,
  radius: number
) {
  const material = new three.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  for (let index = 0; index < count; index += 1) {
    const particle = new three.Mesh(
      new three.SphereGeometry(radius * (0.55 + (index % 3) * 0.2), 8, 6),
      material
    );
    particle.userData.phase = (index / count) * Math.PI * 2;
    group.add(particle);
  }
}

function buildScene(
  three: ThreeNamespace,
  OrbitControlsClass: typeof OrbitControls,
  RoomEnvironmentClass: typeof RoomEnvironment,
  mount: HTMLDivElement,
  machine: MachineMode,
  initialPosition: Position,
  blocks: MotionBlock[]
): SceneResources {
  const scene = new three.Scene();
  scene.background = new three.Color('#06101e');
  const camera = new three.PerspectiveCamera(42, 1, 0.1, 1000);
  camera.position.set(82, 82, 72);
  const renderer = new three.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(mount.clientWidth || 640, mount.clientHeight || 390);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = three.PCFShadowMap;
  renderer.outputColorSpace = three.SRGBColorSpace;
  renderer.toneMapping = three.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  mount.appendChild(renderer.domElement);
  const pmremGenerator = new three.PMREMGenerator(renderer);
  const roomEnvironment = new RoomEnvironmentClass();
  const environmentTexture = pmremGenerator.fromScene(roomEnvironment, 0.04).texture;
  scene.environment = environmentTexture;
  scene.environmentIntensity = 0.72;
  roomEnvironment.traverse((object) => {
    if (object instanceof three.Mesh) {
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => material.dispose());
    }
  });
  pmremGenerator.dispose();

  const controls = new OrbitControlsClass(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0, 0, 0);

  scene.add(new three.AmbientLight(0xb9c9d8, 1.25));
  const keyLight = new three.DirectionalLight(0xfff1d6, 3.2);
  keyLight.position.set(65, 75, 110);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -80;
  keyLight.shadow.camera.right = 80;
  keyLight.shadow.camera.top = 80;
  keyLight.shadow.camera.bottom = -80;
  keyLight.shadow.bias = -0.00015;
  keyLight.shadow.radius = 4;
  scene.add(keyLight);
  const fillLight = new three.DirectionalLight(0xa6d7ff, 1.9);
  fillLight.position.set(-80, -45, 30);
  fillLight.castShadow = true;
  fillLight.shadow.mapSize.set(1024, 1024);
  fillLight.shadow.bias = -0.0002;
  fillLight.shadow.radius = 4;
  scene.add(fillLight);
  scene.add(new three.AxesHelper(28));

  const grid = new three.GridHelper(100, 40, 0x31516d, 0x1e344a);
  if (machine === 'lathe') {
    grid.position.y = -55;
  } else {
    grid.rotation.x = Math.PI / 2;
    grid.position.z = -14;
  }
  scene.add(grid);

  const spindle = new three.Group();
  scene.add(spindle);
  const tool = new three.Group();
  scene.add(tool);
  const rapidPath = new three.Group();
  const cuttingPath = new three.Group();
  const machiningMarks = new three.Group();
  const drilledHoles = new three.Group();
  const coolantSpray = new three.Group();
  const sparks = new three.Group();
  const labels = new three.Group();
  createEffectParticles(three, coolantSpray, 10, 0x7dd3fc, 0.28);
  createEffectParticles(three, sparks, 10, 0xfbbf24, 0.2);
  const cuttingLight = new three.PointLight(0x93dfff, 0, 28, 1.7);
  scene.add(
    rapidPath,
    cuttingPath,
    machiningMarks,
    drilledHoles,
    coolantSpray,
    sparks,
    labels,
    cuttingLight
  );

  const roughSteel = new three.MeshStandardMaterial({
    color: 0xb8c3ce,
    metalness: 0.85,
    roughness: 0.5,
  });
  const turnedSteel = new three.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.92,
    roughness: 0.15,
  });
  let stock: THREE.Mesh;
  let machineExtent = 50;
  let latheRadius = 15;
  let latheStartZ = -33;
  let latheTailstockZ = 28;
  let latheCenterZ = -10;

  if (machine === 'lathe') {
    const initial = createTurningGeometry(three, blocks, []);
    latheRadius = initial.stockRadius;
    const stockStartZ = initial.minZ;
    const chuckLength = Math.max(12, initial.stockRadius * 0.38);
    const headstockDepth = initial.stockRadius * 1.2;
    const tailstockStartZ = 4;
    const tailstockLength = Math.max(24, initial.stockRadius * 1.4);
    const machineStartZ = stockStartZ - chuckLength - headstockDepth;
    const machineEndZ = tailstockStartZ + tailstockLength;
    const machineLength = machineEndZ - machineStartZ;
    machineExtent = Math.max(initial.stockRadius * 3, machineLength * 0.72);
    latheStartZ = stockStartZ;
    latheTailstockZ = machineEndZ;
    latheCenterZ = (machineStartZ + machineEndZ) / 2;
    grid.position.y = -initial.stockRadius * 2.1;
    grid.scale.set(1, 1, machineLength / 100);

    const chuckRadius = initial.stockRadius * 1.25;
    const chuckCenter = stockStartZ - chuckLength / 2;
    const castIron = new three.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.38,
      roughness: 0.76,
    });
    const chuckSteel = new three.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.78,
      roughness: 0.3,
    });
    const jawSteel = new three.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.82,
      roughness: 0.24,
    });

    const latheBed = new three.Mesh(
      new three.BoxGeometry(chuckRadius * 2.4, chuckRadius * 0.45, machineLength),
      castIron
    );
    latheBed.position.set(0, -chuckRadius * 1.35, latheCenterZ);
    latheBed.castShadow = true;
    latheBed.receiveShadow = true;
    scene.add(latheBed);

    const railMaterial = new three.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.82,
      roughness: 0.28,
    });
    const slantRail = new three.Mesh(
      new three.BoxGeometry(chuckRadius * 1.8, chuckRadius * 0.24, machineLength * 0.9),
      railMaterial
    );
    slantRail.position.set(chuckRadius * 0.42, -chuckRadius * 1.3, latheCenterZ);
    slantRail.rotation.z = Math.PI / 4;
    slantRail.receiveShadow = true;
    scene.add(slantRail);

    const headstock = new three.Mesh(
      new three.BoxGeometry(chuckRadius * 1.7, chuckRadius * 1.6, headstockDepth),
      castIron
    );
    headstock.position.set(0, 0, stockStartZ - chuckLength - headstockDepth / 2);
    headstock.castShadow = true;
    headstock.receiveShadow = true;
    scene.add(headstock);
    const spindleNose = new three.Mesh(
      new three.CylinderGeometry(chuckRadius * 1.25, chuckRadius * 1.25, 4, 48),
      new three.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.3 })
    );
    spindleNose.rotation.x = Math.PI / 2;
    spindleNose.position.z = stockStartZ - chuckLength - 2;
    spindleNose.castShadow = true;
    spindle.add(spindleNose);

    const chuck = new three.Mesh(
      new three.CylinderGeometry(chuckRadius, chuckRadius, chuckLength, 48),
      chuckSteel
    );
    chuck.rotation.x = Math.PI / 2;
    chuck.position.z = chuckCenter;
    chuck.castShadow = true;
    spindle.add(chuck);
    const chuckFlange = new three.Mesh(
      new three.CylinderGeometry(chuckRadius * 1.13, chuckRadius * 1.13, 2, 48),
      new three.MeshStandardMaterial({ color: 0x475569, metalness: 0.84, roughness: 0.27 })
    );
    chuckFlange.rotation.x = Math.PI / 2;
    chuckFlange.position.z = stockStartZ - chuckLength - 1;
    spindle.add(chuckFlange);
    const chuckFace = new three.Mesh(
      new three.CylinderGeometry(chuckRadius * 0.94, chuckRadius * 0.94, 1.2, 48),
      new three.MeshStandardMaterial({ color: 0x475569, metalness: 0.84, roughness: 0.24 })
    );
    chuckFace.rotation.x = Math.PI / 2;
    chuckFace.position.z = stockStartZ - 0.6;
    spindle.add(chuckFace);

    for (let index = 0; index < 3; index += 1) {
      const angle = (index / 3) * Math.PI * 2;
      const jawGroup = new three.Group();
      jawGroup.position.set(
        Math.cos(angle) * (initial.stockRadius + 4),
        Math.sin(angle) * (initial.stockRadius + 4),
        stockStartZ + 5
      );
      jawGroup.rotation.z = angle;
      const jaw = new three.Mesh(new three.BoxGeometry(8, 4, 10), jawSteel);
      jaw.castShadow = true;
      jawGroup.add(jaw);
      const step = new three.Mesh(
        new three.BoxGeometry(3.2, 3.2, 8),
        jawSteel
      );
      step.position.set(-2.4, 0, 0);
      step.castShadow = true;
      jawGroup.add(step);
      for (let tooth = 0; tooth < 5; tooth += 1) {
        const rib = new three.Mesh(
          new three.BoxGeometry(0.35, 3.1, 0.55),
          new three.MeshStandardMaterial({ color: 0x64748b, metalness: 0.82, roughness: 0.3 })
        );
        rib.position.set(-3.82, 0, -3.8 + tooth * 1.5);
        jawGroup.add(rib);
      }
      spindle.add(jawGroup);
    }

    for (let index = 0; index < 3; index += 1) {
      const angle = (index / 3) * Math.PI * 2;
      const slot = new three.Mesh(
        new three.BoxGeometry(chuckRadius * 0.9, 0.42, 0.16),
        new three.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.35, roughness: 0.65 })
      );
      slot.position.set(
        Math.cos(angle) * chuckRadius * 0.82,
        Math.sin(angle) * chuckRadius * 0.82,
        stockStartZ - 0.6
      );
      slot.rotation.z = angle;
      spindle.add(slot);

      const lockSocket = new three.Mesh(
        new three.CylinderGeometry(1.15, 1.15, 0.5, 6),
        new three.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.35, roughness: 0.6 })
      );
      lockSocket.rotation.x = Math.PI / 2;
      lockSocket.position.set(
        Math.cos(angle) * chuckRadius * 0.84,
        Math.sin(angle) * chuckRadius * 0.84,
        stockStartZ - 0.45
      );
      spindle.add(lockSocket);
    }

    const turning = createTurningGeometry(three, blocks, []);
    stock = new three.Mesh(turning.geometry, [roughSteel, turnedSteel]);
    stock.castShadow = true;
    stock.receiveShadow = true;
    spindle.add(stock);

    const turretGroup = new three.Group();
    const turretOffsetX = initial.stockRadius * 1.9;
    const turretOffsetY = initial.stockRadius * 1.15;
    const turret = new three.Mesh(
      new three.CylinderGeometry(10, 10, 9, 8),
      new three.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.36 })
    );
    turret.rotation.z = Math.PI / 2;
    turret.position.set(turretOffsetX, turretOffsetY, 0);
    turret.castShadow = true;
    turretGroup.add(turret);
    for (let station = 0; station < 8; station += 1) {
      const angle = (station / 8) * Math.PI * 2;
      const socket = new three.Mesh(
        new three.CylinderGeometry(0.75, 0.75, 0.5, 6),
        new three.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.35, roughness: 0.6 })
      );
      socket.rotation.z = Math.PI / 2;
      socket.position.set(
        turretOffsetX - 4.8,
        turretOffsetY + Math.cos(angle) * 7.5,
        Math.sin(angle) * 7.5
      );
      turretGroup.add(socket);
    }

    const crossSlide = new three.Mesh(
      new three.BoxGeometry(initial.stockRadius * 1.5, 7, 22),
      castIron
    );
    crossSlide.position.set(initial.stockRadius * 1.65, initial.stockRadius * 0.95, 0);
    crossSlide.castShadow = true;
    turretGroup.add(crossSlide);
    const holderVectorLength = Math.hypot(turretOffsetX, turretOffsetY);
    const holderStartDistance = initial.stockRadius + 2;
    const holderLength = Math.max(10, holderVectorLength - holderStartDistance);
    const holderAngle = Math.atan2(turretOffsetY, turretOffsetX);
    const holderCenterDistance = holderStartDistance + holderLength / 2;
    const holder = new three.Mesh(
      new three.BoxGeometry(holderLength, 8, 8),
      new three.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.68, roughness: 0.36 })
    );
    holder.position.set(
      Math.cos(holderAngle) * holderCenterDistance,
      Math.sin(holderAngle) * holderCenterDistance,
      0
    );
    holder.rotation.z = holderAngle;
    holder.castShadow = true;
    turretGroup.add(holder);

    const insertShape = new three.Shape();
    insertShape.moveTo(-0.3, 0.25);
    insertShape.quadraticCurveTo(0, 0, 0.3, 0.25);
    insertShape.lineTo(1.9, 3.65);
    insertShape.lineTo(0, 7.3);
    insertShape.lineTo(-1.9, 3.65);
    insertShape.closePath();
    const insert = new three.Mesh(
      new three.ExtrudeGeometry(insertShape, {
        depth: 1.8,
        bevelEnabled: true,
        bevelSize: 0.12,
        bevelThickness: 0.12,
      }),
      new three.MeshStandardMaterial({
        color: 0xeab308,
        metalness: 0.78,
        roughness: 0.22,
      })
    );
    insert.position.z = -0.9;
    insert.castShadow = true;
    turretGroup.add(insert);
    const insertScrew = new three.Mesh(
      new three.CylinderGeometry(0.7, 0.7, 0.5, 6),
      new three.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 })
    );
    insertScrew.rotation.x = Math.PI / 2;
    insertScrew.position.set(0, 3.65, 0.94);
    turretGroup.add(insertScrew);
    const toolNose = new three.Mesh(
      new three.SphereGeometry(0.4, 12, 8),
      new three.MeshStandardMaterial({ color: 0xeab308, metalness: 0.78, roughness: 0.2 })
    );
    toolNose.position.set(0, 0.4, 0);
    turretGroup.add(toolNose);
    tool.add(turretGroup);

    const tailstock = new three.Group();
    const tailstockBody = new three.Mesh(
      new three.BoxGeometry(chuckRadius * 1.8, chuckRadius * 1.6, tailstockLength * 0.7),
      castIron
    );
    tailstockBody.position.z = tailstockStartZ + tailstockLength * 0.65;
    tailstockBody.castShadow = true;
    tailstock.add(tailstockBody);
    const quill = new three.Mesh(
      new three.CylinderGeometry(3, 3, tailstockLength * 0.55, 24),
      new three.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.28 })
    );
    quill.rotation.x = Math.PI / 2;
    quill.position.z = tailstockStartZ + tailstockLength * 0.2;
    tailstock.add(quill);
    const center = new three.Mesh(
      new three.ConeGeometry(2.4, 5, 24),
      new three.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.84, roughness: 0.22 })
    );
    center.rotation.x = -Math.PI / 2;
    center.position.z = tailstockStartZ - 1.5;
    tailstock.add(center);
    scene.add(tailstock);

    const axisGeometry = new three.BufferGeometry().setFromPoints([
      new three.Vector3(0, 0, machineStartZ - 8),
      new three.Vector3(0, 0, machineEndZ + 8),
    ]);
    scene.add(
      new three.Line(
        axisGeometry,
        new three.LineDashedMaterial({ color: 0x9ca3af, dashSize: 2, gapSize: 1.5 })
      )
    );
  } else {
    const castIron = new three.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.4,
      roughness: 0.74,
    });
    const bed = new three.Mesh(
      new three.BoxGeometry(90, 90, 10),
      castIron
    );
    bed.position.z = -20;
    bed.receiveShadow = true;
    scene.add(bed);
    const column = new three.Mesh(new three.BoxGeometry(18, 24, 66), castIron);
    column.position.set(25, -40, 13);
    column.castShadow = true;
    column.receiveShadow = true;
    scene.add(column);
    const crossBeam = new three.Mesh(new three.BoxGeometry(72, 18, 14), castIron);
    crossBeam.position.set(25, -40, 48);
    crossBeam.castShadow = true;
    scene.add(crossBeam);
    const table = new three.Mesh(
      new three.BoxGeometry(78, 78, 5),
      new three.MeshStandardMaterial({ color: 0x64748b, metalness: 0.82, roughness: 0.28 })
    );
    table.position.z = -12.5;
    table.receiveShadow = true;
    scene.add(table);
    for (let y = -34; y <= 34; y += 12) {
      const slot = new three.Mesh(
        new three.BoxGeometry(76, 1.1, 0.15),
        new three.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 })
      );
      slot.position.set(0, y, -9.9);
      scene.add(slot);
    }

    const viseBase = new three.Mesh(
      new three.BoxGeometry(68, 58, 4),
      new three.MeshStandardMaterial({ color: 0x334155, metalness: 0.68, roughness: 0.38 })
    );
    viseBase.position.set(25, 25, -6);
    viseBase.castShadow = true;
    viseBase.receiveShadow = true;
    scene.add(viseBase);
    const viseJawMaterial = new three.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.78,
      roughness: 0.3,
    });
    for (const x of [-2.5, 52.5]) {
      const jaw = new three.Mesh(new three.BoxGeometry(5, 54, 11), viseJawMaterial);
      jaw.position.set(x, 25, 1.5);
      jaw.castShadow = true;
      jaw.receiveShadow = true;
      scene.add(jaw);
      const jawCap = new three.Mesh(
        new three.BoxGeometry(5.3, 54, 1.2),
        new three.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.24 })
      );
      jawCap.position.set(x, 25, 7.6);
      scene.add(jawCap);
    }

    const stockMaterial = new three.MeshStandardMaterial({
      color: 0xb8c3ce,
      metalness: 0.85,
      roughness: 0.25,
    });
    stock = new three.Mesh(new three.BoxGeometry(50, 50, 12), stockMaterial);
    stock.position.set(25, 25, -6);
    stock.castShadow = true;
    stock.receiveShadow = true;
    scene.add(stock);
    const edges = new three.LineSegments(
      new three.EdgesGeometry(stock.geometry),
      new three.LineBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.42 })
    );
    edges.position.copy(stock.position);
    scene.add(edges);

    const spindleHousing = new three.Mesh(
      new three.CylinderGeometry(5.5, 5.5, 20, 32),
      castIron
    );
    spindleHousing.rotation.x = Math.PI / 2;
    spindleHousing.position.z = 17;
    tool.add(spindleHousing);
    const bt40Taper = new three.Mesh(
      new three.CylinderGeometry(4.2, 2.4, 8, 32),
      new three.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.28 })
    );
    bt40Taper.rotation.x = Math.PI / 2;
    bt40Taper.position.z = 16;
    bt40Taper.castShadow = true;
    tool.add(bt40Taper);
    const holderFlange = new three.Mesh(
      new three.CylinderGeometry(4.4, 4.4, 2, 32),
      new three.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.24 })
    );
    holderFlange.rotation.x = Math.PI / 2;
    holderFlange.position.z = 21;
    tool.add(holderFlange);
    const cutter = new three.Mesh(
      new three.CylinderGeometry(1.7, 1.2, 16, 20),
      new three.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.86,
        roughness: 0.2,
      })
    );
    cutter.rotation.x = Math.PI / 2;
    cutter.position.z = 7;
    cutter.castShadow = true;
    spindle.add(cutter);
    const cutterTip = new three.Mesh(
      new three.ConeGeometry(1.2, 3, 20),
      new three.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.22 })
    );
    cutterTip.rotation.x = -Math.PI / 2;
    cutterTip.position.z = 1.5;
    cutterTip.castShadow = true;
    spindle.add(cutterTip);
    const fluteMaterial = new three.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.9,
      roughness: 0.2,
    });
    for (let flute = 0; flute < 3; flute += 1) {
      const points = Array.from({ length: 28 }, (_, index) => {
        const t = index / 27;
        const angle = t * Math.PI * 3 + (flute * Math.PI * 2) / 3;
        return new three.Vector3(
          Math.cos(angle) * 1.58,
          Math.sin(angle) * 1.58,
          0.2 + t * 13.2
        );
      });
      const curve = new three.CatmullRomCurve3(points);
      const fluteLine = new three.Mesh(
        new three.TubeGeometry(curve, 36, 0.11, 5, false),
        fluteMaterial
      );
      spindle.add(fluteLine);
    }
    tool.add(spindle);
  }

  if (machine === 'lathe') {
    addSceneLabel(
      three,
      labels,
      'Mâm cặp 3 chấu',
      new three.Vector3(-latheRadius - 12, 0, latheStartZ - 5)
    );
    addSceneLabel(
      three,
      labels,
      'Phôi thép',
      new three.Vector3(-latheRadius - 12, latheRadius + 16, latheStartZ / 2)
    );
    addSceneLabel(
      three,
      labels,
      'Dao tiện CNMG / DNMG',
      new three.Vector3(latheRadius * 1.9 + 8, latheRadius * 1.4, latheStartZ / 2)
    );
    addSceneLabel(
      three,
      labels,
      'Gốc W (G54)',
      new three.Vector3(-latheRadius - 12, latheRadius + 16, 0)
    );
    addSceneLabel(
      three,
      labels,
      'Chống tâm',
      new three.Vector3(-latheRadius - 12, 0, latheTailstockZ - 8)
    );
  } else {
    addSceneLabel(three, labels, 'Ê-tô thủy lực', new three.Vector3(25, 54, 12));
    addSceneLabel(three, labels, 'Phôi thép', new three.Vector3(25, 25, 9));
    addSceneLabel(three, labels, 'Dao phay / BT40', new three.Vector3(36, 6, 27));
    addSceneLabel(three, labels, 'Gốc W (G54)', new three.Vector3(-8, -8, 6));
  }

  const axesOrigin = new three.Mesh(
    new three.SphereGeometry(0.8, 16, 12),
    new three.MeshBasicMaterial({ color: 0xf8fafc })
  );
  scene.add(axesOrigin);

  const homeTarget = new three.Vector3(
    machine === 'mill' ? 25 : 0,
    machine === 'mill' ? 25 : 0,
    machine === 'mill' ? -2 : latheCenterZ
  );
  const latheCameraDistance = Math.max(machineExtent * 1.65, latheRadius * 4.8);
  const homePosition = machine === 'lathe'
    ? new three.Vector3(
        homeTarget.x - latheCameraDistance * 0.81,
        homeTarget.y + latheCameraDistance * 0.58,
        homeTarget.z
      )
    : new three.Vector3(
        homeTarget.x + machineExtent * 2.5,
        homeTarget.y + machineExtent * 2.5,
        homeTarget.z + machineExtent * 2.2
      );
  camera.position.copy(homePosition);
  controls.target.copy(homeTarget);
  controls.update();

  const resources: SceneResources = {
    three,
    scene,
    environmentTexture,
    camera,
    renderer,
    controls,
    tool,
    spindle,
    stock,
    coolantSpray,
    sparks,
    machiningMarks,
    drilledHoles,
    labels,
    cuttingLight,
    rapidPath,
    cuttingPath,
    homePosition,
    homeTarget,
    lastVisualKey: '',
  };
  updateScene(resources, {
    machine,
    blocks: [],
    completedCount: 0,
    activeIndex: null,
    progress: 0,
    currentPosition: initialPosition,
    toolName: 'T0202',
    spindleDirection: 0,
    spindleSpeed: null,
    coolant: false,
  });
  return resources;
}

function updateScene(
  resources: SceneResources,
  props: Omit<CncToolpath3DViewProps, 'active'>
) {
  const { three } = resources;
  const { machine } = props;
  const visibleSegments = getVisibleSegments(
    props.blocks,
    props.completedCount,
    props.activeIndex,
    props.progress,
    machine
  );
  const progressBucket = Math.floor(props.progress * 30);
  const visualKey = [
    props.completedCount,
    props.activeIndex ?? '-',
    progressBucket,
    props.blocks.map((block) => block.code).join('|'),
  ].join(':');

  if (resources.lastVisualKey !== visualKey) {
    clearGroup(resources.rapidPath);
    clearGroup(resources.cuttingPath);
    clearGroup(resources.machiningMarks);
    clearGroup(resources.drilledHoles);
    visibleSegments.forEach((segment) => {
      addLine(
        three,
        segment.kind === 'rapid' ? resources.rapidPath : resources.cuttingPath,
        segment,
        machine
      );
      if (machine === 'mill' && segment.kind !== 'rapid' && Math.min(segment.start.z, segment.end.z) < 0) {
        const start = positionToWorld(segment.start, machine, three);
        const end = positionToWorld(segment.end, machine, three);
        start.z = 0.08;
        end.z = 0.08;
        if (start.distanceTo(end) > 0.05) {
          const groove = new three.Mesh(
            new three.TubeGeometry(
              new three.LineCurve3(start, end),
              12,
              0.22,
              6,
              false
            ),
            new three.MeshStandardMaterial({
              color: 0x38bdf8,
              emissive: 0x075985,
              metalness: 0.8,
              roughness: 0.24,
            })
          );
          resources.machiningMarks.add(groove);
        }
      }
    });
    if (machine === 'lathe') {
      const profile = createTurningGeometry(three, props.blocks, visibleSegments);
      resources.stock.geometry.dispose();
      resources.stock.geometry = profile.geometry;
      const finishRingMaterial = new three.LineBasicMaterial({
        color: 0xf1f5f9,
        transparent: true,
        opacity: 0.22,
      });
      for (let index = 3; index < profile.radii.length - 1; index += 5) {
        if (profile.radii[index] >= profile.stockRadius - 0.05) continue;
        const points = Array.from({ length: 64 }, (_, step) => {
          const angle = (step / 64) * Math.PI * 2;
          return new three.Vector3(
            profile.radii[index] * Math.cos(angle),
            profile.radii[index] * Math.sin(angle),
            profile.sliceZ(index)
          );
        });
        const ring = new three.LineLoop(
          new three.BufferGeometry().setFromPoints(points),
          finishRingMaterial
        );
        resources.machiningMarks.add(ring);
      }
    } else {
      const completedBlocks = props.blocks.slice(0, props.completedCount);
      if (props.activeIndex !== null && props.progress >= 0.5) {
        completedBlocks.push(props.blocks[props.activeIndex]);
      }
      const holes = new Map<string, { position: Position; radius: number }>();
      completedBlocks.forEach((block) => {
        if (!/\bG0?(?:81|82|83|84)\b/i.test(block.code)) return;
        const key = `${block.end.x.toFixed(2)}:${block.end.y.toFixed(2)}`;
        holes.set(key, {
          position: block.end,
          radius: Math.max(1.2, Math.min(3.5, block.toolDiameter / 2)),
        });
      });
      holes.forEach(({ position, radius }) => {
        const hole = new three.Mesh(
          new three.CylinderGeometry(radius, radius, 0.18, 24),
          new three.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.48, roughness: 0.58 })
        );
        hole.rotation.x = Math.PI / 2;
        hole.position.set(position.x, position.y, 0.08);
        resources.drilledHoles.add(hole);
      });
    }
    resources.lastVisualKey = visualKey;
  }

  const toolPosition = positionToWorld(props.currentPosition, machine, three);
  resources.tool.position.copy(toolPosition);
  resources.cuttingLight.position.copy(toolPosition);
  const activeBlock = props.activeIndex === null ? null : props.blocks[props.activeIndex];
  const inMaterial = machine === 'lathe'
    ? props.currentPosition.z <= 0 && props.currentPosition.x > 0
    : props.currentPosition.z < 0;
  const cutting = Boolean(
    activeBlock &&
    (activeBlock.kind === 'linear' ||
      activeBlock.kind === 'arc-cw' ||
      activeBlock.kind === 'arc-ccw' ||
      activeBlock.kind === 'cycle') &&
    props.progress > 0 &&
    inMaterial
  );
  resources.cuttingLight.intensity = cutting ? 2.4 : 0;
  resources.coolantSpray.visible = props.coolant;
  resources.sparks.visible = cutting;
  const elapsed = performance.now() / 1000;
  resources.coolantSpray.children.forEach((particle, index) => {
    const phase = particle.userData.phase as number;
    const travel = (elapsed * 2.6 + index * 0.13) % 1;
    particle.position.set(
      toolPosition.x + (machine === 'lathe' ? -4 : 0) + travel * (toolPosition.x < 0 ? 2 : -2),
      toolPosition.y + Math.sin(phase + elapsed * 8) * (machine === 'lathe' ? 3 : 2),
      toolPosition.z + 7 - travel * 7
    );
    particle.visible = props.coolant;
  });
  resources.sparks.children.forEach((particle) => {
    const phase = particle.userData.phase as number;
    const flicker = 0.35 + (Math.sin(elapsed * 19 + phase) + 1) * 0.35;
    particle.position.set(
      toolPosition.x + Math.cos(phase + elapsed * 3) * flicker * 2,
      toolPosition.y + Math.sin(phase + elapsed * 4) * flicker * 2,
      toolPosition.z + Math.sin(elapsed * 11 + phase) * flicker
    );
    particle.visible = cutting;
  });
  resources.spindle.rotation.z +=
    props.spindleDirection * Math.min(0.12, Math.max(0.004, (props.spindleSpeed ?? 500) / 50000));
}

export default function CncToolpath3DView({
  active,
  machine,
  blocks,
  completedCount,
  activeIndex,
  progress,
  currentPosition,
  toolName,
  spindleDirection,
  spindleSpeed,
  coolant,
}: CncToolpath3DViewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const resourcesRef = useRef<SceneResources | null>(null);
  const showLabelsRef = useRef(true);
  const latestPropsRef = useRef<Omit<CncToolpath3DViewProps, 'active'>>({
    machine,
    blocks,
    completedCount,
    activeIndex,
    progress,
    currentPosition,
    toolName,
    spindleDirection,
    spindleSpeed,
    coolant,
  });
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [showLabels, setShowLabels] = useState(true);

  useEffect(() => {
    latestPropsRef.current = {
      machine,
      blocks,
      completedCount,
      activeIndex,
      progress,
      currentPosition,
      toolName,
      spindleDirection,
      spindleSpeed,
      coolant,
    };
  }, [
    machine,
    blocks,
    completedCount,
    activeIndex,
    progress,
    currentPosition,
    toolName,
    spindleDirection,
    spindleSpeed,
    coolant,
  ]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let cancelled = false;
    let observer: ResizeObserver | null = null;
    let resources: SceneResources | null = null;

    void Promise.all([
      import('three'),
      import('three/examples/jsm/controls/OrbitControls.js'),
      import('three/examples/jsm/environments/RoomEnvironment.js'),
    ])
      .then(([three, controlsModule, roomEnvironmentModule]) => {
        if (cancelled) return;
        try {
          resources = buildScene(
            three,
            controlsModule.OrbitControls,
            roomEnvironmentModule.RoomEnvironment,
            mount,
            machine,
            latestPropsRef.current.currentPosition,
            latestPropsRef.current.blocks
          );
          resources.labels.visible = showLabelsRef.current;
          resourcesRef.current = resources;
          observer = new ResizeObserver((entries) => {
            const entry = entries[0];
            if (!entry || !resources) return;
            const width = Math.max(1, entry.contentRect.width);
            const height = Math.max(1, entry.contentRect.height);
            resources.camera.aspect = width / height;
            resources.camera.updateProjectionMatrix();
            resources.renderer.setSize(width, height);
          });
          observer.observe(mount);
          updateScene(resources, latestPropsRef.current);
          setStatus('ready');
          setErrorMessage('');
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Không xác định được lỗi WebGL.';
          setErrorMessage(`Không thể khởi tạo trình mô phỏng 3D: ${message}`);
          setStatus('error');
        }
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Không tải được Three.js.';
        setErrorMessage(`Không thể tải trình mô phỏng 3D: ${message}`);
        setStatus('error');
      });

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (resources) disposeScene(resources);
      resourcesRef.current = null;
    };
  }, [machine]);

  useEffect(() => {
    if (!active || status !== 'ready') return;
    let frameId = 0;
    const animate = () => {
      const resources = resourcesRef.current;
      if (resources) {
        updateScene(resources, latestPropsRef.current);
        resources.controls.update();
        resources.renderer.render(resources.scene, resources.camera);
      }
      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [active, status]);

  const chooseCamera = (preset: CameraPreset) => {
    const resources = resourcesRef.current;
    if (!resources) return;
    const { camera, controls, homePosition, homeTarget } = resources;
    controls.target.copy(homeTarget);
    if (preset === 'isometric' || preset === 'reset') {
      camera.position.copy(homePosition);
    } else if (preset === 'front') {
      const distance = homePosition.distanceTo(homeTarget);
      if (machine === 'lathe') {
        camera.position.set(homeTarget.x - distance, homeTarget.y + distance * 0.18, homeTarget.z);
      } else {
        camera.position.set(homeTarget.x, homeTarget.y - distance, homeTarget.z + distance * 0.25);
      }
    } else {
      const distance = homePosition.distanceTo(homeTarget);
      if (machine === 'lathe') {
        camera.position.set(homeTarget.x, homeTarget.y + distance, homeTarget.z);
      } else {
        camera.position.set(homeTarget.x, homeTarget.y, homeTarget.z + distance);
      }
    }
    controls.update();
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-700 bg-[#06101e]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 px-3 py-2">
        <div className="flex flex-wrap gap-1.5" aria-label="Góc nhìn mô phỏng 3D">
          <button type="button" className={buttonClass} onClick={() => chooseCamera('isometric')}>Góc nhìn trục đo (Isometric 3D)</button>
          <button type="button" className={buttonClass} onClick={() => chooseCamera('front')}>Mặt chính diện</button>
          <button type="button" className={buttonClass} onClick={() => chooseCamera('top')}>Nhìn từ trên (Top)</button>
          <button type="button" className={buttonClass} onClick={() => chooseCamera('reset')}>Reset Camera</button>
          <button
            type="button"
            className={buttonClass}
            aria-pressed={showLabels}
            onClick={() => {
              const next = !showLabels;
              setShowLabels(next);
              showLabelsRef.current = next;
              if (resourcesRef.current) resourcesRef.current.labels.visible = next;
            }}
          >
            {showLabels ? 'Ẩn nhãn 3D' : 'Hiện nhãn 3D'}
          </button>
        </div>
        <span className="font-mono text-[9px] text-slate-400">
          Kéo để xoay · cuộn để zoom · {toolName}
        </span>
      </div>
      <div className="relative h-[390px] min-h-64 w-full">
        <div ref={mountRef} className="h-full w-full" aria-label="Khung mô phỏng WebGL 3D" />
        {status === 'loading' && (
          <p className="absolute inset-0 grid place-items-center bg-[#06101e]/80 text-sm text-sky-200">
            Đang khởi tạo mô phỏng WebGL…
          </p>
        )}
        {status === 'error' && (
          <p role="alert" className="absolute inset-x-4 bottom-4 rounded-lg border border-rose-400/40 bg-rose-950/90 p-3 text-xs leading-relaxed text-rose-100">
            {errorMessage} Bạn vẫn có thể tiếp tục với chế độ 2D.
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700 px-3 py-2 text-[10px] text-slate-400">
        <span>
          {machine === 'lathe'
            ? 'Mâm cặp 3 chấu · phôi trụ · dao tiện hợp kim'
            : 'Bàn T-slot · ê-tô thủy lực · phôi thép'}
        </span>
        <span className="flex gap-3 font-mono">
          <span className="text-red-400">X</span>
          <span className="text-green-400">Y</span>
          <span className="text-blue-400">Z</span>
          <span>{spindleDirection ? `M${spindleDirection === 1 ? '03' : '04'} · ${spindleSpeed ?? '---'} rpm` : 'SPINDLE STOP'}</span>
        </span>
      </div>
    </div>
  );
}
