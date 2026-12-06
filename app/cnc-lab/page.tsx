import type { Metadata } from 'next';
import CncLabOverview from '@/components/CncLabOverview';

export const metadata: Metadata = {
  title: 'CNC & Mastercam Interactive Lab | Nguyễn Công Thành',
  description:
    'Cổng tổng quan ngành CNC và Mastercam: quy trình CAD/CAM, lập trình Fanuc và các phòng lab tương tác.',
};

export default function CncLabPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#06101e] dark:text-slate-100">
      <CncLabOverview />
    </main>
  );
}
