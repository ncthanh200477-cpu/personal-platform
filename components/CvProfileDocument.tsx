'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { CvProfileData } from '@/data/cv-profile';
import {
  getServerSiteLanguageSnapshot,
  getSiteLanguageSnapshot,
  setSiteLanguage,
  subscribeToSiteLanguage,
} from '@/lib/site-language';
import { useSyncExternalStore } from 'react';
import styles from './cv-document.module.css';

interface CvProfileDocumentProps {
  dataVi: CvProfileData;
  dataEn: CvProfileData;
  portraitUrl: string | null;
}

const labels = {
  vi: {
    toolbarLabel: 'Ngôn ngữ hồ sơ',
    vietnamese: 'Tiếng Việt',
    english: 'English',
    print: 'Tải xuống / In CV (PDF)',
    eyebrow: 'HỒ SƠ NĂNG LỰC',
    website: 'Portfolio cá nhân',
    emailMissing: 'Liên hệ qua biểu mẫu',
    skills: 'KỸ NĂNG PHẦN MỀM',
    languages: 'NGOẠI NGỮ',
    objective: 'MỤC TIÊU NGHỀ NGHIỆP',
    experience: 'KINH NGHIỆM LÀM VIỆC & GIẢNG DẠY',
    education: 'HỌC VẤN & NGHIÊN CỨU',
    highlights: 'GIẢI THƯỞNG & DỰ ÁN TIÊU BIỂU',
    back: '← Trang chủ',
    portraitAlt: 'Ảnh chân dung',
    initials: 'NCT',
  },
  en: {
    toolbarLabel: 'CV language',
    vietnamese: 'Tiếng Việt',
    english: 'English',
    print: 'Download / Print CV (PDF)',
    eyebrow: 'PROFESSIONAL RESUME',
    website: 'Personal portfolio',
    emailMissing: 'Contact via form',
    skills: 'SOFTWARE SKILLS',
    languages: 'LANGUAGES',
    objective: 'CAREER OBJECTIVE',
    experience: 'ENGINEERING & TEACHING EXPERIENCE',
    education: 'EDUCATION & RESEARCH',
    highlights: 'AWARDS & SELECTED PROJECTS',
    back: '← Home',
    portraitAlt: 'Professional portrait',
    initials: 'NCT',
  },
} as const;

function isExternalLink(href: string) {
  return href.startsWith('https://');
}

