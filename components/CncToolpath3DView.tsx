'use client';

import { useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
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
}

interface SceneResources {
  three: ThreeNamespace;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  tool: THREE.Group;
  spindle: THREE.Group;
  stock: THREE.Mesh;
  initialStock: THREE.Mesh | null;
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
    ? new three.Vector3(position.x / 2, 0, position.z)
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
  const minZ = Math.min(-30, ...inStockZValues) - 3;
  const maxZ = 0;
  const stockRadius = Math.max(12, ...positions.map((position) => Math.abs(position.x) / 2)) + 3;
  const radiusByZ = new Map<number, number>();

  visibleSegments.forEach((segment) => {
    if (segment.kind === 'rapid') return;
    for (const point of [segment.start, segment.end]) {
      if (point.z > maxZ || point.z < minZ) continue;
      const z = Math.round(point.z * 10) / 10;
      const radius = Math.max(0.5, Math.abs(point.x) / 2 + 0.25);
      radiusByZ.set(z, Math.min(radiusByZ.get(z) ?? stockRadius, radius));
    }
  });

  const stations = [...radiusByZ.entries()].sort(([first], [second]) => first - second);
  const profile: THREE.Vector2[] = [
    new three.Vector2(0, minZ),
    new three.Vector2(stockRadius, minZ),
  ];
  let previousRadius = stockRadius;
  for (const [z, radius] of stations) {
    profile.push(new three.Vector2(previousRadius, z));
    profile.push(new three.Vector2(radius, z));
    previousRadius = radius;
  }
  profile.push(new three.Vector2(previousRadius, maxZ));
  profile.push(new three.Vector2(0, maxZ));

  const geometry = new three.LatheGeometry(profile, 64);
  geometry.rotateX(Math.PI / 2);
  return { geometry, minZ, maxZ, stockRadius };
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
        if (Array.isArray(material)) material.forEach((item) => item.dispose());
        else material.dispose();
      }
    });
  }
}

function disposeScene(resources: SceneResources) {
  resources.controls.dispose();
  resources.renderer.dispose();
  resources.scene.traverse((object) => {
    if (object instanceof resources.three.Mesh || object instanceof resources.three.Line) {
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => material.dispose());
    }
  });
  resources.renderer.domElement.remove();
}

