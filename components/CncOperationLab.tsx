'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  cncOperationExam,
  holeCycles,
  latheOperationSteps,
  latheSyntax,
  millingOperationSteps,
  millingSyntax,
  subprogramExamples,
  turningCycles,
  type CncOperationStep,
} from '@/data/cnc-operation-lab';
import MemberAccount from '@/components/MemberAccount';
import LabMemberProgress, { useLabProgress } from '@/components/LabMemberProgress';
import CncToolpathSimulator, { type CncToolpathLaunch } from '@/components/CncToolpathSimulator';
import GCodeTechnicalDiagram, { type GCodeMachine } from '@/components/cnc/GCodeTechnicalDiagram';
import LocalizedText from '@/components/LocalizedText';

type LabTab = 'turning' | 'lathe-operation' | 'milling' | 'mill-operation';

const topicId = 'cnc-operation-fanuc-21m';
const tabs: {
  id: LabTab;
  index: string;
  label: string;
  labelEn: string;
  detail: string;
  detailEn: string;
}[] = [
  { id: 'turning', index: '01', label: 'Lập trình tiện', labelEn: 'Turning programming', detail: 'Fanuc nhóm C', detailEn: 'Fanuc Group C' },
  { id: 'lathe-operation', index: '02', label: 'Vận hành máy tiện', labelEn: 'Lathe operation', detail: 'Fanuc 21M / 0-T', detailEn: 'Fanuc 21M / 0-T' },
  { id: 'milling', index: '03', label: 'Lập trình phay', labelEn: 'Milling programming', detail: 'Chu trình lỗ · Subprogram', detailEn: 'Hole cycles · Subprograms' },
  { id: 'mill-operation', index: '04', label: 'Vận hành máy phay', labelEn: 'Mill operation', detail: 'Checklist · Sát hạch', detailEn: 'Checklist · Assessment' },
];

const cardClass =
  'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0A192F] sm:p-6';

const secondaryButtonClass =
  'inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-sky-500 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-sky-300';

const primaryButtonClass =
  'inline-flex min-h-11 items-center justify-center rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50';

const parameterDescriptions: Record<string, (machine: GCodeMachine, code: string) => string> = {
  X: (machine) => machine === 'lathe'
    ? 'Tọa độ theo trục X; nhiều máy tiện Fanuc lập trình X theo đường kính.'
    : 'Tọa độ theo trục X của gốc phôi đang chọn.',
  Y: () => 'Tọa độ theo trục Y của gốc phôi đang chọn.',
  Z: (machine) => machine === 'lathe'
    ? 'Tọa độ dọc trục chính; thường lấy mặt đầu phôi làm Z0.'
    : 'Tọa độ cao độ/chiều sâu của dao theo chuẩn phôi.',
  R: (machine, code) => /G81|G82|G83|G98|G99/.test(code)
    ? 'Mặt phẳng an toàn R của chu trình khoan; đặt cao hơn đồ gá.'
    : machine === 'lathe' && /G73|G77/.test(code)
      ? 'Thông số lùi dao/chu trình; ý nghĩa cụ thể phụ thuộc định dạng điều khiển.'
      : 'Bán kính cung bo hoặc cung nội suy; kiểm tra cung khả thi giữa điểm đầu và cuối.',
  C: () => 'Kích thước vát cạnh tại góc chuyển tiếp theo quy ước của hệ điều khiển.',
  P: (_machine, code) => /G82/.test(code)
    ? 'Thời gian dừng đáy; đơn vị và cách nhập phụ thuộc cấu hình điều khiển.'
    : /G73|G72/.test(code)
      ? 'Block bắt đầu của biên dạng chu trình; phải khớp số N thực tế.'
      : 'Tham số chu trình, số lần lặp hoặc số block; diễn giải theo đúng mã lệnh.',
  Q: (_machine, code) => /G83/.test(code)
    ? 'Bước nhấp/chiều sâu mỗi lần khoan; xác nhận đơn vị theo controller.'
    : 'Thông số chu trình hoặc lượng ăn dao nhỏ nhất; kiểm tra đúng định dạng máy.',
  U: () => 'Lượng thay đổi/di chuyển theo X trong tọa độ gia tăng; một số chu trình dùng U làm lượng dư X.',
  W: () => 'Lượng thay đổi/di chuyển theo Z trong tọa độ gia tăng; một số chu trình dùng W làm lượng dư Z.',
  F: (machine, code) => /G78/.test(code)
    ? 'Bước ren hoặc lượng chạy dao đồng bộ theo vòng; phải khớp bước ren yêu cầu.'
    : machine === 'lathe'
      ? 'Lượng chạy dao theo chế độ đang chọn (ví dụ mm/vòng với G95 trên cấu hình tương ứng).'
      : 'Lượng chạy dao, thường nhập theo mm/phút trên máy phay.',
  D: () => 'Số hiệu bảng bù bán kính dao phay; phải khớp offset hình học của dao.',
  H: () => 'Số hiệu bảng bù chiều dài dao; xác nhận đúng dao đang lắp.',
  S: (_machine, code) => /G96/.test(code)
    ? 'Tốc độ cắt bề mặt không đổi; cần đặt giới hạn vòng/phút.'
    : 'Tốc độ trục chính theo đơn vị và chế độ của controller.',
  I: () => 'Độ lệch tâm cung theo trục thứ nhất của mặt phẳng nội suy; kiểm tra quy ước máy.',
  J: () => 'Độ lệch tâm cung theo trục thứ hai của mặt phẳng nội suy; kiểm tra quy ước máy.',
  T: () => 'Số hiệu dao/ổ dao; trên máy tiện có thể ghép với số offset hình học.',
  M: () => 'Chức năng phụ của máy, ví dụ thay dao M6; xác nhận hành vi theo cấu hình máy.',
};

