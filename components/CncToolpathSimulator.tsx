'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  cncToolpathSamples,
  type CncToolpathSample,
} from '@/data/cnc-operation-lab';

type MachineMode = CncToolpathSample['machine'];
type MoveKind = 'rapid' | 'linear' | 'arc-cw' | 'arc-ccw' | 'cycle' | 'modal';

interface Position {
  x: number;
  y: number;
  z: number;
}

interface PlotPoint {
  u: number;
  v: number;
}

interface MotionSegment {
  start: Position;
  end: Position;
  kind: 'rapid' | 'linear';
}

interface MotionBlock {
  lineIndex: number;
  code: string;
  start: Position;
  end: Position;
  kind: MoveKind;
  radius: number | null;
  feed: number | null;
  spindle: number | null;
  distance: number;
  segments: MotionSegment[] | null;
}

interface ArcGeometry {
  center: PlotPoint;
  radius: number;
  startAngle: number;
  sweep: number;
}

const origin: Position = { x: 0, y: 0, z: 0 };
const viewWidth = 640;
const viewHeight = 390;

const cardClass =
  'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0A192F] sm:p-6';

const secondaryButtonClass =
  'inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-sky-500 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-sky-300';

const primaryButtonClass =
  'inline-flex min-h-10 items-center justify-center rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50';

function projectPosition(position: Position, machine: MachineMode): PlotPoint {
  if (machine === 'lathe') {
    return { u: position.z, v: position.x / 2 };
  }

  return {
    u: position.x - position.y * 0.45,
    v: position.z + position.y * 0.35,
  };
}

function readWord(line: string, letter: string): number | null {
  const match = line.match(new RegExp(`${letter}(-?(?:\\d+(?:\\.\\d*)?|\\.\\d+))`, 'i'));
  if (!match) return null;

  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

function distanceBetween(first: Position, second: Position) {
  return Math.hypot(
    second.x - first.x,
    second.y - first.y,
    second.z - first.z
  );
}

function parseProgram(lines: string[]): MotionBlock[] {
  let position = { ...origin };
  let absolute = true;
  let modalMotion: MoveKind = 'rapid';
  let returnToInitial = true;
  let feed: number | null = null;
  let spindle: number | null = null;
  const blocks: MotionBlock[] = [];

  lines.forEach((sourceLine, lineIndex) => {
    const code = sourceLine.replace(/\([^)]*\)/g, '').replace(/;.*$/, '').trim();
    if (!code) return;

    const gCodes = [...code.matchAll(/\bG(\d+(?:\.\d+)?)/gi)].map((match) => Number(match[1]));
    if (gCodes.includes(90)) absolute = true;
    if (gCodes.includes(91)) absolute = false;
    if (gCodes.includes(0)) modalMotion = 'rapid';
    if (gCodes.includes(1)) modalMotion = 'linear';
    if (gCodes.includes(2)) modalMotion = 'arc-cw';
    if (gCodes.includes(3)) modalMotion = 'arc-ccw';
    if (gCodes.includes(98)) returnToInitial = true;
    if (gCodes.includes(99)) returnToInitial = false;

    const nextFeed = readWord(code, 'F');
    const nextSpindle = readWord(code, 'S');
    if (nextFeed !== null) feed = nextFeed;
    if (nextSpindle !== null) spindle = nextSpindle;

    const axes = {
      x: readWord(code, 'X'),
      y: readWord(code, 'Y'),
      z: readWord(code, 'Z'),
    };
    const hasAxis = axes.x !== null || axes.y !== null || axes.z !== null;
    const start = { ...position };
    let end = { ...position };

    if (hasAxis) {
      for (const axis of ['x', 'y', 'z'] as const) {
        const value = axes[axis];
        if (value === null) continue;
        end[axis] = absolute ? value : end[axis] + value;
      }
    }

    const isCycle = gCodes.some((gCode) =>
      [72, 73, 77, 78, 81, 82, 83, 84, 74].includes(gCode)
    );
    const kind = isCycle ? 'cycle' : hasAxis ? modalMotion : 'modal';
    let segments: MotionSegment[] | null = null;

    if (gCodes.includes(83) && axes.z !== null) {
      segments = [];
      let cursor = { ...start };
      const addSegment = (next: Position, segmentKind: MotionSegment['kind']) => {
        if (distanceBetween(cursor, next) > 0.001) {
          segments?.push({ start: { ...cursor }, end: { ...next }, kind: segmentKind });
        }
        cursor = next;
      };
      const target = { ...end };
      const rPlane = readWord(code, 'R') ?? 0;
      const peckWord = readWord(code, 'Q');
      const depth = Math.max(0, rPlane - target.z);
      const peck = Math.max(
        0.5,
        Math.min(depth || 0.5, peckWord === null ? depth || 0.5 : peckWord > 100 ? peckWord / 1000 : peckWord)
      );
      const atHole = { ...cursor, x: target.x, y: target.y };
      addSegment(atHole, 'rapid');
      addSegment({ ...atHole, z: rPlane }, 'rapid');

      let reachedDepth = rPlane;
      while (reachedDepth > target.z) {
        reachedDepth = Math.max(target.z, reachedDepth - peck);
        addSegment({ ...cursor, z: reachedDepth }, 'linear');
        if (reachedDepth > target.z) {
          addSegment({ ...cursor, z: rPlane }, 'rapid');
        }
      }

      end = { ...cursor, z: returnToInitial ? start.z : rPlane };
      addSegment(end, 'rapid');
    }

    const distance = segments
      ? segments.reduce((total, segment) => total + distanceBetween(segment.start, segment.end), 0)
      : distanceBetween(start, end);

    blocks.push({
      lineIndex,
      code,
      start,
      end,
      kind,
      radius: readWord(code, 'R'),
      feed,
      spindle,
      distance,
      segments,
    });
    position = end;
  });

  return blocks;
}

