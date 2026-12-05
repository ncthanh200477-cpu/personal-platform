import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import CvProfileDocument from '@/components/CvProfileDocument';
import { DEFAULT_CV_DATA, isCvProfileData } from '@/data/cv-profile';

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
  const [{ data: cvProfile }, { data: contact }, { data: profile }] = await Promise.all([
    supabase
      .from('cv_profile')
      .select('data_vi, data_en')
      .eq('id', 'main')
      .maybeSingle(),
    supabase
      .from('site_profile')
      .select('contact_email')
      .eq('id', 1)
      .maybeSingle(),
    supabase.from('profiles').select('avatar_url').limit(1).maybeSingle(),
  ]);

  const fallbackEmail =
    typeof contact?.contact_email === 'string' ? contact.contact_email : '';
  const dataVi = isCvProfileData(cvProfile?.data_vi)
    ? cvProfile.data_vi
    : { ...DEFAULT_CV_DATA.vi, email: fallbackEmail };
  const dataEn = isCvProfileData(cvProfile?.data_en)
    ? cvProfile.data_en
    : { ...DEFAULT_CV_DATA.en, email: fallbackEmail };

  return (
    <div data-cv-print-page>
      <CvProfileDocument
        dataVi={dataVi}
        dataEn={dataEn}
        portraitUrl={profile?.avatar_url ?? null}
      />
    </div>
  );
}
