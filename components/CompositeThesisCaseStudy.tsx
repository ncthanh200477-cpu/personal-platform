'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import {
  getServerSiteLanguageSnapshot,
  getSiteLanguageSnapshot,
  subscribeToSiteLanguage,
} from '@/lib/site-language';

const DRIVE_URL =
  'https://drive.google.com/drive/folders/1xvMjvH-UF4NpD3VouvIYv-f5doQA5OQ3?usp=sharing';

const SUMMARY = {
  vi: [
    {
      label: 'Mục tiêu nghiên cứu',
      text: 'Khảo sát ảnh hưởng của số lớp sợi carbon 3K 240 g, chiều dày mẫu và tỷ lệ nhựa epoxy RB-02 đến cơ tính composite.',
      icon: 'target',
    },
    {
      label: 'Giải pháp chế tạo',
      text: 'Thiết kế khuôn chuyên dụng, kết hợp tạo khuôn bằng in 3D; kiểm soát xếp lớp và đóng rắn để hạn chế bọt khí.',
      icon: 'mold',
    },
    {
      label: 'Thử nghiệm & đánh giá',
      text: 'Đánh giá cơ tính kéo/uốn theo tiêu chuẩn phù hợp (ISO 178 cho phép thử uốn) và khảo sát liên kết sợi–nền bằng ảnh hiển vi điện tử quét (SEM).',
      icon: 'test',
    },
    {
      label: 'Tối ưu hóa dữ liệu',
      text: 'Kết hợp Taguchi, phương pháp bề mặt đáp ứng (RSM) và mạng nơ-ron nhân tạo (ANN) để dự đoán thông số tối ưu.',
      icon: 'data',
    },
  ],
  en: [
    {
      label: 'Research objective',
      text: 'Study how the number of 3K 240 g carbon-fiber plies, specimen thickness, and RB-02 epoxy ratio affect composite properties.',
      icon: 'target',
    },
    {
      label: 'Fabrication approach',
      text: 'Design a dedicated mold, including a 3D-printed mold option; control layup and curing to reduce void formation.',
      icon: 'mold',
    },
    {
      label: 'Testing & evaluation',
      text: 'Evaluate tensile and flexural behavior using applicable standards (ISO 178 for flexural testing) and examine fiber–matrix bonding with scanning electron microscopy (SEM).',
      icon: 'test',
    },
    {
      label: 'Data optimization',
      text: 'Combine Taguchi design, response surface methodology (RSM), and artificial neural networks (ANN) to predict optimal settings.',
      icon: 'data',
    },
  ],
} as const;

const PROCESS = {
  vi: [
    {
      title: 'Thiết kế & chế tạo khuôn',
      detail: 'Mô hình hóa CAD 3D lòng khuôn, xác định dung sai và chế tạo khuôn thực nghiệm.',
      tool: 'CAD · dung sai · in 3D',
      icon: 'mold',
    },
    {
      title: 'Chế tạo mẫu composite',
      detail: 'Cắt, xếp lớp vải carbon 3K; pha RB-02 theo tỷ lệ khảo sát và đúc trong khuôn.',
      tool: 'Carbon 3K · Epoxy RB-02',
      icon: 'fiber',
    },
    {
      title: 'Thử cơ tính & soi SEM',
      detail: 'Thử kéo/uốn trên máy vạn năng, ghi nhận ứng xử cơ học và quan sát bề mặt phá hủy.',
      tool: 'ISO 178 (uốn) · UTM · SEM',
      icon: 'test',
    },
    {
      title: 'Phân tích & mô hình hóa',
      detail: 'Xử lý dữ liệu, xây dựng mô hình hồi quy và mạng dự đoán độ bền.',
      tool: 'Taguchi · RSM · ANN',
      icon: 'data',
    },
  ],
  en: [
    {
      title: 'Mold design & fabrication',
      detail: 'Model the mold cavity in 3D CAD, define tolerances, and manufacture the experimental mold.',
      tool: 'CAD · tolerances · 3D printing',
      icon: 'mold',
    },
    {
      title: 'Composite specimen fabrication',
      detail: 'Cut and lay up 3K carbon fabric, mix RB-02 at the selected ratios, and cast in the mold.',
      tool: '3K carbon · RB-02 epoxy',
      icon: 'fiber',
    },
    {
      title: 'Mechanical testing & SEM',
      detail: 'Run tensile/flexural tests on a universal testing machine and inspect fracture surfaces.',
      tool: 'ISO 178 (flexural) · UTM · SEM',
      icon: 'test',
    },
    {
      title: 'Analysis & modeling',
      detail: 'Process experimental data, fit regression models, and develop a strength-prediction network.',
      tool: 'Taguchi · RSM · ANN',
      icon: 'data',
    },
  ],
} as const;