function buildScene(
  three: ThreeNamespace,
  OrbitControlsClass: typeof OrbitControls,
  mount: HTMLDivElement,
  machine: MachineMode,
  initialPosition: Position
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
  mount.appendChild(renderer.domElement);

  const controls = new OrbitControlsClass(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0, 0, 0);

  scene.add(new three.HemisphereLight(0xc9e7ff, 0x172033, 2.1));
  const keyLight = new three.DirectionalLight(0xffffff, 3.2);
  keyLight.position.set(65, 75, 110);
  keyLight.castShadow = true;
  scene.add(keyLight);
  const fillLight = new three.DirectionalLight(0x55aaff, 1.2);
  fillLight.position.set(-80, -45, 30);
  scene.add(fillLight);
  scene.add(new three.AxesHelper(28));

  const grid = new three.GridHelper(100, 40, 0x31516d, 0x1e344a);
  grid.rotation.x = Math.PI / 2;
  grid.position.z = machine === 'lathe' ? -20 : -14;
  scene.add(grid);

  const spindle = new three.Group();
  scene.add(spindle);
  const tool = new three.Group();
  scene.add(tool);
  const rapidPath = new three.Group();
  const cuttingPath = new three.Group();
  scene.add(rapidPath, cuttingPath);

  const metal = new three.MeshStandardMaterial({
    color: 0x8ba7bd,
    metalness: 0.82,
    roughness: 0.24,
  });
  let stock: THREE.Mesh;
  let initialStock: THREE.Mesh | null = null;

  if (machine === 'lathe') {
    const initial = createTurningGeometry(three, [], []);
    const chuckRadius = initial.stockRadius * 0.72;
    const chuckLength = 12;
    const chuckCenter = initial.maxZ + chuckLength / 2 - 3;
    const chuck = new three.Mesh(
      new three.CylinderGeometry(chuckRadius, chuckRadius, chuckLength, 48),
      new three.MeshStandardMaterial({ color: 0x3c4a59, metalness: 0.72, roughness: 0.32 })
    );
    chuck.rotation.x = Math.PI / 2;
    chuck.position.z = chuckCenter;
    chuck.castShadow = true;
    spindle.add(chuck);

    for (let index = 0; index < 3; index += 1) {
      const angle = (index / 3) * Math.PI * 2;
      const jaw = new three.Mesh(
        new three.BoxGeometry(5, 4, 9),
        new three.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.76, roughness: 0.28 })
      );
      jaw.position.set(
        Math.cos(angle) * chuckRadius * 0.48,
        Math.sin(angle) * chuckRadius * 0.48,
        chuckCenter - 1
      );
      jaw.rotation.z = angle;
      jaw.castShadow = true;
      spindle.add(jaw);
    }

    const initialGeometry = createTurningGeometry(three, [], []);
    const initialCylinder = new three.Mesh(
      new three.CylinderGeometry(
        initialGeometry.stockRadius,
        initialGeometry.stockRadius,
        initialGeometry.maxZ - initialGeometry.minZ,
        64
      ),
      new three.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        metalness: 0.5,
      })
    );
    initialCylinder.rotation.x = Math.PI / 2;
    initialCylinder.position.z = (initialGeometry.minZ + initialGeometry.maxZ) / 2;
    spindle.add(initialCylinder);
    initialStock = initialCylinder;

    const turning = createTurningGeometry(three, [], []);
    stock = new three.Mesh(turning.geometry, metal);
    stock.castShadow = true;
    stock.receiveShadow = true;
    spindle.add(stock);

    const holder = new three.Mesh(
      new three.BoxGeometry(10, 7, 6),
      new three.MeshStandardMaterial({ color: 0x374151, metalness: 0.5, roughness: 0.42 })
    );
    holder.position.set(5, 0, 0);
    tool.add(holder);
    const insert = new three.Mesh(
      new three.TetrahedronGeometry(2.2),
      new three.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0x75510d,
        metalness: 0.62,
        roughness: 0.25,
      })
    );
    tool.add(insert);

    const axisGeometry = new three.BufferGeometry().setFromPoints([
      new three.Vector3(0, 0, turning.minZ - 10),
      new three.Vector3(0, 0, turning.maxZ + 10),
    ]);
    scene.add(new three.Line(
      axisGeometry,
      new three.LineDashedMaterial({ color: 0x9ca3af, dashSize: 2, gapSize: 1.5 })
    ));
  } else {
    const bed = new three.Mesh(
      new three.BoxGeometry(90, 90, 10),
      new three.MeshStandardMaterial({ color: 0x334155, metalness: 0.62, roughness: 0.4 })
    );
    bed.position.z = -20;
    bed.receiveShadow = true;
    scene.add(bed);
    const table = new three.Mesh(
      new three.BoxGeometry(78, 78, 5),
      new three.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.32 })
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

    const stockMaterial = new three.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
      roughness: 0.27,
      metalness: 0.2,
      depthWrite: false,
    });
    stock = new three.Mesh(new three.BoxGeometry(50, 50, 12), stockMaterial);
    stock.position.set(25, 25, -6);
    stock.castShadow = true;
    stock.receiveShadow = true;
    scene.add(stock);
    const edges = new three.LineSegments(
      new three.EdgesGeometry(stock.geometry),
      new three.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.8 })
    );
    edges.position.copy(stock.position);
    scene.add(edges);

    const spindleHousing = new three.Mesh(
      new three.CylinderGeometry(5.5, 5.5, 20, 32),
      new three.MeshStandardMaterial({ color: 0x596a7a, metalness: 0.7, roughness: 0.3 })
    );
    spindleHousing.rotation.x = Math.PI / 2;
    spindleHousing.position.z = 17;
    tool.add(spindleHousing);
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
    spindle.add(cutter);
    const cutterTip = new three.Mesh(
      new three.ConeGeometry(1.2, 3, 20),
      new three.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.22 })
    );
    cutterTip.rotation.x = -Math.PI / 2;
    cutterTip.position.z = 1.5;
    spindle.add(cutterTip);
    tool.add(spindle);
  }

  const axesOrigin = new three.Mesh(
    new three.SphereGeometry(0.8, 16, 12),
    new three.MeshBasicMaterial({ color: 0xf8fafc })
  );
  scene.add(axesOrigin);

  const homePosition = new three.Vector3(82, 82, 72);
  const homeTarget = new three.Vector3(
    machine === 'mill' ? 25 : 0,
    machine === 'mill' ? 25 : 0,
    machine === 'mill' ? -2 : -10
  );
  camera.position.copy(homePosition);
  controls.target.copy(homeTarget);
  controls.update();

  const resources: SceneResources = {
    three,
    scene,
    camera,
    renderer,
    controls,
    tool,
    spindle,
    stock,
    initialStock,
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
  const progressBucket = Math.floor(props.progress * 12);
  const visualKey = [
    props.completedCount,
    props.activeIndex ?? '-',
    progressBucket,
    props.blocks.length,
    props.spindleDirection,
  ].join(':');

  if (resources.lastVisualKey !== visualKey) {
    clearGroup(resources.rapidPath);
    clearGroup(resources.cuttingPath);
    visibleSegments.forEach((segment) => {
      addLine(
        three,
        segment.kind === 'rapid' ? resources.rapidPath : resources.cuttingPath,
        segment,
        machine
      );
    });
    if (machine === 'lathe') {
      const profile = createTurningGeometry(three, props.blocks, visibleSegments);
      resources.stock.geometry.dispose();
      resources.stock.geometry = profile.geometry;
      if (resources.initialStock) {
        resources.initialStock.geometry.dispose();
        resources.initialStock.geometry = new three.CylinderGeometry(
          profile.stockRadius,
          profile.stockRadius,
          profile.maxZ - profile.minZ,
          64
        );
        resources.initialStock.rotation.x = Math.PI / 2;
        resources.initialStock.position.z = (profile.minZ + profile.maxZ) / 2;
      }
    }
    resources.lastVisualKey = visualKey;
  }

  resources.tool.position.copy(positionToWorld(props.currentPosition, machine, three));
  resources.spindle.rotation.z +=
    props.spindleDirection * Math.min(0.12, Math.max(0.008, (props.spindleSpeed ?? 500) / 60000));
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
}: CncToolpath3DViewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const resourcesRef = useRef<SceneResources | null>(null);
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
  });
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');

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
    ])
      .then(([three, controlsModule]) => {
        if (cancelled) return;
        try {
          resources = buildScene(
            three,
            controlsModule.OrbitControls,
            mount,
            machine,
            latestPropsRef.current.currentPosition
          );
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
      camera.position.set(homeTarget.x, homeTarget.y - 115, homeTarget.z + 32);
    } else {
      camera.position.set(homeTarget.x, homeTarget.y, homeTarget.z + 135);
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
            : 'Bàn T-slot · phôi bán trong suốt · dao phay/khoan'}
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
