import type { Metadata } from 'next';
import EnglishLab from '@/components/EnglishLab';

export const metadata: Metadata = {
  title: 'English Lab | Nguyễn Công Thành',
  description:
    'Không gian học tiếng Anh tương tác: hội thoại du lịch, nhà hàng, luyện nghe nhại, chép từ và trò chơi phản xạ.',
};

export default function EnglishLabPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#06101e] dark:text-slate-100">
      <EnglishLab />
    </main>
  );
}
