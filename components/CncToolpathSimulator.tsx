'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  cncToolpathSamples,
  type CncToolpathSample,
} from '@/data/cnc-operation-lab';
import CncToolpath3DView from './CncToolpath3DView';

export type MachineMode = CncToolpathSample['machine'];
export interface CncToolpathLaunch {
  requestId: number;
  machine: MachineMode;
  lines: string[];
}

type MoveKind = 'rapid' | 'linear' | 'arc-cw' | 'arc-ccw' | 'cycle' | 'modal';
type Compensation = 'left' | 'right' | null;

export interface Position {
  x: number;
  y: number;
  z: number;
}

interface PlotPoint {
  u: number;
  v: number;
}

export interface MotionSegment {
  start: Position;
  end: Position;
  kind: 'rapid' | 'linear';
}

export interface MotionBlock {
  lineIndex: number;
  code: string;
  start: Position;
  end: Position;
  pathStart: Position;
  pathEnd: Position;
  kind: MoveKind;
  radius: number | null;
  feed: number | null;
  spindle: number | null;
  distance: number;
  segments: MotionSegment[] | null;
  dwellMs: number;
  dwellPosition: Position | null;
  dwellProgress: number;
  tool: string | null;
  toolDiameter: number;
  coolant: boolean;
  compensation: Compensation;
  spindleDirection: -1 | 0 | 1;
}

interface ArcGeometry {
  center: PlotPoint;
  radius: number;
  startAngle: number;
  sweep: number;
}

interface ProgramTransform {
  rotationCenter: { x: number; y: number };
  rotationDegrees: number;
  scaleCenter: { x: number; y: number };
  scaleX: number;
  scaleY: number;
}

interface ExecutableLine {
  source: string;
  lineIndex: number;
  transform: ProgramTransform | null;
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

  return { u: position.x, v: position.y };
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

function cleanCode(line: string) {
  return line.replace(/\([^)]*\)/g, '').replace(/;.*$/, '').trim();
}

function snapshotTransform(transform: ProgramTransform): ProgramTransform {
  return {
    rotationCenter: { ...transform.rotationCenter },
    rotationDegrees: transform.rotationDegrees,
    scaleCenter: { ...transform.scaleCenter },
    scaleX: transform.scaleX,
    scaleY: transform.scaleY,
  };
}

function transformPoint(x: number, y: number, transform: ProgramTransform) {
  const scaledX = transform.scaleCenter.x + (x - transform.scaleCenter.x) * transform.scaleX;
  const scaledY = transform.scaleCenter.y + (y - transform.scaleCenter.y) * transform.scaleY;
  const radians = (transform.rotationDegrees * Math.PI) / 180;
  const relativeX = scaledX - transform.rotationCenter.x;
  const relativeY = scaledY - transform.rotationCenter.y;

  return {
    x: transform.rotationCenter.x + relativeX * Math.cos(radians) - relativeY * Math.sin(radians),
    y: transform.rotationCenter.y + relativeX * Math.sin(radians) + relativeY * Math.cos(radians),
  };
}

function expandSubprogramCalls(lines: string[]): ExecutableLine[] {
  const mainProgramId = lines
    .map((line) => cleanCode(line).match(/^O(\d+)/i)?.[1])
    .find(Boolean);
  const subprograms = new Map<string, ExecutableLine[]>();
  const subprogramLineIndexes = new Set<number>();

  for (let index = 0; index < lines.length; index += 1) {
    const programId = cleanCode(lines[index]).match(/^O(\d+)/i)?.[1];
    if (!programId || programId === mainProgramId) continue;

    const programLines: ExecutableLine[] = [];
    subprogramLineIndexes.add(index);
    for (let bodyIndex = index + 1; bodyIndex < lines.length; bodyIndex += 1) {
      const code = cleanCode(lines[bodyIndex]);
      if (/^M99\b/i.test(code)) {
        subprogramLineIndexes.add(bodyIndex);
        programLines.push({ source: lines[bodyIndex], lineIndex: bodyIndex, transform: null });
        index = bodyIndex;
        break;
      }
      if (/^O\d+/i.test(code)) break;
      subprogramLineIndexes.add(bodyIndex);
      programLines.push({ source: lines[bodyIndex], lineIndex: bodyIndex, transform: null });
    }
    subprograms.set(programId.padStart(4, '0'), programLines);
  }

  const transform: ProgramTransform = {
    rotationCenter: { x: 0, y: 0 },
    rotationDegrees: 0,
    scaleCenter: { x: 0, y: 0 },
    scaleX: 1,
    scaleY: 1,
  };
  const expanded: ExecutableLine[] = [];

  lines.forEach((source, lineIndex) => {
    if (subprogramLineIndexes.has(lineIndex)) return;
    const code = cleanCode(source);
    const gCodes = [...code.matchAll(/\bG(\d+(?:\.\d+)?)/gi)].map((match) => Number(match[1]));

    if (gCodes.includes(68)) {
      transform.rotationCenter = {
        x: readWord(code, 'X') ?? transform.rotationCenter.x,
        y: readWord(code, 'Y') ?? transform.rotationCenter.y,
      };
      transform.rotationDegrees = readWord(code, 'R') ?? 0;
    }
    if (gCodes.includes(69)) transform.rotationDegrees = 0;
    if (gCodes.includes(51)) {
      transform.scaleCenter = {
        x: readWord(code, 'X') ?? transform.scaleCenter.x,
        y: readWord(code, 'Y') ?? transform.scaleCenter.y,
      };
      const scale = readWord(code, 'P') ?? 1;
      transform.scaleX = scale;
      transform.scaleY = scale;
    }
    if (gCodes.includes(50)) {
      transform.scaleX = 1;
      transform.scaleY = 1;
    }

    expanded.push({ source, lineIndex, transform: null });
    const programCall = code.match(/\bM98\s+P(\d+)/i);
    if (!programCall) return;

    const programNumber = programCall[1];
    const repeatCount = programNumber.length > 4 ? Number(programNumber.slice(0, -4)) : 1;
    const subprogramId = programNumber.slice(-4).padStart(4, '0');
    const subprogram = subprograms.get(subprogramId);
    if (!subprogram) return;

    for (let repeat = 0; repeat < Math.min(20, Math.max(1, repeatCount)); repeat += 1) {
      for (const subprogramLine of subprogram) {
        expanded.push({
          ...subprogramLine,
          transform: snapshotTransform(transform),
        });
      }
    }
  });

  return expanded;
}

