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
type VisualSegment = {
  start: Position;
  end: Position;
  kind: VisualKind;
  toolRadius: number;
  spindleDirection: -1 | 0 | 1;
};
type CameraPreset = 'isometric' | 'front' | 'right' | 'top' | 'reset';
type TurningProfile = {
  minZ: number;
  maxZ: number;
  stockRadius: number;
  radii: number[];
};
type ChipParticle = {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  age: number;
  lifetime: number;
};
type SceneUpdateProps = Pick<
  CncToolpath3DViewProps,
  | 'machine'
  | 'blocks'
  | 'completedCount'
  | 'activeIndex'
  | 'progress'
  | 'currentPosition'
  | 'toolName'
  | 'spindleDirection'
  | 'playbackDirection'
  | 'spindleSpeed'
  | 'coolant'
>;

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
  playbackDirection: -1 | 1;
  spindleSpeed: number | null;
  feed: number | null;
  coolant: boolean;
  isPlaying: boolean;
  isComplete: boolean;
  speed: number;
  timelineProgress: number;
  onStop: () => void;
  onStepBack: () => void;
  onReverse: () => void;
  onPlay: () => void;
  onSingleBlock: () => void;
  onSeek: (progress: number) => void;
  onSpeedChange: (speed: number) => void;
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
  toolStandbyPosition: THREE.Vector3;
  stockShell: THREE.Mesh | null;
  stockOutline: THREE.LineSegments;
  turningProfile: TurningProfile | null;
  millingSurface: THREE.Mesh | null;
  coolantSpray: THREE.Group;
  coolantJet: THREE.Line;
  sparks: THREE.Group;
  chips: ChipParticle[];
  chipSpawnTimer: number;
  chipCursor: number;
  lastFrameTime: number;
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
  'min-h-8 rounded-md border border-slate-300 bg-white px-2.5 text-[10px] font-semibold text-slate-700 transition hover:border-blue-500 hover:text-blue-700';

const playbackButtonClass =
  'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-blue-500 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40';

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
      toolRadius: Math.max(0.5, (block.toolDiameter ?? 5) / 2),
      spindleDirection: block.spindleDirection,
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
    toolRadius: Math.max(0.5, (block.toolDiameter ?? 5) / 2),
    spindleDirection: block.spindleDirection,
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
  const sliceCount = 200;
  const radii = Array.from({ length: sliceCount + 1 }, () => stockRadius);
  const sliceZ = (index: number) => minZ + ((maxZ - minZ) * index) / sliceCount;

  visibleSegments.forEach((segment) => {
    if (segment.kind === 'rapid' || segment.spindleDirection === 0) return;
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
  geometry.computeVertexNormals();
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
      ? new three.LineDashedMaterial({ color: 0xdc2626, dashSize: 1.5, gapSize: 1 })
      : new three.LineBasicMaterial({
          color: 0x0284c7,
          transparent: true,
          opacity: 0.95,
        });
  const line = new three.Line(geometry, material);
  if (segment.kind === 'rapid') line.computeLineDistances();
  target.add(line);
}

function addCadOutline(three: ThreeNamespace, mesh: THREE.Mesh) {
  const outline = new three.LineSegments(
    new three.EdgesGeometry(mesh.geometry, 18),
    new three.LineBasicMaterial({ color: 0x1e293b })
  );
  mesh.add(outline);
  return outline;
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
  context.fillStyle = 'rgba(255, 255, 255, 0.94)';
  context.strokeStyle = '#0284c7';
  context.lineWidth = 5;
  context.beginPath();
  context.roundRect(8, 8, 496, 112, 22);
  context.fill();
  context.stroke();
  context.font = 'bold 42px Arial, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#0f172a';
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

function createMetalChips(
  three: ThreeNamespace,
  group: THREE.Group,
  count: number
): ChipParticle[] {
  const materials = [
    new three.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.94, roughness: 0.2 }),
    new three.MeshStandardMaterial({ color: 0xeab308, metalness: 0.88, roughness: 0.24 }),
  ];
  return Array.from({ length: count }, (_, index) => {
    const mesh = new three.Mesh(new three.TetrahedronGeometry(0.24, 0), materials[index % materials.length]);
    mesh.visible = false;
    mesh.castShadow = false;
    group.add(mesh);
    return {
      mesh,
      velocity: new three.Vector3(),
      age: 0,
      lifetime: 0,
    };
  });
}

