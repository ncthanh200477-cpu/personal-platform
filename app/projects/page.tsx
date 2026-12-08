import Link from 'next/link';
import { getProjectsData } from '@/lib/queries/public';
import LocalizedText from '@/components/LocalizedText';
import type { ProjectItem } from '@/types/database';

type ProjectWithDomain = ProjectItem & {
  domains: { name: string } | null;
};

export const dynamic = 'force-dynamic';

export default async function ProjectsPage() {
  const { projects } = await getProjectsData();

  return (
    <main className="min-h-screen bg-[#0A192F] text-slate-100">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-12 border-b border-slate-800 pb-8">
          <p className="font-mono text-xs uppercase tracking-widest text-amber-400">
            <LocalizedText vi="Hồ sơ Dự án & Nghiên cứu" en="Engineering & Research Portfolio" />
          </p>
          <h1 className="mt-3 text-4xl font-bold text-white">
            <LocalizedText vi="Đồ án & Dự án" en="Projects & Thesis" />
          </h1>
          <p className="mt-3 max-w-2xl text-slate-300">
            <LocalizedText
              vi="Hồ sơ phân tích bài toán kỹ thuật, phương pháp luận triển khai, kết quả thực nghiệm và mô hình 3D trực quan."
              en="Case studies covering engineering problems, methods, experimental results, and interactive 3D models."
            />
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <Link
            href="/projects/composite-thesis"
            className="group flex min-h-72 flex-col justify-between rounded-xl border border-amber-400/30 bg-gradient-to-br from-[#112240] via-[#102b4e] to-[#0b1c34] p-6 transition hover:border-amber-400/70"
          >
            <div>
              <span className="inline-flex rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-amber-300">
                <LocalizedText vi="Đồ án tốt nghiệp" en="Graduation thesis" />
              </span>
              <h2 className="mt-4 text-2xl font-bold leading-snug text-white transition group-hover:text-amber-300">
                <LocalizedText
                  vi="Composite Carbon/Epoxy · Đồ án tốt nghiệp"
                  en="Carbon/Epoxy Composite · Graduation Thesis"
                />
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                <LocalizedText
                  vi="Từ thiết kế khuôn và chế tạo mẫu đến thử nghiệm cơ tính, SEM và tối ưu hóa quy trình bằng Taguchi, RSM, ANN."
                  en="From mold design and specimen fabrication to mechanical testing, SEM, and process optimization with Taguchi, RSM, and ANN."
                />
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {['3K Carbon Fiber', 'Epoxy RB-02', 'ISO 178', 'Taguchi · RSM · ANN'].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-slate-600/80 bg-slate-900/40 px-2.5 py-1 font-mono text-[10px] text-slate-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <span className="mt-6 inline-flex items-center gap-2 font-mono text-xs font-bold text-amber-300">
              <LocalizedText vi="Xem Case Study" en="Explore the case study" />
              <span aria-hidden="true" className="transition group-hover:translate-x-1">→</span>
            </span>
          </Link>

          {projects.map((project: ProjectWithDomain) => (
            <Link
              key={project.id}
              href={`/projects/${project.slug}`}
              className="group overflow-hidden rounded-xl border border-slate-800 bg-[#112240] transition hover:border-amber-400/60"
            >
              {project.cover_image_url && (
                <img
                  src={project.cover_image_url}
                  alt={project.title}
                  className="h-52 w-full object-cover"
                />
              )}
              <div className="p-6">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-amber-400">{project.domains?.name || 'Project'}</span>
                  {project.model_3d_url && (
                    <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-emerald-400">
                      <LocalizedText vi="Có mô hình 3D" en="3D model available" />
                    </span>
                  )}
                </div>
                <h2 className="mt-3 text-2xl font-bold text-white group-hover:text-amber-400">
                  {project.title}
                </h2>
                <p className="mt-3 line-clamp-3 text-sm text-slate-300">{project.summary}</p>
                <p className="mt-5 font-mono text-xs text-amber-400">
                  <LocalizedText vi="Xem phân tích chi tiết & mô hình →" en="View case study & model →" />
                </p>
              </div>
            </Link>
          ))}
        </div>

        {projects.length === 0 && (
          <div className="mt-8 rounded-xl border border-slate-800 bg-[#112240] p-6 text-center text-slate-400">
            <LocalizedText
              vi="Chưa có dự án nào khác được xuất bản. Thêm dự án mới tại mục Dự án & 3D trong trang /admin."
              en="No other projects have been published yet. Add projects from the Projects & 3D section in /admin."
            />
          </div>
        )}
      </div>
    </main>
  );
}