const EVIDENCE = {
  vi: [
    { title: 'Slide bảo vệ & tóm tắt', detail: 'Dành cho nhà tuyển dụng xem nhanh', icon: 'slides' },
    { title: 'Clip giới thiệu thực nghiệm', detail: 'Quy trình chế tạo và thử nghiệm', icon: 'video' },
    { title: 'Bài báo khoa học', detail: 'Research paper & bản thảo liên quan', icon: 'paper' },
    { title: 'Hồ sơ kỹ thuật & dữ liệu gốc', detail: 'Thư mục Google Drive tổng hợp', icon: 'folder' },
  ],
  en: [
    { title: 'Defense slides & executive summary', detail: 'A quick overview for recruiters', icon: 'slides' },
    { title: 'Experimental introduction video', detail: 'Fabrication and testing workflow', icon: 'video' },
    { title: 'Research paper', detail: 'Paper and related manuscript materials', icon: 'paper' },
    { title: 'Technical files & raw data', detail: 'Complete Google Drive repository', icon: 'folder' },
  ],
} as const;

function Icon({ name, className = 'h-5 w-5' }: { name: string; className?: string }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  const paths: Record<string, React.ReactNode> = {
    target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 2v3m10 7h-3M12 22v-3M2 12h3" /></>,
    mold: <><path d="M4 5h16v14H4z" /><path d="M8 5v4h8V5M8 19v-4h8v4" /><path d="M10 9v6m4-6v6" /></>,
    test: <><path d="M8 3h8m-6 0v6l-4.5 8.2A2.5 2.5 0 0 0 7.7 21h8.6a2.5 2.5 0 0 0 2.2-3.8L14 9V3" /><path d="M8 15h8" /></>,
    data: <><path d="M4 19V5m0 14h16" /><path d="m7 15 3-4 3 2 5-7" /><circle cx="7" cy="15" r="1" /><circle cx="10" cy="11" r="1" /><circle cx="13" cy="13" r="1" /></>,
    fiber: <><path d="M4 5c4 0 4 14 8 14s4-14 8-14M4 12c4 0 4-7 8-7s4 7 8 7M4 19c4 0 4-7 8-7s4 7 8 7" /></>,
    slides: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8m-4-4v4m-5-9 3-3 2 2 3-4" /></>,
    video: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m10 9 5 3-5 3z" /></>,
    paper: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v5h5M9 12h6m-6 4h6" /></>,
    folder: <><path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M3 9h18" /></>,
  };

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...common}>
      {paths[name] ?? paths.target}
    </svg>
  );
}