function updateMillingSurface(
  three: ThreeNamespace,
  surface: THREE.Mesh,
  segments: VisualSegment[],
  holes: Array<{ position: Position; radius: number }>
) {
  const geometry = surface.geometry;
  const positions = geometry.getAttribute('position') as THREE.BufferAttribute;
  const colors = geometry.getAttribute('color') as THREE.BufferAttribute;
  const baseColor = new three.Color(0x8c7853);
  const cutColor = new three.Color(0xcbd5e1);
  const holeColor = new three.Color(0x334155);

  for (let index = 0; index < positions.count; index += 1) {
    const localX = positions.getX(index);
    const localY = positions.getY(index);
    const x = localX + 25;
    const y = localY + 25;
    let depth = 0;
    let isHole = false;

    segments.forEach((segment) => {
      if (
        segment.kind === 'rapid' ||
        segment.spindleDirection === 0 ||
        Math.min(segment.start.z, segment.end.z) >= 0
      ) return;
      const dx = segment.end.x - segment.start.x;
      const dy = segment.end.y - segment.start.y;
      const lengthSquared = dx * dx + dy * dy;
      const fraction = lengthSquared > 1e-6
        ? Math.max(0, Math.min(1, ((x - segment.start.x) * dx + (y - segment.start.y) * dy) / lengthSquared))
        : 1;
      const nearestX = segment.start.x + dx * fraction;
      const nearestY = segment.start.y + dy * fraction;
      const distanceFromPath = Math.hypot(x - nearestX, y - nearestY);
      if (distanceFromPath > segment.toolRadius) return;
      const cutDepth = lengthSquared > 1e-6
        ? segment.start.z + (segment.end.z - segment.start.z) * fraction
        : Math.min(segment.start.z, segment.end.z);
      depth = Math.min(depth, Math.max(-12, cutDepth));
    });

    holes.forEach(({ position, radius }) => {
      if (Math.hypot(x - position.x, y - position.y) > radius) return;
      depth = Math.min(depth, Math.max(-12, position.z));
      isHole = true;
    });

    positions.setZ(index, depth);
    const color = isHole ? holeColor : depth < 0 ? cutColor : baseColor;
    colors.setXYZ(index, color.r, color.g, color.b);
  }
  positions.needsUpdate = true;
  colors.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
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
  scene.background = null;
  const camera = new three.PerspectiveCamera(42, 1, 0.1, 1000);
  camera.position.set(82, 82, 72);
  const renderer = new three.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(mount.clientWidth || 640, mount.clientHeight || 390);
  renderer.setClearColor(0xffffff, 0);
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
  scene.environmentIntensity = 0.55;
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

  scene.add(new three.AmbientLight(0xf8fafc, 2));
  const keyLight = new three.DirectionalLight(0xffffff, 2.8);
  keyLight.position.set(65, 90, 110);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -80;
  keyLight.shadow.camera.right = 80;
  keyLight.shadow.camera.top = 80;
  keyLight.shadow.camera.bottom = -80;
  keyLight.shadow.bias = -0.00015;
  keyLight.shadow.radius = 4;
  scene.add(keyLight);
  const fillLight = new three.DirectionalLight(0xdbeafe, 1.2);
  fillLight.position.set(-80, -45, 30);
  scene.add(fillLight);

  const spindle = new three.Group();
  scene.add(spindle);
  const tool = new three.Group();
  scene.add(tool);
  const workholding = new three.Group();
  scene.add(workholding);
  const rapidPath = new three.Group();
  const cuttingPath = new three.Group();
  const machiningMarks = new three.Group();
  const drilledHoles = new three.Group();
  const coolantSpray = new three.Group();
  const chipsGroup = new three.Group();
  const sparks = new three.Group();
  const labels = new three.Group();
  createEffectParticles(three, coolantSpray, 10, 0x7dd3fc, 0.28);
  const chips = createMetalChips(three, chipsGroup, 20);
  createEffectParticles(three, sparks, 10, 0xfbbf24, 0.2);
  const coolantJet = new three.Line(
    new three.BufferGeometry().setFromPoints([
      new three.Vector3(),
      new three.Vector3(),
    ]),
    new three.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.42 })
  );
  coolantJet.visible = false;
  const cuttingLight = new three.PointLight(0xff8a2a, 0, 28, 1.7);
  scene.add(
    rapidPath,
    cuttingPath,
    machiningMarks,
    drilledHoles,
    coolantSpray,
    coolantJet,
    chipsGroup,
    sparks,
    labels,
    cuttingLight
  );

  const roughSteel = new three.MeshStandardMaterial({
    color: 0x1d4ed8,
    metalness: 0.62,
    roughness: 0.5,
  });
  const turnedSteel = new three.MeshStandardMaterial({
    color: 0x1d4ed8,
    metalness: 0.92,
    roughness: 0.15,
  });
  let stock: THREE.Mesh;
  let turningProfile: TurningProfile | null = null;
  let millingSurface: THREE.Mesh | null = null;
  let stockShell: THREE.Mesh | null = null;
  let stockOutline: THREE.LineSegments;
  let machineExtent = 50;
  let latheRadius = 15;
  let latheStartZ = -33;
  let latheCenterZ = -10;
  let toolStandbyPosition = new three.Vector3(25, 25, 20);

  if (machine === 'lathe') {
    const initial = createTurningGeometry(three, blocks, []);
    turningProfile = {
      minZ: initial.minZ,
      maxZ: initial.maxZ,
      stockRadius: initial.stockRadius,
      radii: initial.radii,
    };
    latheRadius = initial.stockRadius;
    const stockStartZ = initial.minZ;
    const chuckLength = Math.max(12, initial.stockRadius * 0.38);
    const headstockDepth = initial.stockRadius * 1.2;
    const machineStartZ = stockStartZ - chuckLength;
    const machineEndZ = initial.maxZ;
    const machineLength = machineEndZ - machineStartZ;
    machineExtent = Math.max(initial.stockRadius * 3, machineLength * 0.72);
    latheStartZ = stockStartZ;
    latheCenterZ = (initial.minZ + initial.maxZ) / 2;
    toolStandbyPosition = new three.Vector3(0, initial.stockRadius + 6, 2);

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
      color: 0xd4c59a,
      metalness: 0.42,
      roughness: 0.42,
    });

    const latheBed = new three.Mesh(
      new three.BoxGeometry(chuckRadius * 2.4, chuckRadius * 0.45, machineLength),
      castIron
    );
    latheBed.visible = false;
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
    slantRail.visible = false;
    slantRail.position.set(chuckRadius * 0.42, -chuckRadius * 1.3, latheCenterZ);
    slantRail.rotation.z = Math.PI / 4;
    slantRail.receiveShadow = true;
    scene.add(slantRail);

    const headstock = new three.Mesh(
      new three.BoxGeometry(chuckRadius * 1.7, chuckRadius * 1.6, headstockDepth),
      castIron
    );
    headstock.visible = false;
    headstock.position.set(0, 0, stockStartZ - chuckLength - headstockDepth / 2);
    headstock.castShadow = true;
    headstock.receiveShadow = true;
    scene.add(headstock);
    const spindleNose = new three.Mesh(
      new three.CylinderGeometry(chuckRadius * 1.25, chuckRadius * 1.25, 4, 48),
      new three.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.3 })
    );
    spindleNose.visible = false;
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
      const jawProfile = new three.Shape();
      jawProfile.moveTo(-4, -2);
      jawProfile.lineTo(4, -2);
      jawProfile.lineTo(4, 2);
      jawProfile.lineTo(-0.8, 2);
      jawProfile.lineTo(-0.8, 0.8);
      jawProfile.lineTo(-4, 0.8);
      jawProfile.closePath();
      const jawGeometry = new three.ExtrudeGeometry(jawProfile, {
        depth: 10,
        bevelEnabled: true,
        bevelSegments: 1,
        bevelSize: 0.12,
        bevelThickness: 0.12,
      });
      jawGeometry.translate(0, 0, -5);
      const jaw = new three.Mesh(jawGeometry, jawSteel);
      jaw.castShadow = true;
      addCadOutline(three, jaw);
      jawGroup.add(jaw);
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

    stock = new three.Mesh(initial.geometry, [roughSteel, turnedSteel]);
    stock.castShadow = true;
    stock.receiveShadow = true;
    spindle.add(stock);
    stockOutline = addCadOutline(three, stock);
    stockShell = new three.Mesh(
      new three.CylinderGeometry(
        initial.stockRadius + 2.5,
        initial.stockRadius + 2.5,
        initial.maxZ - initial.minZ,
        64
      ),
      new three.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.48,
        roughness: 0.58,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      })
    );
    stockShell.rotation.x = Math.PI / 2;
    stockShell.position.z = (initial.minZ + initial.maxZ) / 2;
    stockShell.renderOrder = 1;
    addCadOutline(three, stockShell);
    spindle.add(stockShell);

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
    turretGroup.visible = false;

    const toolHolderHeight = 20;
    const toolHolderShape = new three.Shape();
    toolHolderShape.moveTo(-4, 3);
    toolHolderShape.lineTo(4, 3);
    toolHolderShape.lineTo(4, toolHolderHeight + 3);
    toolHolderShape.lineTo(-4, toolHolderHeight + 9);
    toolHolderShape.closePath();
    const toolHolderGeometry = new three.ExtrudeGeometry(toolHolderShape, {
      depth: 8,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: 0.15,
      bevelThickness: 0.15,
    });
    toolHolderGeometry.translate(0, 0, -4);
    const toolHolder = new three.Mesh(
      toolHolderGeometry,
      new three.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.3 })
    );
    toolHolder.castShadow = true;
    addCadOutline(three, toolHolder);
    tool.add(toolHolder);

    const cadInsertShape = new three.Shape();
    cadInsertShape.moveTo(0, 0);
    cadInsertShape.lineTo(-2.1, 3);
    cadInsertShape.lineTo(-1.5, 6);
    cadInsertShape.lineTo(1.5, 6);
    cadInsertShape.lineTo(2.1, 3);
    cadInsertShape.closePath();
    const cadInsert = new three.Mesh(
      new three.ExtrudeGeometry(cadInsertShape, {
        depth: 2.4,
        bevelEnabled: true,
        bevelSize: 0.1,
        bevelThickness: 0.1,
      }),
      new three.MeshStandardMaterial({ color: 0xeab308, metalness: 0.84, roughness: 0.2 })
    );
    cadInsert.position.z = -1.2;
    cadInsert.castShadow = true;
    addCadOutline(three, cadInsert);
    tool.add(cadInsert);
    const torxShape = new three.Shape();
    for (let point = 0; point < 12; point += 1) {
      const angle = (point / 12) * Math.PI * 2;
      const radius = point % 2 === 0 ? 0.48 : 0.3;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (point === 0) torxShape.moveTo(x, y);
      else torxShape.lineTo(x, y);
    }
    torxShape.closePath();
    const insertTorx = new three.Mesh(
      new three.ExtrudeGeometry(torxShape, { depth: 0.18, bevelEnabled: false }),
      new three.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.32 })
    );
    insertTorx.position.set(0, 3.3, 1.25);
    tool.add(insertTorx);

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
    bed.visible = false;
    bed.position.z = -20;
    bed.receiveShadow = true;
    scene.add(bed);
    const column = new three.Mesh(new three.BoxGeometry(18, 24, 66), castIron);
    column.visible = false;
    column.position.set(25, -40, 13);
    column.castShadow = true;
    column.receiveShadow = true;
    scene.add(column);
    const crossBeam = new three.Mesh(new three.BoxGeometry(72, 18, 14), castIron);
    crossBeam.visible = false;
    crossBeam.position.set(25, -40, 48);
    crossBeam.castShadow = true;
    scene.add(crossBeam);
    const table = new three.Mesh(
      new three.BoxGeometry(78, 78, 5),
      new three.MeshStandardMaterial({ color: 0x64748b, metalness: 0.82, roughness: 0.28 })
    );
    table.visible = false;
    table.position.z = -12.5;
    table.receiveShadow = true;
    scene.add(table);
    for (let y = -34; y <= 34; y += 12) {
      const slot = new three.Mesh(
        new three.BoxGeometry(76, 1.1, 0.15),
        new three.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 })
      );
      slot.visible = false;
      slot.position.set(0, y, -9.9);
      scene.add(slot);
    }

    const viseBase = new three.Mesh(
      new three.BoxGeometry(64, 56, 3),
      new three.MeshStandardMaterial({ color: 0x335c81, metalness: 0.68, roughness: 0.38 })
    );
    viseBase.position.set(25, 25, -13.5);
    viseBase.castShadow = true;
    viseBase.receiveShadow = true;
    addCadOutline(three, viseBase);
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
      addCadOutline(three, jaw);
      scene.add(jaw);
      const jawCap = new three.Mesh(
        new three.BoxGeometry(5.3, 54, 1.2),
        new three.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.24 })
      );
      jawCap.position.set(x, 25, 7.6);
      addCadOutline(three, jawCap);
      scene.add(jawCap);
    }

    const stockMaterial = new three.MeshStandardMaterial({
      color: 0x8c7853,
      metalness: 0.64,
      roughness: 0.38,
    });
    const openTopMaterial = new three.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      colorWrite: false,
      depthWrite: false,
    });
    stock = new three.Mesh(
      new three.BoxGeometry(50, 50, 12),
      [stockMaterial, stockMaterial, stockMaterial, stockMaterial, openTopMaterial, stockMaterial]
    );
    stock.position.set(25, 25, -6);
    stock.castShadow = true;
    stock.receiveShadow = true;
    scene.add(stock);
    stockOutline = addCadOutline(three, stock);
    const surfaceGeometry = new three.PlaneGeometry(50, 50, 120, 120);
    surfaceGeometry.setAttribute(
      'color',
      new three.BufferAttribute(new Float32Array(surfaceGeometry.attributes.position.count * 3), 3)
    );
    millingSurface = new three.Mesh(
      surfaceGeometry,
      new three.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        metalness: 0.82,
        roughness: 0.22,
        side: three.DoubleSide,
      })
    );
    millingSurface.position.set(25, 25, 0.04);
    millingSurface.receiveShadow = true;
    updateMillingSurface(three, millingSurface, [], []);
    scene.add(millingSurface);

    const spindleHousing = new three.Mesh(
      new three.CylinderGeometry(5.5, 5.5, 20, 32),
      new three.MeshStandardMaterial({ color: 0x335c81, metalness: 0.78, roughness: 0.28 })
    );
    spindleHousing.rotation.x = Math.PI / 2;
    spindleHousing.position.z = 17;
    spindleHousing.visible = false;
    tool.add(spindleHousing);
    const bt40Profile = [
      new three.Vector2(0, 8),
      new three.Vector2(2.4, 8),
      new three.Vector2(2.7, 9),
      new three.Vector2(3.5, 12),
      new three.Vector2(4.2, 17),
      new three.Vector2(4.2, 20),
      new three.Vector2(3.7, 21),
      new three.Vector2(3.7, 25),
      new three.Vector2(0, 25),
    ];
    const bt40Taper = new three.Mesh(
      new three.LatheGeometry(bt40Profile, 64),
      new three.MeshStandardMaterial({ color: 0x335c81, metalness: 0.86, roughness: 0.24 })
    );
    bt40Taper.rotation.x = Math.PI / 2;
    bt40Taper.castShadow = true;
    addCadOutline(three, bt40Taper);
    tool.add(bt40Taper);
    const holderFlange = new three.Mesh(
      new three.CylinderGeometry(4.4, 4.4, 2, 32),
      new three.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.24 })
    );
    holderFlange.rotation.x = Math.PI / 2;
    holderFlange.position.z = 21;
    addCadOutline(three, holderFlange);
    tool.add(holderFlange);
    const cutter = new three.Mesh(
      new three.CylinderGeometry(1.7, 1.2, 16, 20),
      new three.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.78,
        roughness: 0.24,
      })
    );
    cutter.rotation.x = Math.PI / 2;
    cutter.position.z = 7;
    cutter.castShadow = true;
    addCadOutline(three, cutter);
    spindle.add(cutter);
    const cutterTip = new three.Mesh(
      new three.ConeGeometry(1.2, 3, 20),
      new three.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.22 })
    );
    cutterTip.rotation.x = -Math.PI / 2;
    cutterTip.position.z = 1.5;
    cutterTip.castShadow = true;
    addCadOutline(three, cutterTip);
    spindle.add(cutterTip);
    const fluteMaterial = new three.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.9,
      roughness: 0.2,
    });
    for (let flute = 0; flute < 4; flute += 1) {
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
    stockShell = null;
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
    toolStandbyPosition,
    stockShell,
    stockOutline,
    turningProfile,
    millingSurface,
    coolantSpray,
    coolantJet,
    sparks,
    chips,
    chipSpawnTimer: 0,
    chipCursor: 0,
    lastFrameTime: performance.now() / 1000,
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
    playbackDirection: 1,
    spindleSpeed: null,
    coolant: false,
  });
  return resources;
}

