import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import AdminDashboard from '@/components/AdminDashboard';
import { isOfficialAdmin } from '@/lib/auth';
import { DEFAULT_CV_DATA, isCvProfileData } from '@/data/cv-profile';

export const revalidate = 0;

export default async function AdminPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login?next=%2Fadmin');
  if (!isOfficialAdmin(user.email)) redirect('/courses?access=admin-only');

  const [
    profileRes,
    domainsRes,
    coursesRes,
    libraryRes,
    insightsRes,
    projectsRes,
    messagesRes,
    cvProfileRes,
  ] = await Promise.all([
      supabase.from('site_profile').select('*').eq('id', 1).single(),
      supabase.from('domains').select('*').order('sort_order', { ascending: true }),
      supabase.from('courses').select('*').order('created_at', { ascending: false }),
      supabase.from('library_resources').select('*').order('created_at', { ascending: false }),
      supabase.from('insights').select('*').order('published_at', { ascending: false }),
      supabase.from('projects').select('*').order('created_at', { ascending: false }),
      supabase.from('contact_messages').select('*').order('created_at', { ascending: false }),
      supabase
        .from('cv_profile')
        .select('data_vi, data_en')
        .eq('id', 'main')
        .maybeSingle(),
    ]);
  const fallbackEmail =
    typeof profileRes.data?.contact_email === 'string' ? profileRes.data.contact_email : '';
  const cvDataVi = isCvProfileData(cvProfileRes.data?.data_vi)
    ? cvProfileRes.data.data_vi
    : { ...DEFAULT_CV_DATA.vi, email: fallbackEmail };
  const cvDataEn = isCvProfileData(cvProfileRes.data?.data_en)
    ? cvProfileRes.data.data_en
    : { ...DEFAULT_CV_DATA.en, email: fallbackEmail };

  return (
    <AdminDashboard
      userEmail={user.email || ''}
      initialProfile={profileRes.data}
      initialDomains={domainsRes.data ?? []}
      initialCourses={coursesRes.data ?? []}
      initialLibrary={libraryRes.data ?? []}
      initialInsights={insightsRes.data ?? []}
      initialProjects={projectsRes.data ?? []}
      initialMessages={messagesRes.data ?? []}
      initialCvDataVi={cvDataVi}
      initialCvDataEn={cvDataEn}
    />
  );
}