import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import CvDocument from '@/components/CvDocument';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Hồ sơ năng lực | Nguyễn Công Thành',
  description:
    'Hồ sơ năng lực kỹ sư cơ khí, chuyên môn CAD/CAM-CNC, thiết kế khuôn mẫu, nghiên cứu vật liệu composite và tự động hóa.',
};

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default async function CvPage() {
  const [{ data: contact }, { data: profile }] = await Promise.all([
    supabase
      .from('site_profile')
      .select('contact_email')
      .eq('id', 1)
      .maybeSingle(),
    supabase.from('profiles').select('avatar_url').limit(1).maybeSingle(),
  ]);

  return (
    <CvDocument
      contactEmail={contact?.contact_email ?? null}
      portraitUrl={profile?.avatar_url ?? null}
    />
  );
}
