import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';
import PortraitFrame from '@/components/PortraitFrame';
import PracticeRoomCards from '@/components/PracticeRoomCards';

export const dynamic = 'force-dynamic';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const milestones = [
  { value: '4+ NĂM', label: 'KINH NGHIỆM CAD/CAM & CNC' },
  { value: 'GIẢI NHÌ', label: 'TỰ ĐỘNG HÓA MTA 2025' },
  { value: '50+ NHÓM', label: 'TRỢ GIẢNG & NGHIÊN CỨU SPKT' },
  { value: 'ISO 178', label: 'TỐI ƯU VẬT LIỆU COMPOSITE' },
];

export default async function HomePage() {
  const profileRes = await supabase.from('profiles').select('*').limit(1).single();

  const profile = profileRes.data;

  return (
    <main className="min-h-screen text-slate-100">
      <section className="relative isolate mx-auto max-w-6xl overflow-hidden px-4 py-16 sm:px-6 md:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(125, 211, 252, 0.9) 1px, transparent 1px), linear-gradient(to bottom, rgba(125, 211, 252, 0.9) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute right-8 top-8 z-0 hidden h-16 w-16 text-sky-300/40 md:block"
          viewBox="0 0 64 64"
          fill="none"
        >
          <path d="M12 52V14M12 52H51M12 52L34 30" stroke="currentColor" strokeWidth="1" />
          <path d="M9 18L12 12L15 18M47 49L53 52L47 55M31 30H37V36" stroke="currentColor" strokeWidth="1" />
          <text x="7" y="9" fill="currentColor" fontSize="7">Y</text>
          <text x="54" y="55" fill="currentColor" fontSize="7">X</text>
          <text x="37" y="29" fill="currentColor" fontSize="7">Z</text>
        </svg>

        <div className="relative z-10">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-sky-400">
                Personal Knowledge Platform
              </p>
              <h1 className="mt-4 text-3xl font-bold leading-[1.2] tracking-tight text-white sm:text-4xl xl:text-[46px] xl:whitespace-nowrap">
                {profile?.full_name || 'NGUYỄN CÔNG THÀNH'}
              </h1>
              <p className="mt-4 text-lg font-medium text-sky-600 sm:text-xl dark:text-sky-400">
                {profile?.headline || 'Kỹ sư Cơ khí • Thiết kế Khuôn mẫu, Lập trình CAD/CAM & Nghiên cứu Vật liệu Composite'}
              </p>

              {profile?.philosophy_quote && (
                <blockquote className="mt-6 max-w-2xl border-l-2 border-sky-400 pl-4 text-base leading-relaxed text-slate-200">
                  {profile.philosophy_quote}
                </blockquote>
              )}

              <p className="mt-6 max-w-2xl line-clamp-3 text-sm leading-relaxed text-slate-400 sm:text-base">
                {profile?.short_bio ||
                  'Nền tảng quản trị tri thức cá nhân, hệ thống khóa học chuyên sâu, thư viện tài liệu và các dự án ứng dụng thực tế.'}
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:gap-4">
                <Link
                  href="/roadmap"
                  className="w-full rounded-lg bg-sky-500 px-6 py-3 text-center text-sm font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:bg-sky-400 sm:w-auto"
                >
                  Khám phá Lộ trình Học tập
                </Link>
                <Link
                  href="/about"
                  className="w-full rounded-lg border border-sky-400/30 bg-[#061A38]/70 px-6 py-3 text-center text-sm font-semibold text-slate-200 transition hover:border-sky-400 hover:text-white sm:w-auto"
                >
                  Hồ sơ Chuyên môn
                </Link>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-5">
              <PortraitFrame
                imageUrl={profile?.avatar_url}
                altText={profile?.full_name || 'Nguyễn Công Thành'}
                frameStyle="tech-hud"
              />
            </div>
          </div>

          <div className="mt-16 grid grid-cols-2 gap-x-5 gap-y-8 border-t border-sky-400/15 pt-8 sm:mt-20 sm:gap-6 sm:pt-10 md:grid-cols-4">
            {milestones.map(({ value, label }) => (
              <div key={value} className="min-w-0">
                <p className="text-xl font-bold tracking-tight text-white sm:text-2xl">{value}</p>
                <p className="mt-2 font-mono text-[10px] leading-relaxed uppercase tracking-wider text-slate-400 sm:text-[11px]">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20">
        <PracticeRoomCards />
      </div>
    </main>
  );
}