export default function CompositeThesisCaseStudy() {
  const language = useSyncExternalStore(
    subscribeToSiteLanguage,
    getSiteLanguageSnapshot,
    getServerSiteLanguageSnapshot
  );
  const summary = SUMMARY[language];
  const process = PROCESS[language];
  const evidence = EVIDENCE[language];
  const isEnglish = language === 'en';

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#06101e] dark:text-slate-100">
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 lg:pt-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-300"
        >
          <span aria-hidden="true">←</span>
          {isEnglish ? 'Back to portfolio' : 'Quay lại trang chủ'}
        </Link>

        <section className="relative mt-6 overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0A192F] sm:p-10 lg:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-[42%] opacity-80 lg:block"
            style={{
              backgroundImage:
                'radial-gradient(ellipse at 70% 40%, rgba(14,165,233,.17), transparent 58%), repeating-linear-gradient(135deg, transparent 0 11px, rgba(14,165,233,.09) 11px 12px)',
              maskImage: 'linear-gradient(to left, black, transparent)',
            }}
          />
          <div className="relative grid items-center gap-10 lg:grid-cols-[1.4fr_.6fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-700 dark:border-sky-400/20 dark:bg-sky-400/10 dark:text-sky-300">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                {isEnglish ? 'Graduation thesis · Materials R&D' : 'Đồ án tốt nghiệp · R&D vật liệu'}
              </p>
              <h1 className="mt-5 max-w-4xl text-3xl font-bold leading-tight tracking-tight text-slate-950 dark:text-white sm:text-4xl lg:text-[2.7rem]">
                {isEnglish
                  ? 'Fabrication and Mechanical Characterization of Carbon/Epoxy Composite Specimens via Mold Casting'
                  : 'Nghiên cứu chế tạo mẫu thử Composite Carbon/Epoxy bằng phương pháp đúc trong khuôn'}
              </h1>
              <p className="mt-5 max-w-3xl text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
                {isEnglish
                  ? 'A process-focused study connecting mold design, composite fabrication, mechanical testing, microscopy, and data-driven parameter optimization.'
                  : 'Nghiên cứu kết nối thiết kế khuôn, chế tạo composite, thử nghiệm cơ tính, phân tích vi cấu trúc và tối ưu thông số dựa trên dữ liệu.'}
              </p>
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-200 pt-5 text-xs leading-relaxed text-slate-500 dark:border-slate-700 dark:text-slate-400 sm:text-sm">
                <span>{isEnglish ? 'Faculty of Mechanical Engineering · HCMUTE' : 'Khoa Cơ khí · ĐH Sư phạm Kỹ thuật TP.HCM'}</span>
                <span>03/2026 – 08/2026</span>
                <span>{isEnglish ? 'Supervisor: MSc. Huynh Do Song Toan' : 'GVHD: ThS. Huỳnh Đỗ Song Toàn'}</span>
              </div>
            </div>
            <div aria-hidden="true" className="relative mx-auto hidden aspect-square w-full max-w-[250px] items-center justify-center lg:flex">
              <div className="absolute inset-3 rotate-12 rounded-[2rem] border border-sky-300/60 bg-gradient-to-br from-sky-100/70 to-slate-100/40 dark:from-sky-400/10 dark:to-slate-800/30" />
              <div className="absolute inset-8 -rotate-6 rounded-[1.6rem] border border-slate-300/80 dark:border-slate-600/80" />
              <div className="relative flex h-32 w-32 items-center justify-center rounded-full border border-sky-300 bg-white/80 shadow-xl shadow-sky-900/10 dark:border-sky-400/40 dark:bg-[#0A192F]/80">
                <div className="absolute h-24 w-24 rounded-full border border-dashed border-sky-400/60" />
                <div className="h-16 w-16 rotate-45 rounded-lg border-2 border-sky-600 bg-gradient-to-br from-slate-100 to-slate-300 shadow-lg dark:from-slate-400 dark:to-slate-700" />
                <span className="absolute -bottom-5 rounded bg-slate-950 px-2 py-1 font-mono text-[10px] tracking-wider text-white">CFRP / EPOXY</span>
              </div>
              <span className="absolute right-0 top-5 font-mono text-[10px] text-sky-700 dark:text-sky-300">3K · 240 g/m²</span>
              <span className="absolute bottom-7 left-0 font-mono text-[10px] text-slate-500 dark:text-slate-400">MOLD CASTING</span>
            </div>
          </div>
        </section>

        <section className="mt-10" aria-labelledby="thesis-summary-title">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
                {isEnglish ? '30-second overview' : 'Tóm tắt 30 giây'}
              </p>
              <h2 id="thesis-summary-title" className="mt-1 text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                {isEnglish ? 'Research at a glance' : 'Giá trị nghiên cứu'}
              </h2>
            </div>
            <span className="hidden font-mono text-xs text-slate-400 sm:block">01 / 03</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {summary.map((item, index) => (
              <article
                key={item.label}
                className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-lg hover:shadow-sky-900/5 dark:border-slate-800 dark:bg-[#0A192F] dark:hover:border-sky-400/50 sm:p-6"
              >
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300">
                    <Icon name={item.icon} />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] tracking-widest text-slate-400">0{index + 1}</p>
                    <h3 className="mt-1 font-semibold text-slate-900 dark:text-white">{item.label}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{item.text}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-14" aria-labelledby="thesis-process-title">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
                {isEnglish ? 'From design to prediction' : 'Từ thiết kế đến dự đoán'}
              </p>
              <h2 id="thesis-process-title" className="mt-1 text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                {isEnglish ? 'Four-stage R&D workflow' : 'Quy trình R&D 4 giai đoạn'}
              </h2>
            </div>
            <span className="hidden font-mono text-xs text-slate-400 sm:block">02 / 03</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {process.map((step, index) => (
              <article
                key={step.title}
                className="relative rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0A192F] sm:p-6"
              >
                {index < process.length - 1 && (
                  <span aria-hidden="true" className="absolute -right-2 top-10 z-10 hidden h-px w-4 bg-sky-400 xl:block" />
                )}
                <div className="flex items-center justify-between">
                  <span className="font-mono text-2xl font-bold text-sky-600/80 dark:text-sky-300/80">0{index + 1}</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-sky-700 dark:border-slate-700 dark:text-sky-300">
                    <Icon name={step.icon} />
                  </span>
                </div>
                <h3 className="mt-5 text-base font-semibold leading-snug text-slate-900 dark:text-white">{step.title}</h3>
                <p className="mt-2 min-h-[4.5rem] text-sm leading-6 text-slate-600 dark:text-slate-300">{step.detail}</p>
                <p className="mt-5 border-t border-slate-200 pt-3 font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  {step.tool}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-14 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0A192F] sm:p-8" aria-labelledby="thesis-evidence-title">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
                {isEnglish ? 'Evidence in one click' : 'Minh chứng chỉ với một chạm'}
              </p>
              <h2 id="thesis-evidence-title" className="mt-1 text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                {isEnglish ? 'Research materials' : 'Kho hồ sơ nghiên cứu'}
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-400">03 / 03</span>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {evidence.map((item) => (
              <a
                key={item.title}
                href={DRIVE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-sky-300 hover:bg-sky-50/70 dark:border-slate-700 dark:hover:border-sky-400/50 dark:hover:bg-sky-400/5 sm:p-5"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition group-hover:bg-sky-100 group-hover:text-sky-700 dark:bg-slate-800 dark:text-slate-200 dark:group-hover:bg-sky-400/10 dark:group-hover:text-sky-300">
                  <Icon name={item.icon} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-slate-900 dark:text-white">{item.title}</span>
                  <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{item.detail}</span>
                </span>
                <span aria-hidden="true" className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-600">↗</span>
              </a>
            ))}
          </div>
          <div className="mt-5 flex flex-col gap-3 border-t border-slate-200 pt-5 text-xs leading-relaxed text-slate-500 dark:border-slate-700 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <p>{isEnglish ? 'All evidence links open the shared Google Drive folder.' : 'Các nút minh chứng mở thư mục Google Drive được chia sẻ.'}</p>
            <a href={DRIVE_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-sky-700 hover:underline dark:text-sky-300">
              {isEnglish ? 'Open complete project archive' : 'Mở toàn bộ kho hồ sơ'} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
