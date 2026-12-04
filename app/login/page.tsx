import type { Metadata } from 'next';
import Link from 'next/link';
import MemberAuthForm from '@/components/MemberAuthForm';

export const metadata: Metadata = {
  title: 'Đăng nhập học viên | Nguyễn Công Thành',
  description: 'Đăng nhập hoặc tạo tài khoản để lưu tiến độ học tập trong các phòng Lab.',
};

export default function MemberLoginPage() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-10 dark:bg-[#06101e] sm:px-6">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#0A192F] sm:p-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-sky-700 dark:text-sky-300">
          MEMBER LEARNING SPACE
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
          Đăng nhập / Tạo tài khoản
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Lưu điểm số, lịch sử luyện tập và tiếp tục học trong các phòng Lab.
        </p>
        <div className="mt-6">
          <MemberAuthForm />
        </div>
        <div className="mt-6 border-t border-slate-200 pt-4 text-center dark:border-slate-800">
          <Link href="/" className="text-sm text-slate-500 transition hover:text-sky-700 dark:text-slate-400 dark:hover:text-sky-300">
            ← Quay lại trang chủ
          </Link>
        </div>
      </section>
    </main>
  );
}
