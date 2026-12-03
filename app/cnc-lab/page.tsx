import type { Metadata } from 'next';
import CncLab from '@/components/CncLab';

export const metadata: Metadata = {
  title: 'CNC & Mastercam Interactive Lab | Nguyễn Công Thành',
  description:
    'Kho chuyên đề G-code, Mastercam 2D/3D và trò chơi luyện tập CNC miễn phí phục vụ học tập.',
};

export default function CncLabPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#06101e] dark:text-slate-100">
      <CncLab />
    </main>
  );
}