function updateScene(
  resources: SceneResources,
  props: SceneUpdateProps
) {
  const { three } = resources;
  const { machine } = props;
  const completedCountForScene =
    props.playbackDirection === -1 && props.activeIndex !== null
      ? Math.min(props.completedCount, props.activeIndex)
      : props.completedCount;
  const visibleSegments = getVisibleSegments(
    props.blocks,
    completedCountForScene,
    props.activeIndex,
    props.progress,
    machine
  );
  const progressBucket = Math.floor(props.progress * 30);
  const visualKey = [
    props.completedCount,
    props.activeIndex ?? '-',
    progressBucket,
    props.playbackDirection,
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
      resources.turningProfile = {
        minZ: profile.minZ,
        maxZ: profile.maxZ,
        stockRadius: profile.stockRadius,
        radii: profile.radii,
      };
      resources.stock.geometry.dispose();
      resources.stock.geometry = profile.geometry;
      resources.stockOutline.geometry.dispose();
      resources.stockOutline.geometry = new three.EdgesGeometry(profile.geometry, 18);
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
      const completedBlocks = props.blocks.slice(0, completedCountForScene);
      if (props.activeIndex !== null && props.progress >= 0.5) {
        completedBlocks.push(props.blocks[props.activeIndex]);
      }
      const holes = new Map<string, { position: Position; radius: number }>();
      completedBlocks.forEach((block) => {
        if (block.spindleDirection === 0 || !/\bG0?(?:81|82|83|84)\b/i.test(block.code)) return;
        const key = `${block.end.x.toFixed(2)}:${block.end.y.toFixed(2)}`;
        holes.set(key, {
          position: block.end,
          radius: Math.max(1.2, Math.min(3.5, block.toolDiameter / 2)),
        });
      });
      if (resources.millingSurface) {
        updateMillingSurface(
          three,
          resources.millingSurface,
          visibleSegments,
          [...holes.values()]
        );
      }
    }
    resources.lastVisualKey = visualKey;
  }

  const activeBlock = props.activeIndex === null ? null : props.blocks[props.activeIndex];
  const toolPosition =
    machine === 'lathe' && props.activeIndex === null && props.completedCount === 0
      ? resources.toolStandbyPosition
      : positionToWorld(props.currentPosition, machine, three);
  resources.tool.position.copy(toolPosition);
  resources.cuttingLight.position.copy(toolPosition);
  let inMaterial = false;
  if (machine === 'lathe' && resources.turningProfile) {
    const profile = resources.turningProfile;
    const z = props.currentPosition.z;
    if (z >= profile.minZ && z <= profile.maxZ && props.currentPosition.x > 0) {
      const sample = Math.max(
        0,
        Math.min(
          profile.radii.length - 1,
          Math.round(((z - profile.minZ) / (profile.maxZ - profile.minZ)) * (profile.radii.length - 1))
        )
      );
      inMaterial = props.currentPosition.x / 2 <= profile.radii[sample] + 0.75;
    }
  } else if (machine === 'mill') {
    inMaterial =
      props.currentPosition.z < 0 &&
      props.currentPosition.x >= 0 &&
      props.currentPosition.x <= 50 &&
      props.currentPosition.y >= 0 &&
      props.currentPosition.y <= 50 &&
      props.currentPosition.z >= -12;
  }
  const cutting = Boolean(
    activeBlock &&
    (activeBlock.kind === 'linear' ||
      activeBlock.kind === 'arc-cw' ||
      activeBlock.kind === 'arc-ccw' ||
      activeBlock.kind === 'cycle') &&
    activeBlock.spindleDirection !== 0 &&
    props.progress > 0 &&
    inMaterial
  );
  const elapsed = performance.now() / 1000;
  const delta = Math.min(0.05, Math.max(0, elapsed - resources.lastFrameTime));
  resources.lastFrameTime = elapsed;
  resources.cuttingLight.intensity = cutting
    ? 2.2 + (Math.sin(elapsed * 17) + 1) * 0.45
    : 0;
  resources.coolantSpray.visible = props.coolant;
  resources.sparks.visible = cutting;
  resources.coolantJet.visible = props.coolant;
  const jetPositions = resources.coolantJet.geometry.getAttribute('position') as THREE.BufferAttribute;
  jetPositions.setXYZ(
    0,
    toolPosition.x + (machine === 'lathe' ? -5 : 6),
    toolPosition.y + (machine === 'lathe' ? 7 : 6),
    toolPosition.z + (machine === 'lathe' ? 2 : 12)
  );
  jetPositions.setXYZ(1, toolPosition.x, toolPosition.y, toolPosition.z);
  jetPositions.needsUpdate = true;
  resources.coolantJet.geometry.computeBoundingSphere();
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
  if (cutting) {
    resources.chipSpawnTimer += delta;
    if (resources.chipSpawnTimer >= 0.075) {
      resources.chipSpawnTimer %= 0.075;
      const chip = resources.chips[resources.chipCursor];
      resources.chipCursor = (resources.chipCursor + 1) % resources.chips.length;
      chip.mesh.position.copy(toolPosition);
      chip.mesh.visible = true;
      chip.age = 0;
      chip.lifetime = 0.7 + Math.random() * 0.55;
      chip.mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      const direction = props.spindleDirection || 1;
      const tangent =
        machine === 'lathe'
          ? new three.Vector3(-direction, 0, 0)
          : new three.Vector3(
              -Math.sin(resources.spindle.rotation.z) * direction,
              Math.cos(resources.spindle.rotation.z) * direction,
              0
            );
      const radial =
        machine === 'lathe'
          ? new three.Vector3(0, 1, 0)
          : new three.Vector3(toolPosition.x - 25, toolPosition.y - 25, 0).normalize();
      const surfaceSpeed = 2 + Math.min(7, ((props.spindleSpeed ?? 500) / 1000) * 5);
      chip.velocity
        .copy(tangent)
        .multiplyScalar(surfaceSpeed * (0.8 + Math.random() * 0.4))
        .addScaledVector(radial, 1.5 + Math.random() * 2);
      chip.velocity.add(
        machine === 'lathe'
          ? new three.Vector3(0, 1.5 + Math.random() * 2, 0)
          : new three.Vector3(0, 0, 1.5 + Math.random() * 2)
      );
    }
  } else {
    resources.chipSpawnTimer = 0;
  }

  const gravity =
    machine === 'lathe'
      ? new three.Vector3(0, -9.8, 0)
      : new three.Vector3(0, 0, -9.8);
  resources.chips.forEach((chip) => {
    if (!chip.mesh.visible) return;
    chip.age += delta;
    if (chip.age >= chip.lifetime) {
      chip.mesh.visible = false;
      return;
    }
    chip.velocity.addScaledVector(gravity, delta);
    chip.mesh.position.addScaledVector(chip.velocity, delta);
    chip.mesh.rotation.x += delta * 8;
    chip.mesh.rotation.y += delta * 11;
  });
  resources.spindle.rotation.z =
    (resources.spindle.rotation.z +
      props.spindleDirection * ((props.spindleSpeed ?? 500) * Math.PI * 2 / 60) * delta) %
    (Math.PI * 2);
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
  playbackDirection,
  spindleSpeed,
  feed,
  coolant,
  isPlaying,
  isComplete,
  speed,
  timelineProgress,
  onStop,
  onStepBack,
  onReverse,
  onPlay,
  onSingleBlock,
  onSeek,
  onSpeedChange,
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
    playbackDirection,
    spindleSpeed,
    feed,
    coolant,
    isPlaying,
    isComplete,
    speed,
    timelineProgress,
    onStop,
    onStepBack,
    onReverse,
    onPlay,
    onSingleBlock,
    onSeek,
    onSpeedChange,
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
      playbackDirection,
      spindleSpeed,
      feed,
      coolant,
      isPlaying,
      isComplete,
      speed,
      timelineProgress,
      onStop,
      onStepBack,
      onReverse,
      onPlay,
      onSingleBlock,
      onSeek,
      onSpeedChange,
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
    playbackDirection,
    spindleSpeed,
    feed,
    coolant,
    isPlaying,
    isComplete,
    speed,
    timelineProgress,
    onStop,
    onStepBack,
    onReverse,
    onPlay,
    onSingleBlock,
    onSeek,
    onSpeedChange,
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
    } else if (preset === 'top') {
      const distance = homePosition.distanceTo(homeTarget);
      if (machine === 'lathe') {
        camera.position.set(homeTarget.x, homeTarget.y + distance, homeTarget.z);
      } else {
        camera.position.set(homeTarget.x, homeTarget.y, homeTarget.z + distance);
      }
    } else {
      const distance = homePosition.distanceTo(homeTarget);
      if (machine === 'lathe') {
        camera.position.set(homeTarget.x + distance, homeTarget.y + distance * 0.15, homeTarget.z);
      } else {
        camera.position.set(homeTarget.x + distance, homeTarget.y, homeTarget.z + distance * 0.2);
      }
    }
    controls.update();
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2">
        <div className="flex flex-wrap gap-1.5" aria-label="Góc nhìn mô phỏng 3D">
          <button type="button" className={buttonClass} onClick={() => chooseCamera('isometric')}>Góc nhìn trục đo (Isometric 3D)</button>
          <button type="button" className={buttonClass} onClick={() => chooseCamera('front')}>Mặt chính diện</button>
          <button type="button" className={buttonClass} onClick={() => chooseCamera('top')}>Nhìn từ trên (Top)</button>
          <button type="button" className={buttonClass} onClick={() => chooseCamera('right')}>Nhìn bên phải (Right)</button>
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
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white to-[#eef2f6]" />
        <div ref={mountRef} className="absolute inset-0 h-full w-full" aria-label="Khung mô phỏng WebGL 3D" />
        <div className="absolute right-3 top-3 z-10 rounded-lg border border-slate-300/90 bg-white/90 p-2 shadow-sm">
          <p className="mb-1 text-center font-mono text-[8px] uppercase tracking-wider text-slate-500">ViewCube</p>
          <div className="grid grid-cols-2 gap-1">
            {([
              ['top', 'Top'],
              ['front', 'Front'],
              ['right', 'Right'],
              ['isometric', 'Iso'],
            ] as const).map(([preset, label]) => (
              <button
                key={preset}
                type="button"
                className="rounded border border-slate-300 bg-slate-50 px-2 py-1 text-[9px] font-semibold text-slate-700 hover:border-sky-500 hover:bg-sky-50"
                onClick={() => chooseCamera(preset)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <svg
          className="pointer-events-none absolute bottom-3 left-3 z-10 h-16 w-16"
          viewBox="0 0 64 64"
          role="img"
          aria-label="Trục tọa độ X đỏ, Y xanh lá, Z xanh dương"
        >
          <circle cx="18" cy="46" r="3" fill="#334155" />
          <path d="M18 46H48M18 46V14M18 46L38 58" stroke="#64748b" strokeWidth="1.5" />
          <path d="M43 42L49 46L43 50" fill="none" stroke="#dc2626" strokeWidth="2" />
          <path d="M14 20L18 14L22 20" fill="none" stroke="#16a34a" strokeWidth="2" />
          <path d="M32 56L38 59L37 52" fill="none" stroke="#2563eb" strokeWidth="2" />
          <text x="51" y="49" fill="#dc2626" fontSize="9" fontWeight="bold">X</text>
          <text x="15" y="11" fill="#16a34a" fontSize="9" fontWeight="bold">Y</text>
          <text x="39" y="63" fill="#2563eb" fontSize="9" fontWeight="bold">Z</text>
        </svg>
        {status === 'loading' && (
          <p className="absolute inset-0 z-20 grid place-items-center bg-white/80 text-sm text-slate-700">
            Đang khởi tạo mô phỏng WebGL…
          </p>
        )}
        {status === 'error' && (
          <p role="alert" className="absolute inset-x-4 bottom-4 z-20 rounded-lg border border-rose-300 bg-white/95 p-3 text-xs leading-relaxed text-rose-800">
            {errorMessage} Bạn vẫn có thể tiếp tục với chế độ 2D.
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2">
        <button type="button" className={playbackButtonClass} onClick={onStop}>Dừng</button>
        <button type="button" className={playbackButtonClass} onClick={onStepBack} disabled={timelineProgress <= 0}>Lùi 1 bước</button>
        <button type="button" className={playbackButtonClass} onClick={onReverse} disabled={timelineProgress <= 0}>
          {isPlaying && playbackDirection === -1 ? 'Dừng lùi' : 'Chạy lùi'}
        </button>
        <button
          type="button"
          className={`${playbackButtonClass} ${isPlaying ? 'border-blue-600 bg-blue-600 text-white hover:text-white' : ''}`}
          onClick={onPlay}
          disabled={!isPlaying && isComplete}
        >
          {isPlaying ? 'Tạm dừng' : 'Chạy tiến'}
        </button>
        <button type="button" className={playbackButtonClass} onClick={onSingleBlock} disabled={isPlaying || isComplete}>
          Tiến 1 bước
        </button>
        <label className="ml-auto flex items-center gap-2 font-mono text-[10px] text-slate-600">
          <span>{speed.toFixed(1)}x</span>
          <input
            type="range"
            min="0.5"
            max="2"
            step="0.1"
            value={speed}
            onChange={(event) => onSpeedChange(Number(event.currentTarget.value))}
            aria-label="Tốc độ mô phỏng"
            className="w-24 accent-sky-600"
          />
        </label>
      </div>
      <div className="border-t border-slate-200 bg-white px-3 py-2">
        <div className="relative h-4 overflow-hidden rounded-full bg-slate-200">
          <div
            className="absolute inset-0 opacity-80"
            style={{
              background:
                blocks.length === 0
                  ? '#cbd5e1'
                  : `linear-gradient(90deg, ${blocks
                      .map((block, index) => {
                        const color = block.kind === 'rapid' ? '#dc2626' : '#0284c7';
                        return `${color} ${(index / blocks.length) * 100}% ${((index + 1) / blocks.length) * 100}%`;
                      })
                      .join(', ')})`,
            }}
          />
          <div
            className="absolute inset-y-0 left-0 bg-white/50"
            style={{ width: `${timelineProgress * 100}%` }}
          />
          <input
            type="range"
            min="0"
            max="1"
            step="0.001"
            value={timelineProgress}
            onChange={(event) => onSeek(Number(event.currentTarget.value))}
            aria-label="Tiến độ mô phỏng G-code"
            className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-slate-900 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-slate-900"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[9px] text-slate-600">
        <span>Stock: Phôi chuẩn</span>
        <span>Step: {activeIndex === null ? completedCount : activeIndex + 1}/{blocks.length}</span>
        <span>X: {currentPosition.x.toFixed(2)} Y: {currentPosition.y.toFixed(2)} Z: {currentPosition.z.toFixed(2)}</span>
        <span>Feed: {feed ?? '---'}</span>
        <span>Spin: {spindleDirection ? `${spindleSpeed ?? '---'} rpm` : 'OFF'}</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2 text-[10px] text-slate-500">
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
