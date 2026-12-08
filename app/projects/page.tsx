import Link from 'next/link';
import { getProjectsData } from '@/lib/queries/public';
import LocalizedText from '@/components/LocalizedText';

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
            <LocalizedText vi="Dự án Thực tế & Case Studies" en="Projects & Case Studies" />
          </h1>
          <p className="mt-3 max-w-2xl text-slate-300">
            <LocalizedText
              vi="Hồ sơ phân tích bài toán kỹ thuật, phương pháp luận triển khai, kết quả thực nghiệm và mô hình 3D trực quan."
              en="Case studies covering engineering problems, methods, experimental results, and interactive 3D models."
            />
          </p>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#112240] p-10 text-center text-slate-400">
            <LocalizedText
              vi="Chưa có dự án nào được xuất bản. Thêm dự án mới tại mục Dự án & 3D trong trang /admin."
              en="No projects have been published yet. Add projects from the Projects & 3D section in /admin."
            />
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-2">
            {projects.map((project: any) => (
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
        )}
      </div>
    </main>
  );
}