function getLatheProfile(lines: string[], startN: number, endN: number) {
  const points: { position: Position; kind: 'rapid' | 'linear' }[] = [];
  const position = { ...origin };
  let absolute = true;

  for (const line of lines) {
    const code = cleanCode(line);
    const blockNumber = readWord(code, 'N');
    if (blockNumber === null || blockNumber < startN || blockNumber > endN) continue;
    const gCodes = [...code.matchAll(/\bG(\d+(?:\.\d+)?)/gi)].map((match) => Number(match[1]));
    if (gCodes.includes(90)) absolute = true;
    if (gCodes.includes(91)) absolute = false;
    const x = readWord(code, 'X');
    const z = readWord(code, 'Z');
    if (x !== null) position.x = absolute ? x : position.x + x;
    if (z !== null) position.z = absolute ? z : position.z + z;
    points.push({
      position: { ...position },
      kind: gCodes.includes(0) ? 'rapid' : 'linear',
    });
  }

  return points;
}

function parseProgram(lines: string[], machine: MachineMode): MotionBlock[] {
  const executableLines = expandSubprogramCalls(lines);
  let position = { ...origin };
  let absolute = true;
  let modalMotion: MoveKind = 'rapid';
  let returnToInitial = true;
  let compensation: Compensation = null;
  let tool = 'T0202';
  let coolant = false;
  let spindleDirection: -1 | 0 | 1 = 0;
  let roughStep = 2;
  let roughRetract = 1;
  let compensatedPosition: Position | null = null;
  let feed: number | null = null;
  let spindle: number | null = null;
  const blocks: MotionBlock[] = [];

  executableLines.forEach((executableLine) => {
    const { source: sourceLine, lineIndex, transform } = executableLine;
    const code = cleanCode(sourceLine);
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
    if (gCodes.includes(41)) compensation = 'left';
    if (gCodes.includes(42)) compensation = 'right';
    if (gCodes.includes(40)) compensation = null;
    if (gCodes.includes(73) && readWord(code, 'P') === null) {
      roughStep = Math.max(0.1, Math.abs(readWord(code, 'U') ?? roughStep));
      roughRetract = Math.max(0, Math.abs(readWord(code, 'R') ?? roughRetract));
    }

    const nextFeed = readWord(code, 'F');
    const nextSpindle = readWord(code, 'S');
    if (nextFeed !== null) feed = nextFeed;
    if (nextSpindle !== null && !gCodes.includes(92)) spindle = nextSpindle;
    if (/\bM0?3\b/i.test(code)) spindleDirection = 1;
    if (/\bM0?4\b/i.test(code)) spindleDirection = -1;
    if (/\bM0?5\b/i.test(code)) spindleDirection = 0;
    if (/\bM0?8\b/i.test(code)) coolant = true;
    if (/\bM0?9\b/i.test(code)) coolant = false;
    const toolMatch = code.match(/\bT(\d{2,4})\b/i);
    if (toolMatch) tool = `T${toolMatch[1]}`;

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
    if (transform && machine === 'mill' && absolute && (axes.x !== null || axes.y !== null)) {
      const transformed = transformPoint(end.x, end.y, transform);
      if (axes.x !== null) end.x = transformed.x;
      if (axes.y !== null) end.y = transformed.y;
    }

    const isCycle = gCodes.some((gCode) =>
      [72, 73, 77, 78, 81, 82, 83, 84, 74].includes(gCode)
    );
    const kind = isCycle ? 'cycle' : hasAxis ? modalMotion : 'modal';
    let segments: MotionSegment[] | null = null;
    let dwellMs = 0;
    let dwellPosition: Position | null = null;
    let dwellDistance = 0;
    const profileStart = readWord(code, 'P');
    const profileEnd = readWord(code, 'Q');
    const profile =
      profileStart !== null && profileEnd !== null
        ? getLatheProfile(lines, profileStart, profileEnd)
        : [];

    if (gCodes.includes(73) && profile.length > 1 && profileStart !== null) {
      segments = [];
      const maximumX = Math.max(...profile.map((point) => point.position.x));
      const passes = Math.min(
        12,
        Math.max(1, Math.ceil(Math.max(0, start.x - maximumX) / roughStep) + 1)
      );
      let cursor = { ...start };
      const addSegment = (next: Position, segmentKind: MotionSegment['kind']) => {
        if (distanceBetween(cursor, next) > 0.001) {
          segments?.push({ start: { ...cursor }, end: { ...next }, kind: segmentKind });
        }
        cursor = next;
      };

      for (let pass = 0; pass < passes; pass += 1) {
        const radialAllowance = Math.max(0, start.x - maximumX - pass * roughStep);
        const firstPoint = {
          ...profile[0].position,
          x: profile[0].position.x + radialAllowance,
        };
        addSegment(firstPoint, 'rapid');
        for (const profilePoint of profile.slice(1)) {
          addSegment(
            { ...profilePoint.position, x: profilePoint.position.x + radialAllowance },
            profilePoint.kind
          );
        }
        if (pass < passes - 1) {
          addSegment(
            { x: firstPoint.x + roughRetract, y: cursor.y, z: cursor.z + roughRetract },
            'rapid'
          );
        }
      }
      end = { ...cursor };
    } else if (gCodes.includes(72) && profile.length > 1) {
      segments = [];
      let cursor = { ...start };
      for (const profilePoint of profile) {
        if (distanceBetween(cursor, profilePoint.position) > 0.001) {
          segments.push({
            start: { ...cursor },
            end: { ...profilePoint.position },
            kind: profilePoint.kind,
          });
        }
        cursor = { ...profilePoint.position };
      }
      end = { ...cursor };
    } else if (gCodes.includes(78) && axes.x !== null && axes.z !== null) {
      segments = [];
      let cursor = { ...start };
      const radialDepth = Math.abs(start.x - end.x);
      const passCount = 6;
      for (let pass = 1; pass <= passCount; pass += 1) {
        const x = start.x + (end.x - start.x) * (pass / passCount);
        const entry = { ...cursor, x: x + 0.25, z: start.z };
        const cut = { ...entry, x, z: end.z };
        const retract = { ...cut, x: x + Math.max(0.25, radialDepth / passCount), z: start.z };
        segments.push({ start: { ...cursor }, end: entry, kind: 'rapid' });
        segments.push({ start: { ...entry }, end: cut, kind: 'linear' });
        segments.push({ start: { ...cut }, end: retract, kind: 'rapid' });
        cursor = retract;
      }
      end = { ...cursor };
    } else if ([81, 82, 83, 84].some((cycle) => gCodes.includes(cycle)) && axes.z !== null) {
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

      if (gCodes.includes(83)) {
        let reachedDepth = rPlane;
        while (reachedDepth > target.z) {
          reachedDepth = Math.max(target.z, reachedDepth - peck);
          addSegment({ ...cursor, z: reachedDepth }, 'linear');
          if (reachedDepth > target.z) addSegment({ ...cursor, z: rPlane }, 'rapid');
        }
      } else {
        addSegment({ ...cursor, z: target.z }, 'linear');
        if (gCodes.includes(82)) {
          dwellPosition = { ...cursor };
          dwellDistance = segments.reduce(
            (total, segment) => total + distanceBetween(segment.start, segment.end),
            0
          );
          dwellMs = Math.max(0, readWord(code, 'P') ?? 0);
        }
      }

      end = { ...cursor, z: returnToInitial ? start.z : rPlane };
      addSegment(end, 'rapid');
    }

    const distance = segments
      ? segments.reduce((total, segment) => total + distanceBetween(segment.start, segment.end), 0)
      : distanceBetween(start, end);
    const dwellProgress = distance > 0 ? dwellDistance / distance : 0;
    let pathStart = { ...start };
    let pathEnd = { ...end };
    if (machine === 'mill' && compensation && hasAxis && !segments && kind !== 'rapid') {
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const length = Math.hypot(dx, dy);
      if (length > 0.001) {
        const side = compensation === 'left' ? 1 : -1;
        const offsetX = (-dy / length) * 2.5 * side;
        const offsetY = (dx / length) * 2.5 * side;
        pathStart = compensatedPosition ?? {
          ...start,
          x: start.x + offsetX,
          y: start.y + offsetY,
        };
        pathEnd = {
          ...end,
          x: end.x + offsetX,
          y: end.y + offsetY,
        };
        compensatedPosition = { ...pathEnd };
      }
    } else if (gCodes.includes(40)) {
      compensatedPosition = null;
    }

    blocks.push({
      lineIndex,
      code,
      start,
      end,
      pathStart,
      pathEnd,
      kind,
      radius: readWord(code, 'R'),
      feed,
      spindle,
      distance,
      segments,
      dwellMs,
      dwellPosition,
      dwellProgress,
      tool,
      toolDiameter: 5,
      coolant,
      compensation,
      spindleDirection,
    });
    position = end;
  });

  return blocks;
}