function createArc(block: MotionBlock, machine: MachineMode): ArcGeometry | null {
  if (block.kind !== 'arc-cw' && block.kind !== 'arc-ccw') return null;

  const start = projectPosition(block.start, machine);
  const end = projectPosition(block.end, machine);
  const dx = end.u - start.u;
  const dy = end.v - start.v;
  const chord = Math.hypot(dx, dy);
  if (chord < 0.001) return null;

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

    return { center, radius, startAngle, sweep };
  });

  return candidates.reduce((best, candidate) =>
    Math.abs(candidate.sweep) < Math.abs(best.sweep) ? candidate : best
  );
}

function positionAt(block: MotionBlock, progress: number, machine: MachineMode): Position {
  if (block.segments?.length) {
    let remaining = block.distance * progress;
    for (const segment of block.segments) {
      const segmentDistance = distanceBetween(segment.start, segment.end);
      if (remaining <= segmentDistance) {
        const segmentProgress = segmentDistance > 0 ? remaining / segmentDistance : 1;
        return {
          x: segment.start.x + (segment.end.x - segment.start.x) * segmentProgress,
          y: segment.start.y + (segment.end.y - segment.start.y) * segmentProgress,
          z: segment.start.z + (segment.end.z - segment.start.z) * segmentProgress,
        };
      }
      remaining -= segmentDistance;
    }
    return block.end;
  }

  const arc = createArc(block, machine);
  if (!arc) {
    return {
      x: block.start.x + (block.end.x - block.start.x) * progress,
      y: block.start.y + (block.end.y - block.start.y) * progress,
      z: block.start.z + (block.end.z - block.start.z) * progress,
    };
  }

  const angle = arc.startAngle + arc.sweep * progress;
  const point = {
    u: arc.center.u + arc.radius * Math.cos(angle),
    v: arc.center.v + arc.radius * Math.sin(angle),
  };

  if (machine === 'lathe') {
    return {
      x: point.v * 2,
      y: block.start.y + (block.end.y - block.start.y) * progress,
      z: point.u,
    };
  }

  const y = block.start.y + (block.end.y - block.start.y) * progress;
  return {
    x: point.u + y * 0.45,
    y,
    z: point.v - y * 0.35,
  };
}