export default function CvProfileDocument({
  dataVi,
  dataEn,
  portraitUrl,
}: CvProfileDocumentProps) {
  const language = useSyncExternalStore(
    subscribeToSiteLanguage,
    getSiteLanguageSnapshot,
    getServerSiteLanguageSnapshot
  );
  const text = labels[language];
  const profile = language === 'vi' ? dataVi : dataEn;

  return (
    <main className={styles.page} data-cv-print-root>
      <div className={styles.toolbar} aria-label={text.toolbarLabel}>
        <div className={styles.toolbarControls}>
          <Link href="/" className={styles.backLink}>
            {text.back}
          </Link>
          <div className={styles.languageToggle} role="group" aria-label={text.toolbarLabel}>
            <button
              type="button"
              onClick={() => setSiteLanguage('vi')}
              aria-pressed={language === 'vi'}
              className={language === 'vi' ? styles.activeLanguage : ''}
            >
              {text.vietnamese}
            </button>
            <button
              type="button"
              onClick={() => setSiteLanguage('en')}
              aria-pressed={language === 'en'}
              className={language === 'en' ? styles.activeLanguage : ''}
            >
              {text.english}
            </button>
          </div>
        </div>
        <button type="button" className={styles.printButton} onClick={() => window.print()}>
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
            <path
              d="M5.5 6V3.5h9V6M5 14H3.5v-6h13v6H15m-9-2h8v4.5H6V12Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="14.5" cy="9.5" r=".75" fill="currentColor" />
          </svg>
          {text.print}
        </button>
      </div>

      <article className={styles.sheet} lang={language === 'vi' ? 'vi' : 'en'}>
        <header className={styles.cvHeader}>
          <div className={styles.identity}>
            <p className={styles.eyebrow}>{text.eyebrow}</p>
            <h1 className={styles.name}>{profile.fullName}</h1>
            <p className={styles.title}>{profile.professionalTitle}</p>
            <div className={styles.contactList}>
              <span>{profile.address}</span>
              <Link href="/" className={styles.contactLink}>
                {text.website}
              </Link>
              {profile.email ? (
                <a className={styles.contactLink} href={`mailto:${profile.email}`}>
                  {profile.email}
                </a>
              ) : (
                <Link href="/contact" className={styles.contactLink}>
                  {text.emailMissing}
                </Link>
              )}
              {profile.phone && (
                <a className={styles.contactLink} href={`tel:${profile.phone}`}>
                  {profile.phone}
                </a>
              )}
            </div>
          </div>
          <div className={styles.portrait}>
            {portraitUrl ? (
              <Image
                src={portraitUrl}
                alt={`${text.portraitAlt}: ${profile.fullName}`}
                width={144}
                height={176}
                unoptimized
                priority
              />
            ) : (
              <span aria-label={`${text.portraitAlt}: ${profile.fullName}`}>{text.initials}</span>
            )}
          </div>
        </header>

        <div className={styles.columns}>
          <aside className={styles.sidebar}>
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>{text.skills}</h2>
              <div className={styles.skillGroups}>
                {profile.skillGroups.map((group) => (
                  <div className={styles.skillGroup} key={group.category}>
                    <h3>{group.category}</h3>
                    <p>{group.skills.join(' · ')}</p>
                  </div>
                ))}
              </div>
            </section>

            {profile.languages.length > 0 && (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>{text.languages}</h2>
                <ul className={styles.languageList}>
                  {profile.languages.map((item, index) => (
                    <li key={`${item}-${index}`}>{item}</li>
                  ))}
                </ul>
              </section>
            )}
          </aside>

          <div className={styles.mainColumn}>
            {profile.objective && (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>{text.objective}</h2>
                <p className={styles.objective}>{profile.objective}</p>
              </section>
            )}

            {profile.experiences.length > 0 && (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>{text.experience}</h2>
                <div className={styles.timeline}>
                  {profile.experiences.map((item, index) => (
                    <article className={styles.entry} key={`${item.role}-${index}`}>
                      <div className={styles.entryHeading}>
                        <div>
                          <h3>{item.role}</h3>
                          <p className={styles.organization}>{item.organization}</p>
                        </div>
                        {item.period && <span className={styles.period}>{item.period}</span>}
                      </div>
                      {item.description && <p className={styles.detail}>{item.description}</p>}
                    </article>
                  ))}
                </div>
              </section>
            )}

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>{text.education}</h2>
              <article className={styles.entry}>
                {profile.education.degree && <h3>{profile.education.degree}</h3>}
                {profile.education.institution && (
                  <p className={styles.organization}>{profile.education.institution}</p>
                )}
                {profile.education.researchTitle && (
                  <h3 className={styles.researchTitle}>{profile.education.researchTitle}</h3>
                )}
                {profile.education.research && (
                  <p className={styles.detail}>{profile.education.research}</p>
                )}
              </article>
            </section>

            {profile.highlights.length > 0 && (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>{text.highlights}</h2>
                <div className={styles.projectGrid}>
                  {profile.highlights.map((item, index) => {
                    const title = isExternalLink(item.href) ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.projectTitle}
                      >
                        {item.title}
                      </a>
                    ) : item.href ? (
                      <Link href={item.href} className={styles.projectTitle}>
                        {item.title}
                      </Link>
                    ) : (
                      <h3 className={styles.projectTitle}>{item.title}</h3>
                    );

                    return (
                      <article className={styles.project} key={`${item.title}-${index}`}>
                        {title}
                        {item.description && <p>{item.description}</p>}
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </div>
      </article>
    </main>
  );
}