function createArc(block: MotionBlock, machine: MachineMode): ArcGeometry | null {
  if (block.kind !== 'arc-cw' && block.kind !== 'arc-ccw') return null;

  const start = projectPosition(block.pathStart, machine);
  const end = projectPosition(block.pathEnd, machine);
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
      x: block.pathStart.x + (block.pathEnd.x - block.pathStart.x) * progress,
      y: block.pathStart.y + (block.pathEnd.y - block.pathStart.y) * progress,
      z: block.pathStart.z + (block.pathEnd.z - block.pathStart.z) * progress,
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
      y: block.pathStart.y + (block.pathEnd.y - block.pathStart.y) * progress,
      z: point.u,
    };
  }

  const y = block.pathStart.y + (block.pathEnd.y - block.pathStart.y) * progress;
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

function explainCode(code: string) {
  const explanations: [RegExp, string][] = [
    [/\bG00\b/i, 'G00: định vị nhanh, không cắt gọt.'],
    [/\bG01\b/i, 'G01: nội suy đường thẳng theo lượng chạy dao F.'],
    [/\bG02\b/i, 'G02: nội suy cung tròn theo chiều kim đồng hồ.'],
    [/\bG03\b/i, 'G03: nội suy cung tròn ngược chiều kim đồng hồ.'],
    [/\bC-?(?:\d+(?:\.\d*)?|\.\d+)/i, 'C: thông số vát cạnh tại góc chuyển tiếp; biên dạng vát trong mô hình được giản lược.'],
    [/\bG73\b/i, 'G73: chu trình tiện thô; mô phỏng các lớp bóc phôi minh họa.'],
    [/\bG72\b/i, 'G72: chu trình tiện tinh theo biên dạng P–Q.'],
    [/\bG77\b/i, 'G77: chu trình tiện; đường chạy dao được mô phỏng theo các tọa độ X–Z.'],
    [/\bG78\b/i, 'G78: chu trình tiện ren; các lượt vào/thoát dao chỉ là mô phỏng.'],
    [/\bG81\b/i, 'G81: khoan lỗ; G98/G99 quyết định mặt phẳng hồi dao.'],
    [/\bG82\b/i, 'G82: khoan có dừng đáy; P hiển thị thời gian dừng tính bằng ms.'],
    [/\bG83\b/i, 'G83: khoan nhấp; Q điều chỉnh bước peck minh họa.'],
    [/\bG84\b/i, 'G84: taro ren; mô phỏng vị trí lỗ và hành trình dao minh họa.'],
    [/\bG98\b/i, 'G98: chu trình khoan hồi về cao độ ban đầu.'],
    [/\bG99\b/i, 'G99: chu trình khoan hồi về mặt phẳng R.'],
    [/\bG41\b/i, 'G41: bù bán kính dao bên trái đường chạy; minh họa bằng bán kính mặc định 2.5 mm.'],
    [/\bG42\b/i, 'G42: bù bán kính dao bên phải đường chạy; minh họa bằng bán kính mặc định 2.5 mm.'],
    [/\bG40\b/i, 'G40: hủy bù bán kính dao.'],
    [/\bG68\b/i, 'G68: xoay hệ tọa độ quanh tâm X/Y theo góc R khi gọi chương trình con.'],
    [/\bG51\b/i, 'G51: co/đối xứng tọa độ quanh tâm X/Y theo hệ số P.'],
    [/\bM98\b/i, 'M98: gọi chương trình con Oxxxx; các block con được mô phỏng tại vị trí lệnh gọi.'],
    [/\bM99\b/i, 'M99: kết thúc chương trình con và trở về chương trình gọi.'],
    [/\bM0?8\b/i, 'M08: bật dung dịch tưới nguội.'],
    [/\bM0?9\b/i, 'M09: tắt dung dịch tưới nguội.'],
    [/\bM0?[34]\b/i, 'M03/M04: chạy trục chính theo chiều thuận/nghịch.'],
    [/\bM0?5\b/i, 'M05: dừng trục chính.'],
    [/\bT\d{2,4}\b/i, 'Txxxx: gọi vị trí dao và offset tương ứng.'],
    [/\bG90\b/i, 'G90: lập trình tọa độ tuyệt đối.'],
    [/\bG91\b/i, 'G91: lập trình tọa độ tương đối.'],
  ];
  const found = explanations.filter(([pattern]) => pattern.test(code)).map(([, text]) => text);
  return found.length ? found.join(' ') : 'Block trạng thái hoặc lệnh phụ trợ; không tạo chuyển động hình học.';
}

