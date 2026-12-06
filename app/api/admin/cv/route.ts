import { NextResponse } from 'next/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { isCvProfileData } from '@/data/cv-profile';
import {
  CvTranslationError,
  translateCvProfileToEnglish,
} from '@/lib/cv-translation';
import { isOfficialAdmin } from '@/lib/auth';
import { createClient as createServerClient } from '@/utils/supabase/server';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Yêu cầu không hợp lệ.' }, { status: 403 });
  }

  const sessionClient = await createServerClient();
  const {
    data: { user },
    error: authError,
  } = await sessionClient.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: 'Vui lòng đăng nhập để lưu hồ sơ.' },
      { status: 401 }
    );
  }
  if (!isOfficialAdmin(user.email)) {
    return NextResponse.json({ error: 'Bạn không có quyền cập nhật CV.' }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu gửi lên không phải JSON hợp lệ.' }, { status: 400 });
  }

  if (!isRecord(payload) || !isCvProfileData(payload.data_vi)) {
    return NextResponse.json({ error: 'Dữ liệu CV không hợp lệ.' }, { status: 400 });
  }

  if (payload.action === 'translate') {
    let dataEn: ReturnType<typeof translateCvProfileToEnglish>;
    try {
      dataEn = translateCvProfileToEnglish(payload.data_vi);
    } catch (error) {
      if (!(error instanceof CvTranslationError)) throw error;
      return NextResponse.json({ error: error.message }, { status: 422 });
    }

    return NextResponse.json({
      success: true,
      data_en: dataEn,
    });
  }

  if (
    (payload.action !== undefined && payload.action !== 'save') ||
    (payload.autoSyncEnglish !== undefined && typeof payload.autoSyncEnglish !== 'boolean')
  ) {
    return NextResponse.json({ error: 'Yêu cầu lưu CV không hợp lệ.' }, { status: 400 });
  }

  let dataEn = payload.data_en;
  if (payload.autoSyncEnglish) {
    try {
      dataEn = translateCvProfileToEnglish(payload.data_vi);
    } catch (error) {
      if (!(error instanceof CvTranslationError)) throw error;
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
  }
  if (!isCvProfileData(dataEn)) {
    return NextResponse.json({ error: 'Dữ liệu CV tiếng Anh không hợp lệ.' }, { status: 400 });
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    return NextResponse.json(
      { error: 'Máy chủ chưa cấu hình SUPABASE_SERVICE_ROLE_KEY.' },
      { status: 503 }
    );
  }

  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceRoleKey,
    {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    }
  );
  const { error } = await supabase.from('cv_profile').upsert(
    {
      id: 'main',
      data_vi: payload.data_vi,
      data_en: dataEn,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );

  if (error) {
    return NextResponse.json(
      { error: `Không thể lưu CV: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, data_en: dataEn });
}