function getParameterNotes(machine: GCodeMachine, code: string) {
  return Object.entries(parameterDescriptions)
    .filter(([parameter]) => new RegExp(`(?:^|\\s)${parameter}(?=\\s|\\.\\.\\.|xx|[+-]?\\d)`, 'i').test(code))
    .map(([parameter, describe]) => ({ parameter, description: describe(machine, code.toUpperCase()) }));
}

function getPracticalNote(machine: GCodeMachine, code: string) {
  const command = code.toUpperCase();
  if (/G96/.test(command)) return 'G96 phải đi kèm giới hạn tốc độ trục chính, thường dùng G92 S... theo đúng cấu hình máy.';
  if (/G40/.test(command)) return 'Hủy bù G40 trước khi rút dao/về chuẩn; tránh hủy bù khi dao đang sát biên dạng.';
  if (/G41|G42/.test(command)) return 'Kiểm tra chiều bù và tạo đoạn vào/ra đủ dài; hủy bằng G40 trước khi rút dao.';
  if (/G00/.test(command)) return 'Chạy nhanh không kiểm soát lượng ăn dao: xác nhận vùng an toàn, đồ gá và đường chạy trước.';
  if (/G02|G03/.test(command)) return 'Xác nhận mặt phẳng, chiều cung và bán kính/điểm tâm theo đúng quy ước controller.';
  if (/G73|G72/.test(command)) return 'Kiểm tra block P–Q, lượng dư U/W và định dạng chu trình theo đúng đời điều khiển.';
  if (/G78/.test(command)) return 'Đối chiếu bước ren, chiều ren, tốc độ cố định và đồng bộ trục chính trước khi cắt.';
  if (/G83/.test(command)) return machine === 'lathe'
    ? 'Kiểm tra chiều sâu, bước nhấp Q, thoát phoi và chu trình hồi dao trước khi khoan.'
    : 'Kiểm tra chiều sâu, bước nhấp Q, mặt phẳng R và khả năng thoát phoi.';
  if (/G81|G82/.test(command)) return 'Xác nhận mặt phẳng R, chiều sâu Z và lượng chạy dao; chỉ dùng P khi chu trình yêu cầu dừng đáy.';
  if (/G84|G74/.test(command)) return 'Kiểm tra đúng taro phải/trái, bước ren và chế độ đồng bộ/đảo chiều của máy.';
  if (/G98|G99/.test(command)) return 'Mặt phẳng hồi dao phải cao hơn phôi và đồ gá; mô phỏng đường hồi trước khi chạy.';
  if (/G16|G15/.test(command)) return 'Xác nhận cách ánh xạ bán kính/góc của controller và hủy chế độ cực bằng G15 khi xong.';
  if (/G90|G91/.test(command)) return machine === 'lathe'
    ? 'Xác nhận dialect Fanuc tiện: trên một số model G90 là chu trình tiện; tránh áp dụng G90/G91 kiểu phay nếu chưa kiểm tra.'
    : 'Kiểm tra trạng thái tọa độ hiện hành; chuyển về G90/G91 có chủ đích trước block tiếp theo.';
  if (/G28/.test(command)) return 'Dùng trình tự về chuẩn an toàn theo máy; thường rút Z trước rồi mới X/Y.';
  if (/G43|G44|G49/.test(command)) return 'Kiểm tra số H và chiều bù chiều dài; hủy G49 khi quy trình yêu cầu.';
  if (/G54|G55|G56|G57|G58|G59/.test(command)) return 'Đối chiếu gốc phôi đang chọn với vị trí gá đặt và offset đã đo.';
  if (/M98|M99/.test(command)) return 'Kiểm tra số chương trình con, số lần lặp và đường trở về; M99 chỉ dùng đúng ngữ cảnh.';
  if (/M6/.test(command)) return 'Xác nhận dao và ổ dao đúng với bảng offset; vùng thay dao phải thông thoáng.';
  if (/M3|M4/.test(command)) return 'Xác nhận chiều quay, giới hạn tốc độ và kẹp chặt phôi/dao trước khi khởi động.';
  if (/G01/.test(command)) return 'Xác nhận lượng chạy dao F, tọa độ đích và lượng dư trước khi cho dao ăn vào phôi.';
  return 'Đối chiếu cú pháp với manual đúng model máy, post và đơn vị đang dùng; mô phỏng trước khi chạy thực tế.';
}

