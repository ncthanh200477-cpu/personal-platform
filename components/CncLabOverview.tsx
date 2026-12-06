import Link from 'next/link';
import MemberAccount from '@/components/MemberAccount';

const manufacturingWorkflow = [
  {
    step: '01',
    category: 'CAD',
    title: 'Thiết kế mô hình 3D',
    description:
      'Xây dựng chi tiết và bản vẽ kỹ thuật làm cơ sở xác định kích thước, chuẩn gá và yêu cầu gia công.',
  },
  {
    step: '02',
    category: 'CAM · MASTERCAM',
    title: 'Lập trình và mô phỏng đường chạy dao',
    description:
      'Chọn chiến lược tiện/phay, thiết lập dao và phôi, kiểm tra đường chạy cũng như mô phỏng va chạm trước khi xuất chương trình.',
  },
  {
    step: '03',
    category: 'POST-PROCESSOR',
    title: 'Xuất mã NC phù hợp máy',
    description:
      'Dùng Post-Processor tương ứng với cấu hình máy và hệ điều khiển để tạo chương trình G-Code/M-Code.',
  },
  {
    step: '04',
    category: 'CNC',
    title: 'Chuẩn bị, vận hành và gia công',
    description:
      'Kiểm tra gá đặt, dao, offset và chương trình; mô phỏng/chạy kiểm tra theo quy trình an toàn trước khi gia công thực tế.',
  },
];

const fanucFeatures = [
  'Lập trình tiện và phay theo hệ điều khiển Fanuc',
  'Quy trình vận hành máy CNC theo từng bước',
  'Mô phỏng đường chạy dao tương tác 2D/3D',
  'Bài kiểm tra sát hạch và lưu tiến độ học tập',
];

export default function CncLabOverview() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 text-slate-900 dark:text-slate-100 sm:px-6 sm:py-12">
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
              href="/courses"
              className="font-mono text-xs text-sky-700 transition hover:text-sky-900 dark:text-sky-300 dark:hover:text-white"
            >
              ← Khóa học &amp; Lộ trình
            </Link>
            <MemberAccount nextPath="/cnc-lab" />
          </div>
          <p className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-sky-700 dark:text-sky-300">
            CNC · MASTERCAM · CAD/CAM
          </p>
          <h1 className="mt-3 max-w-4xl text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl lg:text-5xl">
            CNC &amp; Mastercam Interactive Lab
          </h1>
          <p className="mt-4 max-w-3xl leading-relaxed text-slate-600 dark:text-slate-300">
            Cổng tổng quan chuyên ngành gia công CNC và lập trình CAM, kết nối kiến thức quy trình
            sản xuất với các phòng học tương tác về tiện, phay và vận hành máy.
          </p>
          <div className="mt-6 flex flex-wrap gap-2 font-mono text-[10px] text-slate-600 dark:text-slate-300 sm:text-[11px]">
            {['CAD → CAM → NC', 'CNC TIỆN', 'CNC PHAY', 'MASTERCAM 2D/3D'].map((item) => (
              <span
                key={item}
                className="rounded-full border border-slate-300 bg-white/80 px-3 py-1 dark:border-slate-700 dark:bg-slate-900/60"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </header>

      <section className="mt-10 sm:mt-14" aria-labelledby="cnc-overview-heading">
        <div className="mb-5">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
            PHẦN 1 · TỔNG QUAN CÔNG NGHỆ
          </p>
          <h2
            id="cnc-overview-heading"
            className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl"
          >
            CNC chính xác trong quy trình CAD/CAM
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Gia công điều khiển số CNC thực hiện các nguyên công tiện và phay chính xác theo chương
            trình. Mastercam hỗ trợ chuyển thiết kế thành đường chạy dao có thể kiểm tra và xuất mã
            phù hợp với máy.
          </p>
        </div>

        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {manufacturingWorkflow.map((item) => (
            <li
              key={item.step}
              className="relative rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0A192F]"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-2xl font-bold text-sky-600 dark:text-sky-300">
                  {item.step}
                </span>
                <span className="rounded-full bg-sky-50 px-2.5 py-1 font-mono text-[10px] text-sky-800 dark:bg-sky-400/10 dark:text-sky-200">
                  {item.category}
                </span>
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {item.description}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-4 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-sm leading-relaxed text-sky-950 dark:border-sky-900/70 dark:bg-sky-400/5 dark:text-sky-100">
          Post-Processor là cầu nối giữa chương trình CAM và hệ điều khiển cụ thể; cần xác nhận
          đúng máy, dao, gá đặt và quy trình kiểm tra trước khi vận hành thực tế.
        </p>
      </section>

      <section className="mt-10 sm:mt-14" aria-labelledby="cnc-labs-heading">
        <div className="mb-5">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
            PHẦN 2 · PHÒNG LAB &amp; HỌC PHẦN
          </p>
          <h2
            id="cnc-labs-heading"
            className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl"
          >
            Chọn nội dung học tập
          </h2>
        </div>

        <div className="grid items-stretch gap-4 lg:grid-cols-2">
          <Link
            href="/cnc-operation-lab"
            className="group flex flex-col rounded-2xl border border-sky-300 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-500 hover:shadow-lg dark:border-sky-800 dark:bg-[#0A192F] dark:hover:border-sky-500 sm:p-7"
          >
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 font-mono text-[10px] font-semibold text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              PHÒNG LAB NỔI BẬT · SẴN SÀNG
            </span>
            <h3 className="mt-4 text-xl font-bold text-slate-900 transition group-hover:text-sky-700 dark:text-white dark:group-hover:text-sky-300">
              Lập trình &amp; Vận hành CNC · Hệ điều khiển Fanuc 21M
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Thực hành lập trình tiện/phay, quy trình vận hành máy và kiểm tra kiến thức theo
              nội dung học phần.
            </p>
            <ul className="mt-5 grid gap-2 text-sm text-slate-700 dark:text-slate-300">
              {fanucFeatures.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <span aria-hidden="true" className="mt-0.5 text-sky-600 dark:text-sky-300">✓</span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-sky-700 dark:text-sky-300">
              Vào phòng học Fanuc 21M <span aria-hidden="true" className="transition group-hover:translate-x-1">→</span>
            </span>
          </Link>

          <article className="flex flex-col rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-6 dark:border-slate-700 dark:bg-slate-900/40 sm:p-7">
            <span className="inline-flex w-fit rounded-full bg-slate-200 px-3 py-1 font-mono text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              HỌC PHẦN MỞ RỘNG · SẴN SÀNG PHÁT TRIỂN
            </span>
            <h3 className="mt-4 text-xl font-bold text-slate-800 dark:text-slate-100">
              Lập trình CAM trên Mastercam (2D/3D Milling &amp; Lathe)
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Học phần dự kiến về thiết lập phôi và dao, chiến lược gia công 2D/3D, tiện CNC,
              mô phỏng và Post-Processor.
            </p>
            <div className="mt-5 rounded-xl border border-slate-200 bg-white/80 p-4 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-[#0A192F]/70 dark:text-slate-400">
              Nội dung đang được chuẩn bị để mở rộng thành phòng thực hành riêng.
            </div>
            <span className="mt-6 inline-flex w-fit rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Sẵn sàng mở rộng sau này
            </span>
          </article>
        </div>
      </section>
    </div>
  );
}
