'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import {
  isCvProfileData,
  type CvExperience,
  type CvHighlight,
  type CvProfileData,
  type CvSkillGroup,
} from '@/data/cv-profile';

interface CvProfileEditorProps {
  initialDataVi: CvProfileData;
  initialDataEn: CvProfileData;
}

type Language = 'vi' | 'en';

const inputClass =
  'mt-1.5 w-full rounded-lg border border-sky-400/25 bg-[#020813] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-xs font-medium text-sky-300">
      {label}
      {children}
    </label>
  );
}

export default function CvProfileEditor({
  initialDataVi,
  initialDataEn,
}: CvProfileEditorProps) {
  const [language, setLanguage] = useState<Language>('vi');
  const [profiles, setProfiles] = useState<Record<Language, CvProfileData>>({
    vi: initialDataVi,
    en: initialDataEn,
  });
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [autoSyncEnglish, setAutoSyncEnglish] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const profile = profiles[language];

  const updateProfile = (
    update: Partial<CvProfileData> | ((current: CvProfileData) => CvProfileData)
  ) => {
    setProfiles((current) => ({
      ...current,
      [language]:
        typeof update === 'function'
          ? update(current[language])
          : { ...current[language], ...update },
    }));
    setError('');
    setMessage('');
  };

  const updateExperience = (index: number, patch: Partial<CvExperience>) => {
    updateProfile((current) => ({
      ...current,
      experiences: current.experiences.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item
      ),
    }));
  };

  const updateSkillGroup = (index: number, patch: Partial<CvSkillGroup>) => {
    updateProfile((current) => ({
      ...current,
      skillGroups: current.skillGroups.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item
      ),
    }));
  };

  const updateHighlight = (index: number, patch: Partial<CvHighlight>) => {
    updateProfile((current) => ({
      ...current,
      highlights: current.highlights.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item
      ),
    }));
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const shouldSyncEnglish = language === 'vi' && autoSyncEnglish;
    setSaving(true);
    setError('');
    setMessage('');

    try {
      const response = await fetch('/api/admin/cv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          data_vi: profiles.vi,
          data_en: profiles.en,
          autoSyncEnglish: shouldSyncEnglish,
        }),
      });

      const result: unknown = await response.json();
      if (!response.ok) {
        const apiError =
          typeof result === 'object' &&
          result !== null &&
          'error' in result &&
          typeof result.error === 'string'
            ? result.error
            : 'Không thể lưu CV. Vui lòng thử lại.';
        throw new Error(apiError);
      }

      if (
        typeof result === 'object' &&
        result !== null &&
        'data_en' in result &&
        isCvProfileData(result.data_en)
      ) {
        const savedEnglishProfile = result.data_en;
        setProfiles((current) => ({ ...current, en: savedEnglishProfile }));
      }
      setMessage(
        shouldSyncEnglish
          ? 'Đã lưu CV tiếng Việt và đồng bộ bản English lên hệ thống.'
          : 'Đã lưu CV tiếng Việt và tiếng Anh lên hệ thống.'
      );
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Đã xảy ra lỗi khi lưu CV. Vui lòng thử lại.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTranslateEnglish = async () => {
    setTranslating(true);
    setError('');
    setMessage('');

    try {
      const response = await fetch('/api/admin/cv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'translate', data_vi: profiles.vi }),
      });
      const result: unknown = await response.json();

      if (!response.ok) {
        const apiError =
          typeof result === 'object' &&
          result !== null &&
          'error' in result &&
          typeof result.error === 'string'
            ? result.error
            : 'Không thể dịch CV. Vui lòng thử lại.';
        throw new Error(apiError);
      }

      if (
        typeof result !== 'object' ||
        result === null ||
        !('data_en' in result) ||
        !isCvProfileData(result.data_en)
      ) {
        throw new Error('Dữ liệu bản dịch trả về không hợp lệ.');
      }

      const translatedProfile = result.data_en;
      setProfiles((current) => ({ ...current, en: translatedProfile }));
      setMessage('Đã tạo bản English. Vui lòng rà soát và chỉnh sửa trước khi lưu.');
    } catch (translationError) {
      setError(
        translationError instanceof Error
          ? translationError.message
          : 'Đã xảy ra lỗi khi dịch CV. Vui lòng thử lại.'
      );
    } finally {
      setTranslating(false);
    }
  };

  const addExperience = () => {
    updateProfile((current) => ({
      ...current,
      experiences: [
        ...current.experiences,
        { role: '', organization: '', period: '', description: '' },
      ],
    }));
  };

  const removeExperience = (index: number) => {
    updateProfile((current) => ({
      ...current,
      experiences: current.experiences.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const addSkillGroup = () => {
    updateProfile((current) => ({
      ...current,
      skillGroups: [...current.skillGroups, { category: '', skills: [] }],
    }));
  };

  const removeSkillGroup = (index: number) => {
    updateProfile((current) => ({
      ...current,
      skillGroups: current.skillGroups.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const addHighlight = () => {
    updateProfile((current) => ({
      ...current,
      highlights: [
        ...current.highlights,
        { type: 'project', title: '', description: '', href: '' },
      ],
    }));
  };

  const removeHighlight = (index: number) => {
    updateProfile((current) => ({
      ...current,
      highlights: current.highlights.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const updateLanguages = (value: string) => {
    updateProfile({
      languages: value
        .split(/\r?\n/)
        .map((item) => item.trim())
        .filter(Boolean),
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Quản lý CV (Việt / Anh)</h2>
          <p className="mt-1 text-sm text-slate-400">
            Bản dịch được tạo nội bộ, không gửi dữ liệu CV tới dịch vụ bên ngoài.
          </p>
        </div>
        <div className="flex rounded-lg border border-sky-400/20 bg-[#020813] p-1" role="group" aria-label="Chọn ngôn ngữ CV cần sửa">
          {([
            ['vi', 'Tiếng Việt (data_vi)'],
            ['en', 'English (data_en)'],
          ] as const).map(([itemLanguage, label]) => (
            <button
              key={itemLanguage}
              type="button"
              onClick={() => {
                setLanguage(itemLanguage);
                setError('');
                setMessage('');
              }}
              aria-pressed={language === itemLanguage}
              className={`min-h-10 rounded-md px-3 py-2 text-xs font-semibold transition ${
                language === itemLanguage
                  ? 'bg-sky-500 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-start gap-3 rounded-xl border border-sky-400/20 bg-sky-500/5 p-4 text-sm text-slate-200">
        <input
          type="checkbox"
          checked={autoSyncEnglish}
          onChange={(event) => setAutoSyncEnglish(event.target.checked)}
          className="mt-0.5 h-4 w-4 accent-sky-500"
        />
        <span>
          <span className="block font-semibold text-white">
            Tự động dịch và đồng bộ sang bản English khi lưu CV Tiếng Việt
          </span>
          <span className="mt-1 block text-xs text-slate-400">
            Khi bật, lưu từ tab Tiếng Việt sẽ thay thế bản English hiện tại bằng bản dịch mới.
          </span>
        </span>
      </label>

      {language === 'en' && (
        <button
          type="button"
          onClick={handleTranslateEnglish}
          disabled={translating}
          className="min-h-10 rounded-lg border border-violet-400/40 px-4 py-2 text-sm font-semibold text-violet-200 transition hover:bg-violet-500/10 disabled:cursor-wait disabled:opacity-60"
        >
          {translating
            ? 'Đang tạo bản dịch...'
            : 'Dịch từ bản Tiếng Việt sang English ngay'}
        </button>
      )}

      <section className="space-y-4">
        <h3 className="border-b border-sky-400/20 pb-2 text-sm font-bold text-white">
          Thông tin liên hệ
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Họ tên">
            <input
              required
              maxLength={200}
              value={profile.fullName}
              onChange={(event) => updateProfile({ fullName: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Chức danh">
            <input
              required
              maxLength={300}
              value={profile.professionalTitle}
              onChange={(event) => updateProfile({ professionalTitle: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Email">
            <input
              type="email"
              maxLength={320}
              value={profile.email}
              onChange={(event) => updateProfile({ email: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Số điện thoại">
            <input
              type="tel"
              maxLength={100}
              value={profile.phone}
              onChange={(event) => updateProfile({ phone: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Địa chỉ">
            <input
              maxLength={300}
              value={profile.address}
              onChange={(event) => updateProfile({ address: event.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="border-b border-sky-400/20 pb-2 text-sm font-bold text-white">
          Mục tiêu nghề nghiệp
        </h3>
        <textarea
          aria-label="Mục tiêu nghề nghiệp"
          rows={3}
          maxLength={3000}
          value={profile.objective}
          onChange={(event) => updateProfile({ objective: event.target.value })}
          className={inputClass}
        />
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-400/20 pb-2">
          <h3 className="text-sm font-bold text-white">Kinh nghiệm làm việc</h3>
          <button
            type="button"
            onClick={addExperience}
            className="rounded-lg border border-sky-400/30 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/10"
          >
            + Thêm kinh nghiệm
          </button>
        </div>
        {profile.experiences.map((experience, index) => (
          <fieldset
            key={`experience-${index}`}
            className="space-y-3 rounded-xl border border-sky-400/15 p-4"
          >
            <legend className="px-2 text-xs font-semibold text-slate-300">
              Kinh nghiệm {index + 1}
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Vị trí / chức danh">
                <input
                  maxLength={200}
                  value={experience.role}
                  onChange={(event) => updateExperience(index, { role: event.target.value })}
                  className={inputClass}
                />
              </Field>
              <Field label="Đơn vị / mô tả nơi làm việc">
                <input
                  maxLength={300}
                  value={experience.organization}
                  onChange={(event) =>
                    updateExperience(index, { organization: event.target.value })
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Thời gian">
                <input
                  maxLength={100}
                  value={experience.period}
                  onChange={(event) => updateExperience(index, { period: event.target.value })}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Mô tả công việc">
              <textarea
                rows={2}
                maxLength={3000}
                value={experience.description}
                onChange={(event) =>
                  updateExperience(index, { description: event.target.value })
                }
                className={inputClass}
              />
            </Field>
            <button
              type="button"
              onClick={() => removeExperience(index)}
              className="text-xs font-semibold text-rose-300 hover:text-rose-200"
            >
              Xóa mục kinh nghiệm
            </button>
          </fieldset>
        ))}
      </section>

      <section className="space-y-4">
        <h3 className="border-b border-sky-400/20 pb-2 text-sm font-bold text-white">
          Học vấn &amp; Nghiên cứu
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Bằng cấp / chuyên ngành">
            <input
              maxLength={300}
              value={profile.education.degree}
              onChange={(event) =>
                updateProfile({
                  education: { ...profile.education, degree: event.target.value },
                })
              }
              className={inputClass}
            />
          </Field>
          <Field label="Trường / đơn vị đào tạo">
            <input
              maxLength={300}
              value={profile.education.institution}
              onChange={(event) =>
                updateProfile({
                  education: { ...profile.education, institution: event.target.value },
                })
              }
              className={inputClass}
            />
          </Field>
          <Field label="Tên đồ án / nghiên cứu">
            <input
              maxLength={300}
              value={profile.education.researchTitle}
              onChange={(event) =>
                updateProfile({
                  education: { ...profile.education, researchTitle: event.target.value },
                })
              }
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="Mô tả học vấn / nghiên cứu">
          <textarea
            rows={3}
            maxLength={3000}
            value={profile.education.research}
            onChange={(event) =>
              updateProfile({
                education: { ...profile.education, research: event.target.value },
              })
            }
            className={inputClass}
          />
        </Field>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-400/20 pb-2">
          <h3 className="text-sm font-bold text-white">Kỹ năng phần mềm theo nhóm</h3>
          <button
            type="button"
            onClick={addSkillGroup}
            className="rounded-lg border border-sky-400/30 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/10"
          >
            + Thêm nhóm kỹ năng
          </button>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {profile.skillGroups.map((group, index) => (
            <fieldset
              key={`skill-group-${index}`}
              className="space-y-3 rounded-xl border border-sky-400/15 p-4"
            >
              <legend className="px-2 text-xs font-semibold text-slate-300">
                Nhóm {index + 1}
              </legend>
              <Field label="Tên nhóm">
                <input
                  maxLength={100}
                  value={group.category}
                  onChange={(event) => updateSkillGroup(index, { category: event.target.value })}
                  className={inputClass}
                />
              </Field>
              <Field label="Phần mềm / kỹ năng (mỗi dòng một mục)">
                <textarea
                  rows={3}
                  maxLength={5000}
                  value={group.skills.join('\n')}
                  onChange={(event) =>
                    updateSkillGroup(index, {
                      skills: event.target.value
                        .split(/\r?\n/)
                        .map((item) => item.trim())
                        .filter(Boolean),
                    })
                  }
                  className={inputClass}
                />
              </Field>
              <button
                type="button"
                onClick={() => removeSkillGroup(index)}
                className="text-xs font-semibold text-rose-300 hover:text-rose-200"
              >
                Xóa nhóm kỹ năng
              </button>
            </fieldset>
          ))}
        </div>
        <Field label="Ngoại ngữ (mỗi dòng một mục)">
          <textarea
            rows={2}
            maxLength={3000}
            value={profile.languages.join('\n')}
            onChange={(event) => updateLanguages(event.target.value)}
            className={inputClass}
          />
        </Field>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-400/20 pb-2">
          <h3 className="text-sm font-bold text-white">Giải thưởng / Dự án</h3>
          <button
            type="button"
            onClick={addHighlight}
            className="rounded-lg border border-sky-400/30 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/10"
          >
            + Thêm giải thưởng / dự án
          </button>
        </div>
        {profile.highlights.map((item, index) => (
          <fieldset
            key={`highlight-${index}`}
            className="space-y-3 rounded-xl border border-sky-400/15 p-4"
          >
            <legend className="px-2 text-xs font-semibold text-slate-300">
              Mục tiêu biểu {index + 1}
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Phân loại">
                <select
                  value={item.type}
                  onChange={(event) =>
                    updateHighlight(index, {
                      type: event.target.value === 'award' ? 'award' : 'project',
                    })
                  }
                  className={inputClass}
                >
                  <option value="award">Giải thưởng</option>
                  <option value="project">Dự án</option>
                </select>
              </Field>
              <Field label="Tên giải thưởng / dự án">
                <input
                  maxLength={300}
                  value={item.title}
                  onChange={(event) => updateHighlight(index, { title: event.target.value })}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Mô tả">
              <textarea
                rows={2}
                maxLength={2000}
                value={item.description}
                onChange={(event) =>
                  updateHighlight(index, { description: event.target.value })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Liên kết (đường dẫn nội bộ hoặc https://)">
              <input
                maxLength={1000}
                value={item.href}
                onChange={(event) => updateHighlight(index, { href: event.target.value })}
                className={inputClass}
              />
            </Field>
            <button
              type="button"
              onClick={() => removeHighlight(index)}
              className="text-xs font-semibold text-rose-300 hover:text-rose-200"
            >
              Xóa mục
            </button>
          </fieldset>
        ))}
      </section>

      {error && (
        <p role="alert" className="rounded-lg border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
          {message}
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        className="min-h-11 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-sky-400 disabled:cursor-wait disabled:opacity-60"
      >
        {saving ? 'Đang lưu...' : 'Lưu CV lên hệ thống'}
      </button>
    </form>
  );
}
