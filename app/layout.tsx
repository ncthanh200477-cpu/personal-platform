import type { Metadata } from 'next';
import { Be_Vietnam_Pro, JetBrains_Mono } from 'next/font/google';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';
import './globals.css';
import Navbar from '@/components/Navbar';
import { MemberAuthProvider } from '@/components/MemberAuthProvider';
import LocalizedText from '@/components/LocalizedText';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Nguyễn Công Thành | Kỹ sư Cơ khí & Portfolio Kỹ thuật',
  description: 'Hệ thống khóa học CAD/CAM, Thiết kế ngược và Nghiên cứu Vật liệu Composite.',
};

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .limit(1)
    .single();

  const brandName = profile?.full_name || 'NGUYỄN CÔNG THÀNH';

  return (
    <html
      lang="vi"
      className={`dark ${beVietnamPro.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <MemberAuthProvider>
          <Navbar brandName={brandName} />
          <div className="flex-1">{children}</div>
          <footer className="border-t border-slate-200 bg-white/90 py-8 text-xs text-slate-500 transition-colors dark:border-sky-400/15 dark:bg-[#020813]/90 dark:text-slate-400">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
              <p className="font-mono">
                © {new Date().getFullYear()} {brandName} • Mechanical Engineering Portfolio
              </p>
              <div className="flex items-center gap-6">
                <Link href="/about" className="transition hover:text-sky-700 dark:hover:text-sky-400">
                  <LocalizedText vi="Hồ sơ" en="About" />
                </Link>
                <Link href="/courses" className="transition hover:text-sky-700 dark:hover:text-sky-400">
                  <LocalizedText vi="Khóa học" en="Courses" />
                </Link>
                <Link href="/projects" className="transition hover:text-sky-700 dark:hover:text-sky-400">
                  <LocalizedText vi="Đồ án & Dự án" en="Projects & Thesis" />
                </Link>
                <Link href="/contact" className="transition hover:text-sky-700 dark:hover:text-sky-400">
                  <LocalizedText vi="Liên hệ" en="Contact" />
                </Link>
              </div>
            </div>
          </footer>
        </MemberAuthProvider>
      </body>
    </html>
  );
}