function getStockCorners(blocks: MotionBlock[], machine: MachineMode): Position[] {
  const cuttingBlocks = blocks.filter(
    (block) => block.kind !== 'rapid' && block.kind !== 'modal'
  );
  const positions = cuttingBlocks.flatMap((block) => [block.start, block.end]);

  if (machine === 'lathe') {
    const zValues = positions.map((position) => position.z);
    const maxX = Math.max(20, ...positions.map((position) => position.x));
    const minZ = zValues.length ? Math.min(...zValues) : -30;
    const maxZ = zValues.length ? Math.max(...zValues) : 0;
    const length = Math.max(20, maxZ - minZ);

    return [
      { x: 0, y: 0, z: minZ - length * 0.05 },
      { x: maxX, y: 0, z: minZ - length * 0.05 },
      { x: maxX, y: 0, z: maxZ + length * 0.05 },
      { x: 0, y: 0, z: maxZ + length * 0.05 },
    ];
  }

  const xValues = positions.map((position) => position.x);
  const yValues = positions.map((position) => position.y);
  let minX = xValues.length ? Math.min(...xValues) : -20;
  let maxX = xValues.length ? Math.max(...xValues) : 20;
  let minY = yValues.length ? Math.min(...yValues) : -20;
  let maxY = yValues.length ? Math.max(...yValues) : 20;

  if (maxX - minX < 10) {
    minX -= 10;
    maxX += 10;
  }
  if (maxY - minY < 10) {
    minY -= 10;
    maxY += 10;
  }

  const marginX = (maxX - minX) * 0.08;
  const marginY = (maxY - minY) * 0.08;
  minX -= marginX;
  maxX += marginX;
  minY -= marginY;
  maxY += marginY;

  return [
    { x: minX, y: minY, z: 0 },
    { x: maxX, y: minY, z: 0 },
    { x: maxX, y: maxY, z: 0 },
    { x: minX, y: maxY, z: 0 },
  ];
}

function formatCoordinate(value: number) {
  return Number.isFinite(value) ? value.toFixed(2) : '0.00';
}