function SvgToolpath({
  blocks,
  machine,
  completedCount,
  activeIndex,
  currentPosition,
  toolName,
  toolDiameter,
}: {
  blocks: MotionBlock[];
  machine: MachineMode;
  completedCount: number;
  activeIndex: number | null;
  currentPosition: Position;
  toolName: string;
  toolDiameter: number;
}) {
  const stockCorners = getStockCorners(blocks, machine);
  const plotValues = [
    ...blocks.flatMap((block) => [
      projectPosition(block.start, machine),
      projectPosition(block.end, machine),
      projectPosition(block.pathStart, machine),
      projectPosition(block.pathEnd, machine),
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
  const stockStart = stockCorners[0];
  const stockEnd = stockCorners[stockCorners.length - 1];

  const blockPath = (block: MotionBlock) => {
    const start = toSvg(block.pathStart);
    const end = toSvg(block.pathEnd);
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
  const contourVertices =
    machine === 'mill'
      ? blocks.reduce<Position[]>((vertices, block) => {
          if (!block.compensation || block.distance < 0.001) return vertices;
          for (const point of [block.start, block.end]) {
            const alreadyIncluded = vertices.some(
              (vertex) => Math.abs(vertex.x - point.x) < 0.01 && Math.abs(vertex.y - point.y) < 0.01
            );
            if (!alreadyIncluded && vertices.length < 4) vertices.push(point);
          }
          return vertices;
        }, [])
      : [];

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
      {machine === 'lathe' && (
        <line
          x1={toSvg({ x: 0, y: 0, z: stockStart.z }).x}
          y1={toSvg({ x: 0, y: 0, z: stockStart.z }).y}
          x2={toSvg({ x: 0, y: 0, z: stockEnd.z }).x}
          y2={toSvg({ x: 0, y: 0, z: stockEnd.z }).y}
          stroke="#cbd5e1"
          strokeWidth="1"
          strokeDasharray="5 5"
          opacity="0.8"
        />
      )}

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
        {machine === 'lathe' ? 'X' : 'Y'}
      </text>
      {machine === 'lathe' && (
        <text x="18" y="44" fill="#cbd5e1" fontSize="10">ĐƯỜNG TÂM TRỤC Z</text>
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

        const originalStart = toSvg(block.start);
        const originalEnd = toSvg(block.end);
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
          <g key={`${block.lineIndex}-${index}`} opacity={opacity}>
            {machine === 'mill' && block.compensation && (
              <path
                d={`M ${originalStart.x} ${originalStart.y} L ${originalEnd.x} ${originalEnd.y}`}
                fill="none"
                stroke="#94a3b8"
                strokeWidth="1"
                strokeDasharray="3 5"
                opacity="0.55"
              />
            )}
            <path
              d={blockPath(block)}
              fill="none"
              stroke={color}
              strokeWidth={index === activeIndex ? 3.5 : 2}
              strokeDasharray={block.kind === 'rapid' ? '7 6' : undefined}
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {contourVertices.map((position, index) => {
        const point = toSvg(position);
        return (
          <g key={`contour-point-${index}`}>
            <circle cx={point.x} cy={point.y} r="3" fill="#cbd5e1" />
            <text x={point.x + 5} y={point.y - 5} fill="#e2e8f0" fontSize="9" fontFamily="monospace">
              P{index + 1}
            </text>
          </g>
        );
      })}

      <circle cx={toolPoint.x} cy={toolPoint.y} r="12" fill="#f59e0b" fillOpacity="0.24" />
      {machine === 'mill' && (
        <circle
          cx={toolPoint.x}
          cy={toolPoint.y}
          r={Math.max(5, (toolDiameter / 2) * scale)}
          fill="#fbbf24"
          fillOpacity="0.12"
          stroke="#fbbf24"
          strokeWidth="1.5"
        />
      )}
      <path
        d={`M ${toolPoint.x - 8} ${toolPoint.y - 9} L ${toolPoint.x + 10} ${toolPoint.y} L ${toolPoint.x - 8} ${toolPoint.y + 9} Z`}
        fill="#fbbf24"
        stroke="#fff7ed"
        strokeWidth="1.5"
      />
      <text x={toolPoint.x + 13} y={toolPoint.y - 11} fill="#fde68a" fontSize="10" fontFamily="monospace">
        {toolName}
      </text>
      {activeBlock && (
        <text x="18" y={viewHeight - 18} fill="#e2e8f0" fontSize="11" fontFamily="monospace">
          N{activeBlock.lineIndex + 1} · {activeBlock.code}
        </text>
      )}
    </svg>
  );
}

export default function CncToolpathSimulator({
  launch,
}: {
  launch: CncToolpathLaunch | null;
}) {
  const initialSample = cncToolpathSamples[0];
  const [sampleId, setSampleId] = useState(launch ? '' : initialSample.id);
  const [machine, setMachine] = useState<MachineMode>(launch?.machine ?? initialSample.machine);
  const [codeLines, setCodeLines] = useState<string[]>(launch?.lines ?? initialSample.lines);
  const [speed, setSpeed] = useState(1);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>(launch ? '3d' : '2d');
  const [hasOpened3D, setHasOpened3D] = useState(Boolean(launch));
  const [isPlaying, setIsPlaying] = useState(Boolean(launch));
  const [playbackMode, setPlaybackMode] = useState<'auto' | 'single'>('auto');
  const [playbackDirection, setPlaybackDirection] = useState<1 | -1>(1);
  const [completedCount, setCompletedCount] = useState(0);
  const [activeIndex, setActiveIndex] = useState<number | null>(launch ? 0 : null);
  const [blockProgress, setBlockProgress] = useState(0);
  const blockProgressRef = useRef(0);
  const blocks = useMemo(() => parseProgram(codeLines, machine), [codeLines, machine]);
  const activeBlockIndex =
    activeIndex ??
    (isPlaying
      ? playbackDirection === 1
        ? completedCount < blocks.length ? completedCount : null
        : completedCount > 0 ? completedCount - 1 : null
      : null);
  const activeBlock =
    activeBlockIndex === null ? null : blocks[activeBlockIndex] ?? null;
  const activeMoveDuration = activeBlock
    ? Math.max(300, Math.min(1800, activeBlock.distance * 12)) / speed
    : 0;
  const activeBlockDuration = activeMoveDuration + (activeBlock?.dwellMs ?? 0);
  const elapsedBlockTime = blockProgress * activeBlockDuration;
  const dwellStartTime = activeMoveDuration * (activeBlock?.dwellProgress ?? 1);
  const dwellEndTime = dwellStartTime + (activeBlock?.dwellMs ?? 0);
  let movementProgress = blockProgress;
  if (activeBlock && activeMoveDuration > 0) {
    if (activeBlock.dwellMs > 0 && elapsedBlockTime >= dwellStartTime && elapsedBlockTime < dwellEndTime) {
      movementProgress = activeBlock.dwellProgress;
    } else if (activeBlock.dwellMs > 0 && elapsedBlockTime >= dwellEndTime) {
      const afterDwellDuration = Math.max(1, activeMoveDuration - dwellStartTime);
      movementProgress =
        activeBlock.dwellProgress +
        ((elapsedBlockTime - dwellEndTime) / afterDwellDuration) * (1 - activeBlock.dwellProgress);
    } else {
      movementProgress = Math.min(1, (elapsedBlockTime / activeMoveDuration) * (activeBlock.dwellProgress || 1));
    }
  }
  const dwellRemaining = activeBlock && activeBlock.dwellMs > 0
    ? Math.max(0, Math.ceil(activeBlock.dwellMs - Math.max(0, elapsedBlockTime - dwellStartTime)))
    : 0;
  const dwellStarted = Boolean(activeBlock?.dwellMs && elapsedBlockTime >= dwellStartTime);
  const currentPosition = activeBlock
    ? dwellStarted && elapsedBlockTime < dwellEndTime && activeBlock.dwellPosition
      ? activeBlock.dwellPosition
      : positionAt(activeBlock, Math.min(1, movementProgress), machine)
    : completedCount > 0
      ? blocks[Math.min(completedCount - 1, blocks.length - 1)]?.pathEnd ?? origin
      : origin;
  const remainingDistance = activeBlock
    ? activeBlock.distance * (1 - movementProgress)
    : 0;
  const statusBlock =
    activeBlock ??
    (completedCount > 0
      ? blocks[Math.min(completedCount - 1, blocks.length - 1)]
      : blocks.find(
          (block) =>
            block.spindle !== null ||
            block.feed !== null ||
            /\bT\d{2,4}\b/i.test(block.code)
        ) ?? null);
  const displayTool = statusBlock?.tool ?? 'T0202';
  const toolDiameter = statusBlock?.toolDiameter ?? 5;
  const isComplete =
    completedCount >= blocks.length && activeIndex === null && blocks.length > 0;

  const stopSimulation = () => {
    setIsPlaying(false);
    setPlaybackDirection(1);
    setCompletedCount(0);
    setActiveIndex(null);
    setBlockProgress(0);
    blockProgressRef.current = 0;
  };

  useEffect(() => {
    if (!isPlaying) return;

    const blockIndex =
      activeIndex ??
      (playbackDirection === 1 ? completedCount : completedCount - 1);
    const block = blocks[blockIndex];
    if (!block) return;

    const initialProgress =
      activeIndex === null && playbackDirection === -1
        ? 1
        : blockProgressRef.current;
    const fullDuration = Math.max(300, Math.min(1800, block.distance * 12)) / speed + block.dwellMs;
    const remainingDuration = Math.max(
      1,
      fullDuration * (playbackDirection === 1 ? 1 - initialProgress : initialProgress)
    );
    const startedAt = performance.now();
    let frameId = 0;

    const animate = (now: number) => {
      const fraction = Math.min(1, (now - startedAt) / remainingDuration);
      const nextProgress =
        playbackDirection === 1
          ? initialProgress + (1 - initialProgress) * fraction
          : initialProgress * (1 - fraction);
      blockProgressRef.current = nextProgress;
      setBlockProgress(nextProgress);

      if (fraction < 1) {
        frameId = requestAnimationFrame(animate);
        return;
      }

      blockProgressRef.current = 0;
      setBlockProgress(0);
      setActiveIndex(null);
      if (playbackDirection === 1) {
        setCompletedCount((count) => count + 1);
        if (playbackMode === 'single' || blockIndex + 1 >= blocks.length) setIsPlaying(false);
      } else {
        setCompletedCount((count) => (blockIndex < count ? blockIndex : count));
        if (playbackMode === 'single' || blockIndex === 0) setIsPlaying(false);
      }
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, blocks, completedCount, activeIndex, playbackMode, playbackDirection, speed]);

  const loadSample = (nextSampleId: string) => {
    const sample = cncToolpathSamples.find((item) => item.id === nextSampleId);
    if (!sample) return;
    stopSimulation();
    setSampleId(sample.id);
    setMachine(sample.machine);
    setCodeLines([...sample.lines]);
  };
  const visibleSamples = cncToolpathSamples.filter((sample) => sample.machine === machine);
  const currentExplanation = activeBlock
    ? explainCode(activeBlock.code)
    : 'Chọn Play hoặc SBL để xem giải thích block đang chạy.';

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
      if (activeIndex === null && completedCount < blocks.length) {
        setActiveIndex(completedCount);
      }
      setIsPlaying(false);
      return;
    }
    if (blocks.length === 0 || (isComplete && activeIndex === null)) return;
    setPlaybackDirection(1);
    setPlaybackMode('auto');
    if (activeIndex === null) setActiveIndex(completedCount);
    setIsPlaying(true);
  };

  const runSingleBlock = () => {
    if (isPlaying || isComplete || blocks.length === 0) return;
    setPlaybackDirection(1);
    setPlaybackMode('single');
    if (activeIndex === null) setActiveIndex(completedCount);
    setIsPlaying(true);
  };

  const stepBack = () => {
    if (blocks.length === 0) return;
    setIsPlaying(false);
    setPlaybackDirection(1);
    const index = Math.max(0, (activeIndex ?? completedCount) - 1);
    setCompletedCount(index);
    setActiveIndex(index);
    blockProgressRef.current = 0;
    setBlockProgress(0);
  };

  const runReverse = () => {
    if (blocks.length === 0) return;
    if (isPlaying && playbackDirection === -1) {
      setIsPlaying(false);
      return;
    }
    if (activeIndex === null) {
      if (completedCount === 0) return;
      setActiveIndex(completedCount - 1);
      blockProgressRef.current = 1;
      setBlockProgress(1);
    }
    setPlaybackDirection(-1);
    setPlaybackMode('auto');
    setIsPlaying(true);
  };

  const seekTimeline = (value: number) => {
    if (blocks.length === 0) return;
    setIsPlaying(false);
    setPlaybackDirection(1);
    if (value >= 1) {
      setCompletedCount(blocks.length);
      setActiveIndex(null);
      blockProgressRef.current = 0;
      setBlockProgress(0);
      return;
    }
    const position = Math.max(0, value) * blocks.length;
    const index = Math.min(blocks.length - 1, Math.floor(position));
    const progress = position - index;
    setCompletedCount(index);
    setActiveIndex(index);
    blockProgressRef.current = progress;
    setBlockProgress(progress);
  };

  const timelineProgress =
    blocks.length === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            (activeBlockIndex === null
              ? completedCount
              : activeBlockIndex + movementProgress) / blocks.length
          )
        );

  return (
    <section
      id="cnc-toolpath-simulator"
      className="mt-14 scroll-mt-24 border-t border-slate-200 pt-10 dark:border-slate-800 sm:mt-16 sm:pt-12"
    >
      <div className="mb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
          INTERACTIVE CNC SIMULATOR
        </p>
        <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          Trình Mô Phỏng Chuyển Động G-Code 2D/3D (Tiện & Phay CNC Fanuc 21M)
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Chuyển tức thì giữa tiện X–Z và phay X–Y–Z; chọn bài mẫu hoặc sửa từng block.
          Nút Chạy thử trên thẻ lệnh sẽ nạp một chương trình demo số hóa theo nhóm mã.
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
              {visibleSamples.map((sample) => (
                <option key={sample.id} value={sample.id}>{sample.title}</option>
              ))}
            </select>
          </label>

          <div className="mt-3">
            <p className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Machine Mode Switcher
            </p>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Chế độ máy CNC">
              {([
                ['lathe', 'Máy tiện CNC', 'Mặt phẳng X–Z'],
                ['mill', 'Máy phay CNC', 'Mặt phẳng X–Y–Z'],
              ] as const).map(([mode, label, detail]) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={machine === mode}
                  onClick={() => {
                    if (mode === machine) return;
                    const sample = cncToolpathSamples.find((item) => item.machine === mode);
                    if (sample) loadSample(sample.id);
                  }}
                  className={`min-h-12 rounded-lg border px-3 py-2 text-left transition ${
                    machine === mode
                      ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-400/10 dark:text-sky-200'
                      : 'border-slate-300 text-slate-600 hover:border-sky-400 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="block text-xs font-semibold">{label}</span>
                  <span className="mt-0.5 block text-[10px] opacity-70">{detail}</span>
                </button>
              ))}
            </div>
          </div>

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
                const isActive =
                  activeBlockIndex !== null && blocks[activeBlockIndex]?.lineIndex === index;
                const isExecuted = blocks.some(
                  (block, blockIndex) => block.lineIndex === index && blockIndex < completedCount
                );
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
            Sửa trực tiếp X/Y/Z/R/F trong từng block. G73/G72/G78 và G68/G51 là mô hình học tập, không thay thế controller. G83 Q lớn hơn 100 được quy đổi minh họa theo 0.001 mm; bù G41/G42 dùng bán kính dao mặc định 2.5 mm. PDF nguồn chưa có trong workspace để xác minh từng dòng.
          </p>
          <div
            className="mt-3 rounded-xl border border-amber-300/30 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-950 dark:bg-amber-400/5 dark:text-amber-100"
            aria-live="polite"
          >
            <p className="font-semibold">
              {activeBlock
                ? `Đang chạy dòng ${activeBlock.lineIndex + 1}: ${activeBlock.code}`
                : 'Giải thích lệnh'}
            </p>
            <p className="mt-1">{currentExplanation}</p>
          </div>
        </article>

        <article className={cardClass}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-300">
                CNC TOOLPATH VIEW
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

          <div className="mt-4 flex gap-2" role="group" aria-label="Chế độ xem mô phỏng">
            {([
              ['2d', '2D Kỹ thuật'],
              ['3d', '3D Trực quan'],
            ] as const).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                aria-pressed={viewMode === mode}
                onClick={() => {
                  if (mode === '3d') setHasOpened3D(true);
                  setViewMode(mode);
                }}
                className={`min-h-9 rounded-lg border px-3 text-xs font-semibold transition ${
                  viewMode === mode
                    ? 'border-sky-500 bg-sky-500/10 text-sky-200'
                    : 'border-slate-700 text-slate-400 hover:border-sky-400 hover:text-sky-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div
            className={`mt-3 ${viewMode === '2d' ? '' : 'hidden'} ${
              machine === 'mill' ? 'grid grid-cols-[minmax(0,1fr)_72px] items-stretch gap-2' : ''
            }`}
          >
            <SvgToolpath
              blocks={blocks}
              machine={machine}
              completedCount={completedCount}
              activeIndex={activeBlockIndex}
              currentPosition={currentPosition}
              toolName={displayTool}
              toolDiameter={toolDiameter}
            />
            {machine === 'mill' && (
              <aside
                className="flex flex-col items-center justify-between rounded-xl border border-slate-700 bg-[#06101e] px-2 py-3 text-center font-mono text-[10px] text-slate-300"
                aria-label={`Cao độ trục Z hiện tại ${formatCoordinate(currentPosition.z)} mm`}
              >
                <span className="text-sky-300">Z +20</span>
                <span className="relative my-2 flex min-h-32 w-3 flex-1 items-end overflow-hidden rounded-full bg-slate-800">
                  <span
                    className="w-full rounded-full bg-gradient-to-t from-sky-500 to-emerald-300"
                    style={{
                      height: `${Math.max(4, Math.min(100, ((20 - currentPosition.z) / 40) * 100))}%`,
                    }}
                  />
                </span>
                <span className="text-rose-300">Z −20</span>
                <span className="mt-2 text-[9px] text-amber-200">
                  {formatCoordinate(currentPosition.z)} mm
                </span>
                <span className="mt-2 text-[9px] text-slate-500">R dao 2.5</span>
              </aside>
            )}
          </div>
          {hasOpened3D && (
            <div className={`mt-3 ${viewMode === '3d' ? '' : 'hidden'}`}>
              <CncToolpath3DView
                active={viewMode === '3d'}
                machine={machine}
                blocks={blocks}
                completedCount={completedCount}
                activeIndex={activeBlockIndex}
                progress={movementProgress}
                currentPosition={currentPosition}
                toolName={displayTool}
                spindleDirection={statusBlock?.spindleDirection ?? 0}
                playbackDirection={playbackDirection}
                spindleSpeed={statusBlock?.spindle ?? null}
                feed={statusBlock?.feed ?? null}
                coolant={statusBlock?.coolant ?? false}
                isPlaying={isPlaying}
                isComplete={isComplete}
                speed={speed}
                timelineProgress={timelineProgress}
                onStop={stopSimulation}
                onStepBack={stepBack}
                onReverse={runReverse}
                onPlay={togglePlay}
                onSingleBlock={runSingleBlock}
                onSeek={seekTimeline}
                onSpeedChange={setSpeed}
              />
            </div>
          )}

          <div className={`mt-3 grid grid-cols-2 gap-2 rounded-xl border border-sky-900/70 bg-[#06101e] p-3 font-mono text-[11px] text-sky-100 sm:grid-cols-4 ${viewMode === '3d' ? 'hidden' : ''}`}>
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
            <div>
              <p className="text-[9px] uppercase text-slate-500">T · Tool</p>
              <p>{statusBlock?.tool ?? 'T0202'}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-slate-500">Coolant</p>
              <p className={statusBlock?.coolant ? 'text-emerald-300' : 'text-slate-400'}>
                {statusBlock?.coolant ? 'M08 · ON' : 'M09 · OFF'}
              </p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-slate-500">G82 · DWELL</p>
              <p>
                {activeBlock?.dwellMs
                  ? `${dwellStarted ? dwellRemaining : activeBlock.dwellMs} ms`
                  : '---'}
              </p>
            </div>
            <div className="col-span-2">
              <p className="text-[9px] uppercase text-slate-500">BLOCK / MODE</p>
              <p>
                {activeBlock ? `${activeBlock.lineIndex + 1} · ${activeBlock.kind.toUpperCase()}` : `${completedCount} / ${blocks.length}`}
              </p>
            </div>
          </div>

          <div className={`mt-3 flex flex-wrap gap-2 ${viewMode === '3d' ? 'hidden' : ''}`} aria-label="Điều khiển mô phỏng">
            <button
              type="button"
              onClick={togglePlay}
              disabled={blocks.length === 0 || (isComplete && !isPlaying)}
              className={primaryButtonClass}
            >
              {isPlaying ? '⏸ Pause' : '▶ Play'}
            </button>
            <button
              type="button"
              onClick={runSingleBlock}
              disabled={isPlaying || isComplete || blocks.length === 0}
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
              <span className="flex-1">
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
                <span className="flex justify-between font-mono text-[9px] text-slate-500">
                  <span>0.5x</span><span>1x</span><span>2x</span>
                </span>
              </span>
            </label>
          </div>

          <div className={`mt-3 flex flex-wrap gap-4 text-[10px] text-slate-500 dark:text-slate-400 ${viewMode === '3d' ? 'hidden' : ''}`}>
            <span className="inline-flex items-center gap-1.5"><i className="h-px w-5 border-t-2 border-dashed border-red-400" /> G00 · chạy nhanh</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-5 bg-sky-400" /> G01 · cắt thẳng</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-5 bg-green-400" /> G02/G03 · cung tròn</span>
            {machine === 'mill' && (
              <span className="inline-flex items-center gap-1.5">
                <i className="h-px w-5 border-t border-dashed border-slate-400" /> Biên dạng gốc · G41/G42
              </span>
            )}
            <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-amber-400" /> Mũi dao</span>
          </div>
        </article>
      </div>
    </section>
  );
}