function createSimulationProgram(machine: GCodeMachine, code: string) {
  const command = code.toUpperCase();
  const sourceLabel = code.replace(/[()\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 48);
  if (machine === 'lathe') {
    const setup = [`O0901 (DEMO · ${sourceLabel})`, 'T0202', 'G21 G90 G97 S600', 'M03', 'M08'];
    const finish = ['G00 X35 Z5', 'M05', 'M09', 'M30'];
    if (/G73|G72/.test(command)) {
      return [
        ...setup,
        'G00 X42 Z2',
        'G73 U2 R1',
        'G73 P60 Q75 U0.4 W0.1 F0.2',
        'N60 G00 X34 Z0',
        'N65 G01 Z-10 F0.2',
        'N70 G01 X24 Z-10',
        'N75 G01 Z-30',
        'G72 P60 Q75',
        'G40',
        ...finish,
      ];
    }
    if (/G78/.test(command)) {
      return [...setup, 'G00 X18 Z2', 'G78 X14 Z-12 F1', ...finish];
    }
    if (/G83/.test(command)) {
      return [...setup, 'G00 X0 Z2', 'G98 G83 X0 Z-20 R2 Q5 F0.12', 'G80', ...finish];
    }
    if (/G02|G03/.test(command)) {
      const arc = /G03/.test(command) ? 'G03' : 'G02';
      return [
        ...setup,
        'G00 X30 Z2',
        'G01 X25 Z0 F0.15',
        `${arc} X20 Z-10 R8 F0.15`,
        ...finish,
      ];
    }
    if (/G90|G91/.test(command)) {
      return [
        ...setup,
        'G00 X30 Z2',
        'G91 G01 X-5 Z-10 F0.15',
        'G90 G01 X25 Z-15 F0.15',
        ...finish,
      ];
    }
    return [...setup, 'G00 X30 Z2', 'G01 X25 Z-15 F0.15', ...finish];
  }

  const setup = [`O0902 (DEMO · ${sourceLabel})`, 'G21 G90 G17 G54', 'T01 M06', 'S800 M03', 'M08'];
  const machineSetup = [`O0902 (DEMO · ${sourceLabel})`, 'G21 G90 G17 G54', 'T01 M06'];
  const finish = ['G00 Z5', 'M05', 'M09', 'M30'];
  if (/M98|M99/.test(command)) {
    return [
      ...setup,
      'G00 X0 Y0 Z5',
      'M98 P9004',
      ...finish,
      'O9004',
      'G01 Z-2 F100',
      'G01 X15 Y0',
      'G01 X15 Y15',
      'G00 Z5',
      'M99',
    ];
  }
  if (/G81|G82|G83|G84|G74|G98|G99/.test(command)) {
    const cycle = /G84/.test(command)
      ? 'G84 X10 Y10 Z-8 R2 F1'
      : /G74/.test(command)
        ? 'G74 X10 Y10 Z-8 R2 F1'
        : /G83/.test(command)
          ? 'G83 X10 Y10 Z-8 R2 Q3 F120'
          : /G82/.test(command)
            ? 'G82 X10 Y10 Z-8 R2 P300 F120'
            : 'G81 X10 Y10 Z-8 R2 F120';
    const retract = /G99/.test(command) ? 'G99' : 'G98';
    const spindle = /G74/.test(command) ? 'M04' : 'M03';
    return [
      ...machineSetup,
      `S800 ${spindle}`,
      'M08',
      'G00 X10 Y10 Z5',
      `${retract} ${cycle}`,
      'G80',
      ...finish,
    ];
  }
  if (/G41|G42/.test(command)) {
    const compensation = /G42/.test(command) ? 'G42 D01' : 'G41 D01';
    return [
      ...setup,
      'G00 X-5 Y-5 Z5',
      'G01 Z-2 F100',
      compensation,
      'G01 X0 Y0',
      'G01 X20 Y0',
      'G01 X20 Y15',
      'G40',
      ...finish,
    ];
  }
  if (/G90|G91/.test(command)) {
    return [
      ...setup,
      'G00 X0 Y0 Z5',
      'G01 Z-2 F100',
      'G91 G01 X15 Y0',
      'G01 X0 Y15',
      'G90 G00 Z5',
      'M05',
      'M09',
      'M30',
    ];
  }
  return [
    ...setup,
    'G00 X0 Y0 Z5',
    'G01 Z-2 F100',
    'G01 X15 Y0',
    'G01 X15 Y15',
    ...finish,
  ];
}

function highlightGCode(code: string) {
  return code.split(/(G\d+|M\d+|T\d+)/gi).map((part, index) => (
    /^[GMT]\d+$/i.test(part)
      ? <span key={`${part}-${index}`} className="font-bold text-orange-600 dark:text-orange-400">{part}</span>
      : <span key={`${part}-${index}`}>{part}</span>
  ));
}

function GCodeCommandCard({
  machine,
  code,
  title,
  description,
  example,
  onRunSimulation,
}: {
  machine: GCodeMachine;
  code: string;
  title: string;
  description: string;
  example?: string;
  onRunSimulation: (machine: GCodeMachine, code: string) => void;
}) {
  const commandContext = [code, example].filter(Boolean).join(' ');
  const parameters = getParameterNotes(machine, commandContext);
  const [copyMessage, setCopyMessage] = useState('');
  const codeExample = example ?? code;

  const copyExample = async () => {
    try {
      await navigator.clipboard.writeText(codeExample);
      setCopyMessage('Đã sao chép.');
    } catch (error) {
      setCopyMessage(
        error instanceof Error
          ? `Không sao chép được: ${error.message}`
          : 'Không sao chép được. Hãy chọn và sao chép mã thủ công.',
      );
    }
  };

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900/70">
      <header className="p-4 sm:p-5">
        <h4 className="text-base font-bold text-slate-900 dark:text-white">{title}</h4>
        <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Cấu trúc lệnh
        </p>
        <code className="mt-1 block break-words font-mono text-sm text-slate-800 dark:text-slate-100">
          {highlightGCode(code)}
        </code>
      </header>
      <div className="space-y-4 border-t border-slate-200 p-3 dark:border-slate-700 sm:p-4">
        <div
          className="overflow-x-auto rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-500 sm:overflow-visible"
          tabIndex={0}
          aria-label="Sơ đồ kỹ thuật, cuộn ngang trên màn hình nhỏ"
        >
          <div className="min-w-[480px] sm:min-w-0">
            <GCodeTechnicalDiagram machine={machine} code={code} />
          </div>
        </div>
        <div className="overflow-hidden rounded-lg border border-slate-700 bg-slate-900 text-slate-100">
          <div className="flex flex-col items-start justify-between gap-2 border-b border-slate-700 px-3 py-2 sm:flex-row sm:items-center">
            <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-slate-400">
              Ví dụ · FANUC
            </span>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-nowrap">
              <button
                type="button"
                onClick={copyExample}
                className="min-h-8 rounded-md border border-slate-600 px-2.5 text-[11px] font-semibold text-slate-200 transition hover:border-sky-400 hover:text-white"
              >
                Copy
              </button>
              <button
                type="button"
                onClick={() => onRunSimulation(machine, code)}
                className="min-h-8 flex-1 rounded-md bg-sky-600 px-2.5 text-[11px] font-semibold text-white transition hover:bg-sky-500 sm:flex-none"
              >
                Chạy thử trên mô phỏng 3D
              </button>
            </div>
          </div>
          <code className="block whitespace-pre-wrap break-words px-3 py-2.5 font-mono text-xs leading-relaxed text-emerald-200">
            {codeExample}
          </code>
          {copyMessage && (
            <p className="border-t border-slate-700 px-3 py-1.5 text-[10px] text-slate-300" aria-live="polite">
              {copyMessage}
            </p>
          )}
        </div>
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{description}</p>
        <div>
          <h5 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
            Tham số cần hiểu
          </h5>
          {parameters.length ? (
            <dl className="mt-2 grid gap-2 sm:grid-cols-2">
              {parameters.map(({ parameter, description: parameterDescription }) => (
                <div key={parameter} className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
                  <dt className="font-mono text-xs font-bold text-sky-800 dark:text-sky-300">{parameter}</dt>
                  <dd className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{parameterDescription}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Lệnh này không có tham số tọa độ trong cú pháp trên; kiểm tra chế độ modal và thông số phụ nếu có.
            </p>
          )}
        </div>
        <aside className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/70 dark:bg-amber-950/30">
          <h5 className="text-xs font-bold text-amber-950 dark:text-amber-200">Lưu ý khi đứng máy</h5>
          <p className="mt-1 text-xs leading-relaxed text-amber-900 dark:text-amber-100">
            {getPracticalNote(machine, code)}
          </p>
        </aside>
      </div>
    </article>
  );
}

function normalizeAnswer(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[,_+]/g, '');
}

function LatheSpeedSimulator() {
  const [mode, setMode] = useState<'constant-surface' | 'fixed-rpm'>('constant-surface');
  const [cuttingSpeed, setCuttingSpeed] = useState(180);
  const [diameter, setDiameter] = useState(30);
  const [maxRpm, setMaxRpm] = useState(2500);
  const calculatedRpm =
    diameter > 0 ? Math.round((1000 * cuttingSpeed) / (Math.PI * diameter)) : 0;
  const limitedRpm = Math.min(calculatedRpm, maxRpm);

  return (
    <article className={cardClass}>
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sky-700 dark:text-sky-300">
        INTERACTIVE · MÔ PHỎNG TỐC ĐỘ TRỤC CHÍNH
      </p>
      <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
        So sánh G96 và G97
      </h3>
      <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        Mô phỏng phép tính để học tập; không gửi lệnh đến máy CNC.
      </p>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/60 sm:p-5">
          <svg
            viewBox="0 0 420 190"
            role="img"
            aria-label="Sơ đồ tiện: phôi quay theo trục Z, dao tiếp cận theo trục X"
            className="h-auto w-full"
          >
            <defs>
              <marker id="lathe-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                <path d="M0,0 L0,6 L7,3 z" fill="#38bdf8" />
              </marker>
            </defs>
            <rect x="104" y="58" width="246" height="66" rx="8" fill="#0f2945" stroke="#38bdf8" strokeWidth="2" />
            <path d="M118 91 H318" stroke="#67e8f9" strokeWidth="2" strokeDasharray="7 6" markerEnd="url(#lathe-arrow)" />
            <path d="M72 154 H369" stroke="#38bdf8" strokeWidth="2" markerEnd="url(#lathe-arrow)" />
            <path d="M72 154 V28" stroke="#38bdf8" strokeWidth="2" markerEnd="url(#lathe-arrow)" />
            <path d="M269 153 L307 124 L333 142 Z" fill="#fbbf24" stroke="#f59e0b" strokeWidth="2" />
            <path d="M286 136 L305 112" stroke="#fb7185" strokeWidth="3" markerEnd="url(#lathe-arrow)" />
            <text x="374" y="160" fill="#bae6fd" fontSize="13">Z</text>
            <text x="56" y="27" fill="#bae6fd" fontSize="13">X</text>
            <text x="187" y="49" fill="#e0f2fe" fontSize="12">Phôi · D</text>
            <text x="300" y="176" fill="#fef3c7" fontSize="11">Dao tiện</text>
          </svg>
          <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-600 dark:text-slate-400">
            <span className="rounded-full bg-sky-100 px-2.5 py-1 text-sky-900 dark:bg-sky-400/10 dark:text-sky-200">X · đường kính</span>
            <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-cyan-900 dark:bg-cyan-400/10 dark:text-cyan-200">Z · chiều dài</span>
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">Mũi dao</span>
          </div>
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Chế độ mô phỏng
            <select
              value={mode}
              onChange={(event) => setMode(event.target.value === 'fixed-rpm' ? 'fixed-rpm' : 'constant-surface')}
              className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="constant-surface">G96 · tốc độ cắt không đổi</option>
              <option value="fixed-rpm">G97 · vòng/phút cố định</option>
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Vc · m/min
            <input
              type="number"
              min="1"
              value={cuttingSpeed}
              onChange={(event) => setCuttingSpeed(Math.max(0, Number(event.target.value) || 0))}
              className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </label>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Đường kính D · mm
            <input
              type="number"
              min="1"
              value={diameter}
              onChange={(event) => setDiameter(Math.max(0, Number(event.target.value) || 0))}
              className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </label>
          {mode === 'constant-surface' && (
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              G92 · giới hạn vòng/phút
              <input
                type="number"
                min="1"
                value={maxRpm}
                onChange={(event) => setMaxRpm(Math.max(0, Number(event.target.value) || 0))}
                className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </label>
          )}
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 dark:border-sky-900 dark:bg-sky-950/30">
            <p className="font-mono text-xs font-semibold text-sky-900 dark:text-sky-200">
              {mode === 'constant-surface'
                ? `G96 S${cuttingSpeed} · G92 S${maxRpm}`
                : `G97 S${calculatedRpm}`}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              n = {calculatedRpm} rev/min
              {mode === 'constant-surface' ? ` · sau giới hạn G92: ${limitedRpm} rev/min` : ''}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

function OperationStepper({
  title,
  steps,
  stepPrefix,
  activeIndex,
  onSelect,
  completedIds,
  onComplete,
}: {
  title: string;
  steps: CncOperationStep[];
  stepPrefix: string;
  activeIndex: number;
  onSelect: (index: number) => void;
  completedIds: Set<string>;
  onComplete: (stepId: string) => void;
}) {
  const step = steps[activeIndex];
  if (!step) return null;

  const progressId = `${stepPrefix}:${step.id}`;
  const complete = completedIds.has(progressId);

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className={cardClass}>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
          {title}
        </h3>
        <ol className="mt-4 space-y-2">
          {steps.map((item, index) => {
            const done = completedIds.has(`${stepPrefix}:${item.id}`);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelect(index)}
                  aria-current={index === activeIndex ? 'step' : undefined}
                  className={`flex min-h-11 w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
                    index === activeIndex
                      ? 'border-sky-500 bg-sky-50 font-semibold text-sky-900 dark:border-sky-500 dark:bg-sky-950/40 dark:text-sky-200'
                      : 'border-slate-200 text-slate-600 hover:border-sky-300 dark:border-slate-800 dark:text-slate-300'
                  }`}
                >
                  <span className="font-mono opacity-60">{String(index + 1).padStart(2, '0')}</span>
                  <span className="min-w-0 flex-1">{item.title}</span>
                  {done && <span aria-label="Đã hoàn thành" className="text-emerald-600 dark:text-emerald-400">✓</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </aside>

      <article className={cardClass}>
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sky-700 dark:text-sky-300">
          BƯỚC {String(activeIndex + 1).padStart(2, '0')} / {steps.length}
        </p>
        <h3 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{step.title}</h3>
        <p className="mt-3 inline-flex rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm text-sky-800 dark:bg-slate-900 dark:text-sky-200">
          {step.control}
        </p>
        <ol className="mt-5 space-y-3">
          {step.instructions.map((instruction, index) => (
            <li key={`${step.id}-${index}`} className="flex gap-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              <span className="font-mono text-sky-600 dark:text-sky-400">{index + 1}.</span>
              <span>{instruction}</span>
            </li>
          ))}
        </ol>
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
          <span className="font-semibold">Điểm kiểm tra: </span>
          {step.checkpoint}
        </div>
        <div className="mt-5 flex flex-wrap justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelect(Math.max(0, activeIndex - 1))}
            disabled={activeIndex === 0}
            className={secondaryButtonClass}
          >
            ← Bước trước
          </button>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onComplete(progressId)}
              disabled={complete}
              className={primaryButtonClass}
            >
              {complete ? 'Đã hoàn thành ✓' : 'Đánh dấu hoàn thành'}
            </button>
            <button
              type="button"
              onClick={() => onSelect(Math.min(steps.length - 1, activeIndex + 1))}
              disabled={activeIndex === steps.length - 1}
              className={secondaryButtonClass}
            >
              Bước tiếp theo →
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

export default function CncOperationLab() {
  const [activeTab, setActiveTab] = useState<LabTab>('turning');
  const [latheStepIndex, setLatheStepIndex] = useState(0);
  const [millStepIndex, setMillStepIndex] = useState(0);
  const [localCompletedIds, setLocalCompletedIds] = useState<string[]>([]);
  const [programIndex, setProgramIndex] = useState(0);
  const [programLineIndex, setProgramLineIndex] = useState<number | null>(null);
  const [examIndex, setExamIndex] = useState(0);
  const [examAnswer, setExamAnswer] = useState('');
  const [examResult, setExamResult] = useState<boolean | null>(null);
  const [examScore, setExamScore] = useState(0);
  const [simulationLaunch, setSimulationLaunch] = useState<CncToolpathLaunch | null>(null);
  const progress = useLabProgress('cnc', topicId);
  const completedIds = new Set([...progress.completedIds, ...localCompletedIds]);
  const completedTotal = completedIds.size;
  const totalExercises = latheOperationSteps.length + millingOperationSteps.length + cncOperationExam.length;
  const currentQuestion = cncOperationExam[examIndex];
  const currentProgram = subprogramExamples[programIndex];
  const programCall = currentProgram?.lines.find(({ code }) => /^M98\b/i.test(code))?.code;
  const programCallMatch = programCall?.match(/P(\d+)/i);
  const repeatCount = programCallMatch?.[1]
    ? Number.parseInt(programCallMatch[1].slice(0, -4), 10)
    : null;
  const calledProgram = programCallMatch?.[1]
    ? `O${programCallMatch[1].slice(-4)}`
    : null;
  const examComplete = examIndex >= cncOperationExam.length;

  const runSimulation = (machine: GCodeMachine, code: string) => {
    const lines = createSimulationProgram(machine, code);
    setSimulationLaunch((current) => ({
      requestId: (current?.requestId ?? 0) + 1,
      machine,
      lines,
    }));
    window.setTimeout(() => {
      document.getElementById('cnc-toolpath-simulator')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 0);
  };

  const completeStep = (progressId: string) => {
    setLocalCompletedIds((ids) => (ids.includes(progressId) ? ids : [...ids, progressId]));
    void progress.saveCompleted(progressId, Math.round((examScore / cncOperationExam.length) * 100));
  };

  const submitExamAnswer = () => {
    if (!currentQuestion || examResult !== null || !examAnswer.trim()) return;

    const correct = normalizeAnswer(examAnswer) === normalizeAnswer(currentQuestion.answer);
    const nextScore = examScore + Number(correct);
    setExamResult(correct);
    if (correct) {
      setExamScore(nextScore);
      void progress.saveCompleted(
        `exam:${currentQuestion.id}`,
        Math.round((nextScore / cncOperationExam.length) * 100)
      );
    }
  };

  const advanceExam = () => {
    if (examIndex === cncOperationExam.length - 1) {
      setExamIndex(cncOperationExam.length);
    } else {
      setExamIndex((index) => index + 1);
    }
    setExamAnswer('');
    setExamResult(null);
  };

  const restartExam = () => {
    setExamIndex(0);
    setExamAnswer('');
    setExamResult(null);
    setExamScore(0);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="relative overflow-hidden rounded-3xl border border-sky-500/20 bg-gradient-to-br from-sky-50 via-white to-cyan-50 p-6 dark:from-[#0A192F] dark:via-[#06101e] dark:to-cyan-950/30 sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #0284c7 1px, transparent 1px), linear-gradient(to bottom, #0284c7 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/cnc-lab"
              className="font-mono text-xs text-sky-700 transition hover:text-sky-900 dark:text-sky-300 dark:hover:text-white"
            >
              <LocalizedText vi="← CNC & Mastercam Interactive Lab" en="← CNC & Mastercam Interactive Lab" />
            </Link>
            <MemberAccount nextPath="/cnc-operation-lab" />
          </div>
          <p className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-sky-700 dark:text-sky-300">
            FANUC 21M / 0-T · TURNING · MILLING
          </p>
          <h1 className="mt-3 max-w-4xl text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl lg:text-5xl">
            <LocalizedText vi="Phòng Lab Lập trình & Vận hành CNC (Hệ Fanuc 21M)" en="CNC Programming & Operation Lab (Fanuc 21M)" />
          </h1>
          <p className="mt-4 max-w-3xl leading-relaxed text-slate-600 dark:text-slate-300">
            <LocalizedText
              vi="Tra cứu G-code tiện/phay, phân tích chu trình, luyện thao tác theo từng bước và làm bài sát hạch. Mọi ví dụ trên trang chỉ là mô phỏng học tập, không điều khiển máy."
              en="Explore turning/milling G-code, analyze cycles, practice step-by-step procedures, and complete an assessment. All examples are educational simulations and do not control a machine."
            />
          </p>
          <div className="mt-6 flex flex-wrap gap-2 font-mono text-[10px] text-slate-600 dark:text-slate-300 sm:text-[11px]">
            <span className="rounded-full border border-slate-300 bg-white/80 px-3 py-1 dark:border-slate-700 dark:bg-slate-900/60">
              <LocalizedText vi="4 PHÂN KHU TƯƠNG TÁC" en="4 INTERACTIVE SECTIONS" />
            </span>
            <span className="rounded-full border border-slate-300 bg-white/80 px-3 py-1 dark:border-slate-700 dark:bg-slate-900/60">
              <LocalizedText
                vi={`${latheOperationSteps.length + millingOperationSteps.length} BƯỚC THỰC HÀNH`}
                en={`${latheOperationSteps.length + millingOperationSteps.length} PRACTICE STEPS`}
              />
            </span>
            <span className="rounded-full border border-slate-300 bg-white/80 px-3 py-1 dark:border-slate-700 dark:bg-slate-900/60">
              <LocalizedText vi={`${cncOperationExam.length} CÂU SÁT HẠCH`} en={`${cncOperationExam.length} ASSESSMENT QUESTIONS`} />
            </span>
          </div>
        </div>
      </header>

      <aside className="mt-4 rounded-xl border border-amber-300/70 bg-amber-50/90 px-4 py-3 text-sm leading-relaxed text-amber-950 dark:border-amber-900/80 dark:bg-amber-950/30 dark:text-amber-100">
        <LocalizedText
          vi="An toàn trước khi vận hành: Đây là học liệu mô phỏng. Mã lệnh, số offset, hành trình, tốc độ và chu trình có thể khác theo cấu hình máy/post. Chỉ thực hành trên máy thật khi đã được huấn luyện, có che chắn và người hướng dẫn; luôn đối chiếu tài liệu máy và chạy mô phỏng/SINGLE BLOCK theo quy trình xưởng. PDF giáo trình nguồn chưa có trong workspace, nên các ví dụ O0010/O0011 và câu sát hạch hiện được dựng theo nội dung cụ thể trong yêu cầu, chưa thể đối chiếu nguyên văn với tài liệu."
          en="Safety before operation: This is training material only. Commands, offsets, travel, speeds, and cycles vary by machine and post configuration. Operate a real machine only after training, with guards and supervision; verify the machine manual and follow shop procedures for simulation and SINGLE BLOCK prove-out. The source textbook PDF is not in this workspace, so the O0010/O0011 examples and assessment questions are original examples based on the stated requirements."
        />
      </aside>

      <LabMemberProgress
        progress={progress}
        nextPath="/cnc-operation-lab"
        completedCount={completedTotal}
        totalCount={totalExercises}
      />

      <nav
        role="tablist"
        aria-label="CNC learning sections"
        className="mt-7 grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white/80 p-2 dark:border-slate-800 dark:bg-[#0A192F]/80 lg:grid-cols-4"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-16 rounded-xl px-3 py-2 text-left transition ${
              activeTab === tab.id
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <span className="block font-mono text-xs opacity-75">{tab.index}</span>
            <span className="mt-0.5 block text-sm font-semibold">
              <LocalizedText vi={tab.label} en={tab.labelEn} />
            </span>
            <span className="mt-0.5 block text-[11px] opacity-75">
              <LocalizedText vi={tab.detail} en={tab.detailEn} />
            </span>
          </button>
        ))}
      </nav>

      <section
        id="panel-turning"
        role="tabpanel"
        aria-labelledby="tab-turning"
        hidden={activeTab !== 'turning'}
        className="mt-6 space-y-5"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
            01 / FANUC GROUP C · LATHE
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            <LocalizedText vi="Lập trình Tiện CNC" en="CNC Turning Programming" />
          </h2>
        </div>

        <article className={cardClass}>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            <LocalizedText vi="Bảng tra cứu cú pháp" en="Command Reference" />
          </h3>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {latheSyntax.map((item) => (
              <GCodeCommandCard
                key={item.code}
                machine="lathe"
                code={item.code}
                title={item.title}
                description={item.detail}
                example={item.example}
                onRunSimulation={runSimulation}
              />
            ))}
          </div>
        </article>

        <LatheSpeedSimulator />

        <div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            <LocalizedText vi="Giải thích chu trình theo từng dòng" en="Cycle Walkthrough, Block by Block" />
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            <LocalizedText
              vi="Dùng mũi tên để mở block và diễn giải. Các dấu ... là thông số cần xác định theo bản vẽ và controller."
              en="Expand a cycle to inspect its blocks. Ellipses indicate values that must be determined from the drawing and controller."
            />
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {turningCycles.map((cycle) => (
            <details key={cycle.id} className={cardClass}>
              <summary className="cursor-pointer list-none text-base font-bold text-slate-900 marker:hidden dark:text-white">
                <span className="flex items-center justify-between gap-3">
                  {cycle.title}
                  <span aria-hidden="true" className="font-mono text-sky-600 dark:text-sky-400">+</span>
                </span>
              </summary>
              <ol className="mt-4 grid gap-4 lg:grid-cols-2">
                {cycle.lines.map((line, index) => (
                  <li key={`${cycle.id}-${index}`}>
                    <GCodeCommandCard
                      machine="lathe"
                      code={line.code}
                      title={`${cycle.title} · block ${index + 1}`}
                      description={line.explanation}
                      example={line.code}
                      onRunSimulation={runSimulation}
                    />
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </div>
      </section>

      <section
        id="panel-lathe-operation"
        role="tabpanel"
        aria-labelledby="tab-lathe-operation"
        hidden={activeTab !== 'lathe-operation'}
        className="mt-6 space-y-5"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
            02 / FANUC 21M · 0-T
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            <LocalizedText vi="Vận hành Máy Tiện CNC" en="CNC Lathe Operation" />
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            <LocalizedText vi="Chọn từng bước, đọc thao tác và điểm kiểm tra; đánh dấu hoàn thành để lưu tiến độ cá nhân." en="Select a step to review the procedure and checkpoints; mark it complete to save your progress." />
          </p>
        </div>
        <OperationStepper
          title="8 bước vận hành"
          steps={latheOperationSteps}
          stepPrefix="lathe-step"
          activeIndex={latheStepIndex}
          onSelect={setLatheStepIndex}
          completedIds={completedIds}
          onComplete={completeStep}
        />
      </section>

      <section
        id="panel-milling"
        role="tabpanel"
        aria-labelledby="tab-milling"
        hidden={activeTab !== 'milling'}
        className="mt-6 space-y-5"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
            03 / MILLING · HOLE CYCLES · SUBPROGRAM
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            <LocalizedText vi="Lập trình Phay CNC" en="CNC Milling Programming" />
          </h2>
        </div>

        <article className={cardClass}>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            <LocalizedText vi="Hệ thống lệnh chuẩn" en="Command Reference" />
          </h3>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {millingSyntax.map((item) => (
              <GCodeCommandCard
                key={item.code}
                machine="mill"
                code={item.code}
                title={item.title}
                description={item.detail}
                example={item.example}
                onRunSimulation={runSimulation}
              />
            ))}
          </div>
        </article>

        <article className={cardClass}>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            <LocalizedText vi="Chu trình gia công lỗ" en="Hole-Making Cycles" />
          </h3>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {holeCycles.map((cycle) => (
              <GCodeCommandCard
                key={cycle.code}
                machine="mill"
                code={cycle.code}
                title={cycle.title}
                description={cycle.detail}
                example={cycle.code}
                onRunSimulation={runSimulation}
              />
            ))}
          </div>
        </article>

        <article className={cardClass}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-300">
                INTERACTIVE · SUBPROGRAM PARSER
              </p>
              <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                <LocalizedText vi="Phân tích O0010 và O0011" en="O0010 and O0011 Walkthrough" />
              </h3>
            </div>
            <div className="flex gap-2">
              {subprogramExamples.map((program, index) => (
                <button
                  key={program.number}
                  type="button"
                  onClick={() => {
                    setProgramIndex(index);
                    setProgramLineIndex(null);
                  }}
                  aria-pressed={programIndex === index}
                  className={programIndex === index ? primaryButtonClass : secondaryButtonClass}
                >
                  {program.number}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
            Ví dụ dưới đây là listing mô phỏng theo các cú pháp được yêu cầu, không phải bản chép nguyên văn PDF.
            Đối chiếu giáo trình, post và cấu hình máy trước khi thực hành.
          </p>
          <h4 className="mt-4 font-semibold text-slate-900 dark:text-white">{currentProgram?.title}</h4>
          <div className="mt-3 space-y-1 rounded-xl bg-slate-950 p-3 dark:bg-black/50">
            {currentProgram?.lines.map((line, index) => (
              <button
                key={`${currentProgram.number}-${index}`}
                type="button"
                onClick={() => setProgramLineIndex(index)}
                aria-pressed={programLineIndex === index}
                className={`flex w-full items-start gap-3 rounded-md px-2 py-2 text-left font-mono text-xs transition ${
                  programLineIndex === index
                    ? 'bg-sky-900/70 text-sky-100'
                    : 'text-slate-200 hover:bg-slate-800'
                }`}
              >
                <span className="w-6 shrink-0 text-right text-slate-500">{String(index + 1).padStart(2, '0')}</span>
                <code className="whitespace-pre-wrap break-all">{line.code}</code>
              </button>
            ))}
          </div>
          <div className="mt-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-900/60">
            {programLineIndex !== null && currentProgram?.lines[programLineIndex] ? (
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                <code className="font-mono font-semibold text-sky-800 dark:text-sky-200">
                  {currentProgram.lines[programLineIndex].code}
                </code>
                <span className="mx-2 text-slate-400">→</span>
                {currentProgram.lines[programLineIndex].explanation}
              </p>
            ) : programCall && repeatCount !== null && calledProgram ? (
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                <code className="font-mono font-semibold text-sky-800 dark:text-sky-200">{programCall}</code>
                {' → '}gọi <strong>{calledProgram}</strong> lặp <strong>{repeatCount}</strong> lần.
                Bốn số cuối của P là số chương trình con; phần đứng trước là số lần lặp.
              </p>
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Chọn một block để xem diễn giải từng dòng.
              </p>
            )}
          </div>
        </article>
      </section>

      <section
        id="panel-mill-operation"
        role="tabpanel"
        aria-labelledby="tab-mill-operation"
        hidden={activeTab !== 'mill-operation'}
        className="mt-6 space-y-5"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
            04 / FANUC 21M · CHECKLIST · EXAM
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            <LocalizedText vi="Vận hành Máy Phay CNC" en="CNC Mill Operation" />
          </h2>
        </div>
        <OperationStepper
          title="10 bước thực hành"
          steps={millingOperationSteps}
          stepPrefix="mill-step"
          activeIndex={millStepIndex}
          onSelect={setMillStepIndex}
          completedIds={completedIds}
          onComplete={completeStep}
        />

        <article className={cardClass}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-300">
                PRACTICAL EXAM · 15 CÂU
              </p>
              <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                <LocalizedText vi="Bài kiểm tra sát hạch" en="Practical Assessment" />
              </h3>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 font-mono text-xs text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300">
              Điểm {examScore} / {cncOperationExam.length}
            </span>
          </div>

          {examComplete ? (
            <div className="mt-5 rounded-xl border border-sky-200 bg-sky-50 p-5 text-center dark:border-sky-900 dark:bg-sky-950/40">
              <p className="font-mono text-xs uppercase tracking-wider text-sky-700 dark:text-sky-300">HOÀN THÀNH</p>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                {examScore} / {cncOperationExam.length}
              </p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Điểm cao nhất sẽ đồng bộ vào tiến độ CNC của bạn khi đăng nhập.
              </p>
              <button type="button" onClick={restartExam} className={`${primaryButtonClass} mt-4`}>
                Làm lại bài sát hạch
              </button>
            </div>
          ) : currentQuestion ? (
            <>
              <div className="mt-5 flex items-center justify-between gap-3">
                <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  CÂU {examIndex + 1} / {cncOperationExam.length}
                </p>
                <div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-sky-500 transition-all"
                    style={{ width: `${((examIndex + 1) / cncOperationExam.length) * 100}%` }}
                  />
                </div>
              </div>
              <h4 className="mt-4 font-semibold leading-relaxed text-slate-900 dark:text-white">
                {currentQuestion.prompt}
              </h4>
              {currentQuestion.kind === 'choice' ? (
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {(currentQuestion.options ?? []).map((option, index) => {
                    const selected = examAnswer === option;
                    const correct = normalizeAnswer(option) === normalizeAnswer(currentQuestion.answer);
                    const optionClass =
                      examResult !== null && correct
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                        : examResult !== null && selected
                          ? 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
                          : selected
                            ? 'border-sky-400 bg-sky-50 text-sky-900 dark:border-sky-700 dark:bg-sky-950/40 dark:text-sky-200'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-200';
                    return (
                      <button
                        key={`${currentQuestion.id}-${index}`}
                        type="button"
                        disabled={examResult !== null}
                        onClick={() => setExamAnswer(option)}
                        aria-pressed={selected}
                        className={`flex min-h-11 items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition disabled:cursor-default ${optionClass}`}
                      >
                        <span className="font-mono text-xs opacity-60">{String.fromCharCode(65 + index)}.</span>
                        <span>{option}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <form
                  className="mt-4 flex flex-col gap-2 sm:flex-row"
                  onSubmit={(event) => {
                    event.preventDefault();
                    submitExamAnswer();
                  }}
                >
                  <label htmlFor={`cnc-exam-${currentQuestion.id}`} className="sr-only">
                    Nhập đáp án
                  </label>
                  <input
                    id={`cnc-exam-${currentQuestion.id}`}
                    type="text"
                    autoComplete="off"
                    value={examAnswer}
                    disabled={examResult !== null}
                    onChange={(event) => setExamAnswer(event.target.value)}
                    placeholder="Nhập lệnh hoặc thông số..."
                    className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 disabled:opacity-70 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <button type="submit" disabled={!examAnswer.trim() || examResult !== null} className={primaryButtonClass}>
                    Kiểm tra
                  </button>
                </form>
              )}
              {currentQuestion.kind === 'choice' && (
                <button
                  type="button"
                  onClick={submitExamAnswer}
                  disabled={!examAnswer || examResult !== null}
                  className={`${primaryButtonClass} mt-4`}
                >
                  Kiểm tra
                </button>
              )}
              {examResult !== null && (
                <div
                  role="status"
                  className={`mt-4 rounded-xl p-4 text-sm leading-relaxed ${
                    examResult
                      ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                      : 'bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200'
                  }`}
                >
                  <p className="font-semibold">
                    {examResult ? 'Chính xác!' : `Chưa chính xác. Đáp án: ${currentQuestion.answer}`}
                  </p>
                  <p className="mt-1">{currentQuestion.explanation}</p>
                </div>
              )}
              <div className="mt-5 flex justify-end">
                <button type="button" onClick={advanceExam} disabled={examResult === null} className={secondaryButtonClass}>
                  {examIndex === cncOperationExam.length - 1 ? 'Xem kết quả →' : 'Câu tiếp theo →'}
                </button>
              </div>
            </>
          ) : null}
        </article>
      </section>

      <CncToolpathSimulator
        key={simulationLaunch?.requestId ?? 0}
        launch={simulationLaunch}
      />
    </div>
  );
}