function SvgToolpath({
  blocks,
  machine,
  completedCount,
  activeIndex,
  currentPosition,
}: {
  blocks: MotionBlock[];
  machine: MachineMode;
  completedCount: number;
  activeIndex: number | null;
  currentPosition: Position;
}) {
  const stockCorners = getStockCorners(blocks, machine);
  const plotValues = [
    ...blocks.flatMap((block) => [
      projectPosition(block.start, machine),
      projectPosition(block.end, machine),
    ]),
    ...stockCorners.map((position) => projectPosition(position, machine)),
    projectPosition(origin, machine),
  ];
  const minU = Math.min(...plotValues.map((point) => point.u));
  const maxU = Math.max(...plotValues.map((point) => point.u));
  const minV = Math.min(...plotValues.map((point) => point.v));
  const maxV = Math.max(...plotValues.map((point) => point.v));
  const pad = 46;
  const spanU = Math.max(1, maxU - minU);
  const spanV = Math.max(1, maxV - minV);
  const scale = Math.min((viewWidth - pad * 2) / spanU, (viewHeight - pad * 2) / spanV);
  const offsetX = (viewWidth - spanU * scale) / 2;
  const offsetY = (viewHeight - spanV * scale) / 2;
  const toSvg = (position: Position) => {
    const point = projectPosition(position, machine);
    return {
      x: offsetX + (point.u - minU) * scale,
      y: viewHeight - offsetY - (point.v - minV) * scale,
    };
  };
  const stockPoints = stockCorners.map(toSvg);
  const originPoint = toSvg(origin);
  const toolPoint = toSvg(currentPosition);
  const activeBlock = activeIndex === null ? null : blocks[activeIndex];

  const blockPath = (block: MotionBlock) => {
    const start = toSvg(block.start);
    const end = toSvg(block.end);
    if (block.kind === 'arc-cw' || block.kind === 'arc-ccw') {
      const arc = createArc(block, machine);
      if (arc) {
        const radius = arc.radius * scale;
        const sweep = arc.sweep < 0 ? 1 : 0;
        const large = Math.abs(arc.sweep) > Math.PI ? 1 : 0;
        return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${large} ${sweep} ${end.x} ${end.y}`;
      }
    }
    return `M ${start.x} ${start.y} L ${end.x} ${end.y}`;
  };

  return (
    <svg
      viewBox={`0 0 ${viewWidth} ${viewHeight}`}
      role="img"
      aria-label={`Mô phỏng đường chạy dao CNC ${machine === 'lathe' ? 'tiện X-Z' : 'phay X-Y-Z'}`}
      className="block h-auto min-h-64 w-full rounded-xl border border-slate-700 bg-[#06101e]"
    >
      <defs>
        <pattern id="sim-grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#1e3a56" strokeWidth="0.7" />
        </pattern>
        <marker id="sim-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L0,6 L7,3 z" fill="#7dd3fc" />
        </marker>
      </defs>
      <rect width={viewWidth} height={viewHeight} fill="url(#sim-grid)" />
      <polygon
        points={stockPoints.map((point) => `${point.x},${point.y}`).join(' ')}
        fill={machine === 'lathe' ? '#164e63' : '#1e3a5f'}
        fillOpacity="0.45"
        stroke="#67e8f9"
        strokeOpacity="0.8"
        strokeWidth="1.5"
      />
      <text x="18" y="26" fill="#a5f3fc" fontSize="12" fontFamily="monospace">
        PHÔI BAN ĐẦU · W
      </text>

      <line
        x1={originPoint.x}
        y1={originPoint.y}
        x2={Math.min(viewWidth - 16, originPoint.x + 82)}
        y2={originPoint.y}
        stroke="#7dd3fc"
        strokeWidth="1.5"
        markerEnd="url(#sim-arrow)"
      />
      <line
        x1={originPoint.x}
        y1={originPoint.y}
        x2={originPoint.x}
        y2={Math.max(34, originPoint.y - 72)}
        stroke="#7dd3fc"
        strokeWidth="1.5"
        markerEnd="url(#sim-arrow)"
      />
      <text x={originPoint.x + 6} y={originPoint.y + 16} fill="#bae6fd" fontSize="11">W</text>
      <text x={Math.min(viewWidth - 24, originPoint.x + 86)} y={originPoint.y + 4} fill="#bae6fd" fontSize="11">
        {machine === 'lathe' ? 'Z' : 'X'}
      </text>
      <text x={originPoint.x + 4} y={Math.max(30, originPoint.y - 78)} fill="#bae6fd" fontSize="11">
        {machine === 'lathe' ? 'X' : 'Z'}
      </text>
      {machine === 'mill' && (
        <text x="18" y="44" fill="#bae6fd" fontSize="10">Y được chiếu xiên · Z theo chiều sâu</text>
      )}

      {blocks.map((block, index) => {
        if (block.kind === 'modal' || block.distance < 0.001) return null;
        const color =
          block.kind === 'rapid'
            ? '#f87171'
            : block.kind === 'arc-cw'
              ? '#4ade80'
              : block.kind === 'arc-ccw'
                ? '#a3e635'
                : '#38bdf8';
        const opacity =
          index === activeIndex || index < completedCount ? 0.95 : 0.32;

        if (block.segments?.length) {
          return (
            <g key={`${block.lineIndex}-${block.code}`} opacity={opacity}>
              {block.segments.map((segment, segmentIndex) => {
                const start = toSvg(segment.start);
                const end = toSvg(segment.end);
                const isRapid = segment.kind === 'rapid';
                return (
                  <path
                    key={`${block.lineIndex}-${segmentIndex}`}
                    d={`M ${start.x} ${start.y} L ${end.x} ${end.y}`}
                    fill="none"
                    stroke={isRapid ? '#f87171' : '#38bdf8'}
                    strokeWidth={index === activeIndex ? 3.5 : 2}
                    strokeDasharray={isRapid ? '7 6' : undefined}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          );
        }

        return (
          <path
            key={`${block.lineIndex}-${block.code}`}
            d={blockPath(block)}
            fill="none"
            stroke={color}
            strokeWidth={index === activeIndex ? 3.5 : 2}
            strokeDasharray={block.kind === 'rapid' ? '7 6' : undefined}
            strokeLinecap="round"
            opacity={opacity}
          />
        );
      })}

      <circle cx={toolPoint.x} cy={toolPoint.y} r="12" fill="#f59e0b" fillOpacity="0.24" />
      <path
        d={`M ${toolPoint.x - 8} ${toolPoint.y - 9} L ${toolPoint.x + 10} ${toolPoint.y} L ${toolPoint.x - 8} ${toolPoint.y + 9} Z`}
        fill="#fbbf24"
        stroke="#fff7ed"
        strokeWidth="1.5"
      />
      {activeBlock && (
        <text x="18" y={viewHeight - 18} fill="#e2e8f0" fontSize="11" fontFamily="monospace">
          N{activeBlock.lineIndex + 1} · {activeBlock.code}
        </text>
      )}
    </svg>
  );
}

export default function CncToolpathSimulator() {
  const initialSample = cncToolpathSamples[0];
  const [sampleId, setSampleId] = useState(initialSample.id);
  const [machine, setMachine] = useState<MachineMode>(initialSample.machine);
  const [codeLines, setCodeLines] = useState<string[]>(initialSample.lines);
  const [speed, setSpeed] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackMode, setPlaybackMode] = useState<'auto' | 'single'>('auto');
  const [completedCount, setCompletedCount] = useState(0);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [blockProgress, setBlockProgress] = useState(0);
  const blockProgressRef = useRef(0);
  const blocks = useMemo(() => parseProgram(codeLines), [codeLines]);
  const activeBlock = activeIndex === null ? null : blocks[activeIndex] ?? null;
  const currentPosition = activeBlock
    ? positionAt(activeBlock, blockProgress, machine)
    : completedCount > 0
      ? blocks[Math.min(completedCount - 1, blocks.length - 1)]?.end ?? origin
      : origin;
  const remainingDistance = activeBlock
    ? activeBlock.distance * (1 - blockProgress)
    : 0;
  const statusBlock =
    activeBlock ??
    (completedCount > 0
      ? blocks[Math.min(completedCount - 1, blocks.length - 1)]
      : blocks.find((block) => block.spindle !== null || block.feed !== null) ?? null);
  const isComplete = completedCount >= blocks.length && blocks.length > 0;

  const stopSimulation = () => {
    setIsPlaying(false);
    setCompletedCount(0);
    setActiveIndex(null);
    setBlockProgress(0);
    blockProgressRef.current = 0;
  };

  useEffect(() => {
    if (!isPlaying) return;

    const block = blocks[completedCount];
    if (!block) return;

    const initialProgress = blockProgressRef.current;
    const fullDuration = Math.max(300, Math.min(1800, block.distance * 12)) / speed;
    const remainingDuration = Math.max(1, fullDuration * (1 - initialProgress));
    const startedAt = performance.now();
    let frameId = 0;

    const animate = (now: number) => {
      const fraction = Math.min(1, (now - startedAt) / remainingDuration);
      const nextProgress = initialProgress + (1 - initialProgress) * fraction;
      blockProgressRef.current = nextProgress;
      setBlockProgress(nextProgress);

      if (fraction < 1) {
        frameId = requestAnimationFrame(animate);
        return;
      }

      blockProgressRef.current = 0;
      setBlockProgress(0);
      setActiveIndex(null);
      setCompletedCount((count) => count + 1);
      if (playbackMode === 'single' || completedCount + 1 >= blocks.length) setIsPlaying(false);
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, blocks, completedCount, playbackMode, speed]);

  const loadSample = (nextSampleId: string) => {
    const sample = cncToolpathSamples.find((item) => item.id === nextSampleId);
    if (!sample) return;
    stopSimulation();
    setSampleId(sample.id);
    setMachine(sample.machine);
    setCodeLines([...sample.lines]);
  };

  const updateLine = (lineIndex: number, value: string) => {
    stopSimulation();
    setCodeLines((lines) => lines.map((line, index) => (index === lineIndex ? value : line)));
    setSampleId('');
  };

  const reset = () => {
    stopSimulation();
  };

  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (isComplete) return;
    setPlaybackMode('auto');
    if (activeIndex === null) setActiveIndex(completedCount);
    setIsPlaying(true);
  };

  const runSingleBlock = () => {
    if (isPlaying || isComplete) return;
    setPlaybackMode('single');
    if (activeIndex === null) setActiveIndex(completedCount);
    setIsPlaying(true);
  };

  return (
    <section className="mt-14 border-t border-slate-200 pt-10 dark:border-slate-800 sm:mt-16 sm:pt-12">
      <div className="mb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
          INTERACTIVE CNC SIMULATOR
        </p>
        <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          Trình Mô Phỏng Đường Chạy Dao G-Code
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Chọn chương trình mẫu hoặc sửa từng block; mô phỏng SVG theo các lệnh chuyển động được hỗ trợ.
          Đây là mô phỏng học tập, không kết nối hoặc điều khiển máy CNC.
        </p>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <article className={cardClass}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-300">
                G-CODE EDITOR
              </p>
              <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                Chương trình NC
              </h3>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-[11px] text-slate-700 dark:bg-slate-900 dark:text-slate-300">
              {blocks.length} block
            </span>
          </div>

          <label className="mt-4 block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Bài mẫu
            <select
              value={sampleId}
              onChange={(event) => loadSample(event.target.value)}
              className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="">Chương trình tùy chỉnh</option>
              {cncToolpathSamples.map((sample) => (
                <option key={sample.id} value={sample.id}>{sample.title}</option>
              ))}
            </select>
          </label>

          <label className="mt-3 block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Dạng máy / mặt phẳng vẽ
            <select
              value={machine}
              onChange={(event) => {
                stopSimulation();
                setMachine(event.target.value === 'mill' ? 'mill' : 'lathe');
                setSampleId('');
              }}
              className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="lathe">Tiện · mặt phẳng X/Z</option>
              <option value="mill">Phay · chiếu trục X/Y/Z</option>
            </select>
          </label>

          <div className="mt-4 overflow-hidden rounded-xl border border-slate-700 bg-[#06101e]">
            <div className="flex items-center justify-between border-b border-slate-700 px-3 py-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                FANUC PROGRAM · EDITABLE BLOCKS
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    stopSimulation();
                    setCodeLines((lines) => [...lines, '']);
                    setSampleId('');
                  }}
                  className="rounded px-2 py-1 text-[11px] text-sky-300 hover:bg-slate-800"
                >
                  + Thêm dòng
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSimulation();
                    setCodeLines((lines) => lines.slice(0, -1));
                    setSampleId('');
                  }}
                  disabled={codeLines.length === 0}
                  className="rounded px-2 py-1 text-[11px] text-slate-400 hover:bg-slate-800 disabled:opacity-40"
                >
                  Xóa dòng cuối
                </button>
              </div>
            </div>
            <div className="max-h-[440px] overflow-auto p-2">
              {codeLines.map((line, index) => {
                const blockIndex = blocks.findIndex((block) => block.lineIndex === index);
                const isActive = activeIndex !== null && blockIndex === activeIndex;
                const isExecuted = blockIndex >= 0 && blockIndex < completedCount;
                return (
                  <div
                    key={`code-line-${index}`}
                    className={`flex min-h-9 items-center gap-2 rounded px-2 ${
                      isActive
                        ? 'bg-amber-300/20 ring-1 ring-amber-300/50'
                        : isExecuted
                          ? 'bg-emerald-500/5'
                          : 'hover:bg-slate-800/60'
                    }`}
                  >
                    <span className={`w-7 shrink-0 text-right font-mono text-[11px] ${
                      isActive ? 'text-amber-300' : 'text-slate-500'
                    }`}>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <input
                      type="text"
                      aria-label={`G-code line ${index + 1}`}
                      value={line}
                      onChange={(event) => updateLine(index, event.target.value)}
                      spellCheck={false}
                      className={`min-w-0 flex-1 border-0 bg-transparent py-1 font-mono text-xs outline-none focus:ring-0 ${
                        isActive ? 'text-amber-100' : 'text-emerald-200'
                      }`}
                    />
                    {isActive && <span className="font-mono text-[9px] text-amber-300">RUN</span>}
                  </div>
                );
              })}
            </div>
          </div>

          <p className="mt-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Sửa trực tiếp X/Y/Z/R/F trong từng block. G73/G72/G78 được minh họa rút gọn; G83 minh họa các nhịp peck, coi Q lớn hơn 100 là phần nghìn mm. Đường chạy là đường tâm dao, không áp dụng bù bán kính G41/G42 theo controller thực tế.
          </p>
        </article>

        <article className={cardClass}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-300">
                SVG TOOLPATH VIEW
              </p>
              <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                Đường chạy dao · {machine === 'lathe' ? 'Tiện X/Z' : 'Phay X/Y/Z'}
              </h3>
            </div>
            <span className={`rounded-full px-3 py-1 font-mono text-[10px] ${
              isPlaying
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300'
                : isComplete
                  ? 'bg-sky-100 text-sky-800 dark:bg-sky-400/10 dark:text-sky-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-300'
            }`}>
              {isPlaying ? (playbackMode === 'single' ? 'SINGLE BLOCK' : 'RUNNING') : isComplete ? 'COMPLETE' : 'READY'}
            </span>
          </div>

          <div className="mt-4">
            <SvgToolpath
              blocks={blocks}
              machine={machine}
              completedCount={completedCount}
              activeIndex={activeIndex}
              currentPosition={currentPosition}
            />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-sky-900/70 bg-[#06101e] p-3 font-mono text-[11px] text-sky-100 sm:grid-cols-4">
            <div>
              <p className="text-[9px] uppercase text-slate-500">X · Machine</p>
              <p>{formatCoordinate(currentPosition.x)}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-slate-500">Y · Machine</p>
              <p>{formatCoordinate(currentPosition.y)}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-slate-500">Z · Machine</p>
              <p>{formatCoordinate(currentPosition.z)}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-slate-500">DIST. TO GO</p>
              <p>{formatCoordinate(remainingDistance)}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-slate-500">S · Spindle</p>
              <p>{statusBlock?.spindle ?? '---'}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-slate-500">F · Feed</p>
              <p>{statusBlock?.feed ?? '---'}</p>
            </div>
            <div className="col-span-2">
              <p className="text-[9px] uppercase text-slate-500">BLOCK / MODE</p>
              <p>
                {activeBlock ? `${activeBlock.lineIndex + 1} · ${activeBlock.kind.toUpperCase()}` : `${completedCount} / ${blocks.length}`}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2" aria-label="Điều khiển mô phỏng">
            <button type="button" onClick={togglePlay} disabled={isComplete && !isPlaying} className={primaryButtonClass}>
              {isPlaying ? '⏸ Pause' : '▶ Play'}
            </button>
            <button
              type="button"
              onClick={runSingleBlock}
              disabled={isPlaying || isComplete}
              className={secondaryButtonClass}
              title="Mỗi lần nhấn chạy đúng một block"
            >
              Single Block (SBL)
            </button>
            <button type="button" onClick={reset} className={secondaryButtonClass}>
              ↺ Reset
            </button>
            <label className="ml-auto flex min-h-10 min-w-48 flex-1 items-center gap-3 rounded-lg border border-slate-300 px-3 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300 sm:max-w-64">
              <span className="shrink-0 font-mono">{speed.toFixed(1)}x</span>
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={speed}
                onChange={(event) => setSpeed(Number(event.target.value))}
                aria-label="Tốc độ mô phỏng"
                className="w-full accent-sky-500"
              />
            </label>
          </div>

          <div className="mt-3 flex flex-wrap gap-4 text-[10px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5"><i className="h-px w-5 border-t-2 border-dashed border-red-400" /> G00 · chạy nhanh</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-5 bg-sky-400" /> G01 · cắt thẳng</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-5 bg-green-400" /> G02/G03 · cung tròn</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-amber-400" /> Mũi dao</span>
          </div>
        </article>
      </div>
    </section>
  );
}
