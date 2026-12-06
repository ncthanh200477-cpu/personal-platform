import type { Metadata } from 'next';
import CncOperationLab from '@/components/CncOperationLab';

export const metadata: Metadata = {
  title: 'Phòng Lab Lập trình & Vận hành CNC | Fanuc 21M',
  description:
    'Phòng thực hành tương tác về lập trình tiện/phay và vận hành máy CNC Fanuc 21M, có checklist, mô phỏng và bài sát hạch.',
};

export default function CncOperationLabPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#06101e] dark:text-slate-100">
      <CncOperationLab />
    </main>
  );
}
