import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';
import PortraitFrame from '@/components/PortraitFrame';
import PracticeRoomCards from '@/components/PracticeRoomCards';
import LocalizedText from '@/components/LocalizedText';

export const dynamic = 'force-dynamic';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const milestones = [
  { value: '4+ YEARS', valueVi: '4+ NĂM', label: 'CAD/CAM & CNC EXPERIENCE', labelVi: 'KINH NGHIỆM CAD/CAM & CNC' },
  { value: '2ND PLACE', valueVi: 'GIẢI NHÌ', label: 'MTA AUTOMATION 2025', labelVi: 'TỰ ĐỘNG HÓA MTA 2025' },
  { value: '50+ TEAMS', valueVi: '50+ NHÓM', label: 'HCMUTE TEACHING & RESEARCH', labelVi: 'TRỢ GIẢNG & NGHIÊN CỨU SPKT' },
  { value: 'ISO 178', valueVi: 'ISO 178', label: 'COMPOSITE OPTIMIZATION', labelVi: 'TỐI ƯU VẬT LIỆU COMPOSITE' },
];

export default async function HomePage() {
  const [profileRes, projectsRes] = await Promise.all([
    supabase.from('profiles').select('*').limit(1).single(),
    supabase
      .from('projects')
      .select('id, title, slug, summary')
      .eq('is_published', true)
      .neq('slug', 'nghien-cuu-vat-lieu-composit-0545')
      .neq('slug', 'composite-thesis')
      .order('created_at', { ascending: false })
      .limit(2),
  ]);

  const profile = profileRes.data;
  const projects = projectsRes.data ?? [];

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
                {profile?.headline || (
                  <LocalizedText
                    vi="Kỹ sư Cơ khí • Thiết kế Khuôn mẫu, Lập trình CAD/CAM & Nghiên cứu Vật liệu Composite"
                    en="Mechanical Engineer • Tooling Design, CAD/CAM & Composite Materials Research"
                  />
                )}
              </p>

              {profile?.philosophy_quote && (
                <blockquote className="mt-6 max-w-2xl border-l-2 border-sky-400 pl-4 text-base leading-relaxed text-slate-200">
                  {profile.philosophy_quote}
                </blockquote>
              )}

              <p className="mt-6 max-w-2xl line-clamp-3 text-sm leading-relaxed text-slate-400 sm:text-base">
                {profile?.short_bio ||
                  <LocalizedText
                    vi="Nền tảng tri thức cá nhân với các khóa học chuyên sâu, thư viện kỹ thuật và dự án ứng dụng thực tế."
                    en="A personal knowledge platform featuring advanced courses, a technical library, and applied engineering projects."
                  />}
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:gap-4">
                <Link
                  href="/cv"
                  className="w-full rounded-lg bg-sky-500 px-6 py-3 text-center text-sm font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:bg-sky-400 sm:w-auto"
                >
                  <LocalizedText vi="Xem CV / Hồ sơ" en="View CV / Profile" />
                </Link>
                <Link
                  href="/courses"
                  className="w-full rounded-lg border border-sky-400/30 bg-[#061A38]/70 px-6 py-3 text-center text-sm font-semibold text-slate-200 transition hover:border-sky-400 hover:text-white sm:w-auto"
                >
                  <LocalizedText vi="Phòng thực hành Lab" en="Interactive Labs" />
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
            {milestones.map(({ value, valueVi, label, labelVi }) => (
              <div key={value} className="min-w-0">
                <p className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                  <LocalizedText vi={valueVi} en={value} />
                </p>
                <p className="mt-2 font-mono text-[10px] leading-relaxed uppercase tracking-wider text-slate-400 sm:text-[11px]">
                  <LocalizedText vi={labelVi} en={label} />
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20">
        <PracticeRoomCards />
        <section className="mt-12" aria-labelledby="featured-projects-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-sky-400">
                <LocalizedText vi="Hồ sơ kỹ thuật" en="Engineering portfolio" />
              </p>
              <h2 id="featured-projects-heading" className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                <LocalizedText vi="Đồ án & Dự án" en="Projects & Thesis" />
              </h2>
            </div>
            <Link href="/projects" className="text-sm font-semibold text-sky-300 transition hover:text-sky-200">
              <LocalizedText vi="Xem tất cả →" en="View all →" />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Link
              href="/projects/composite-thesis"
              className="group flex min-h-64 flex-col justify-between rounded-2xl border border-sky-400/30 bg-gradient-to-br from-[#061A38] via-[#092752] to-[#041326] p-6 shadow-lg shadow-sky-950/20 transition hover:-translate-y-0.5 hover:border-sky-300/70 sm:p-7"
            >
              <div>
                <span className="inline-flex rounded-full border border-sky-300/25 bg-sky-300/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-sky-200">
                  <LocalizedText vi="Đồ án tốt nghiệp" en="Graduation thesis" />
                </span>
                <h3 className="mt-4 text-xl font-bold leading-snug text-white transition group-hover:text-sky-200 sm:text-2xl">
                  <LocalizedText
                    vi="Composite Carbon/Epoxy · Đồ án tốt nghiệp"
                    en="Carbon/Epoxy Composite · Graduation Thesis"
                  />
                </h3>
                <p className="mt-3 text-sm leading-6 text-slate-300">
                  <LocalizedText
                    vi="Từ thiết kế khuôn và chế tạo mẫu đến thử nghiệm cơ tính, SEM và tối ưu hóa quy trình bằng Taguchi, RSM, ANN."
                    en="From mold design and specimen fabrication to mechanical testing, SEM, and process optimization with Taguchi, RSM, and ANN."
                  />
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-sky-300">
                <LocalizedText vi="Xem Case Study" en="Explore the case study" />
                <span aria-hidden="true" className="transition group-hover:translate-x-1">→</span>
              </span>
            </Link>

            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.slug}`}
                className="group flex min-h-64 flex-col justify-between rounded-2xl border border-sky-400/20 bg-[#061A38]/65 p-6 transition hover:-translate-y-0.5 hover:border-sky-400/60 sm:p-7"
              >
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                    <LocalizedText vi="Dự án kỹ thuật" en="Engineering project" />
                  </span>
                  <h3 className="mt-4 text-xl font-bold leading-snug text-white transition group-hover:text-sky-300">
                    {project.title}
                  </h3>
                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-300">{project.summary}</p>
                </div>
                <span className="mt-6 text-sm font-semibold text-sky-300">
                  <LocalizedText vi="Xem chi tiết →" en="View details →" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}