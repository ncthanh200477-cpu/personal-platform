'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import styles from './cv-document.module.css';

type Language = 'vi' | 'en';

interface CvAward {
  title: string;
  detail: string;
  href?: string;
}

interface CvCopy {
  toolbarLabel: string;
  vietnamese: string;
  english: string;
  print: string;
  eyebrow: string;
  name: string;
  title: string;
  location: string;
  website: string;
  emailMissing: string;
  skills: string;
  languagesHeading: string;
  softwareGroups: { title: string; items: string }[];
  languages: string[];
  objectiveHeading: string;
  objective: string;
  experienceHeading: string;
  experiences: { role: string; organization: string; period: string; detail: string }[];
  educationHeading: string;
  educationTitle: string;
  university: string;
  researchTitle: string;
  research: string;
  awardsHeading: string;
  awards: CvAward[];
  projects: { title: string; detail: string; href: string }[];
  back: string;
  portraitAlt: string;
  initials: string;
}

interface CvDocumentProps {
  contactEmail: string | null;
  portraitUrl: string | null;
}

const content: Record<Language, CvCopy> = {
  vi: {
    toolbarLabel: 'Ngôn ngữ hồ sơ',
    vietnamese: 'Tiếng Việt',
    english: 'English',
    print: 'Tải xuống / In CV (PDF)',
    eyebrow: 'HỒ SƠ NĂNG LỰC',
    name: 'NGUYỄN CÔNG THÀNH',
    title: 'Kỹ sư Cơ khí • Thiết kế Khuôn mẫu, CAD/CAM & R&D',
    location: 'TP. Thủ Đức, TP. Hồ Chí Minh',
    website: 'Portfolio cá nhân',
    emailMissing: 'Liên hệ qua biểu mẫu',
    skills: 'KỸ NĂNG PHẦN MỀM',
    languagesHeading: 'NGOẠI NGỮ',
    softwareGroups: [
      { title: 'CAD / CAE', items: 'Inventor · Siemens NX · AutoCAD' },
      { title: 'CAM / CNC', items: 'Mastercam · CIMCO · G-Code' },
      { title: 'Thiết kế ngược', items: 'GOM Scan · ATOS · Geomagic Design X' },
      { title: 'Data & R&D', items: 'Minitab · Design-Expert · MATLAB' },
      { title: 'Tự động hóa', items: 'TIA Portal · ABB Robot RAPID' },
    ],
    languages: ['Tiếng Anh kỹ thuật', 'Tiếng Trung công nghiệp'],
    objectiveHeading: 'MỤC TIÊU NGHỀ NGHIỆP',
    objective:
      'Phát triển các giải pháp cơ khí từ thiết kế khuôn, gia công CNC đến tự động hóa sản xuất; kết hợp thực nghiệm và phân tích dữ liệu để nâng cao chất lượng, hiệu suất và khả năng chế tạo.',
    experienceHeading: 'KINH NGHIỆM LÀM VIỆC & GIẢNG DẠY',
    experiences: [
      {
        role: 'Kỹ sư Cơ khí',
        organization: 'Vận hành & quản lý sản xuất ép phun nhựa',
        period: '2026 — Hiện tại',
        detail:
          'Điều độ kế hoạch, kiểm soát thông số máy và tối ưu quy trình sản xuất; phối hợp quản lý nguồn cung ứng linh kiện kỹ thuật.',
      },
      {
        role: 'Trợ giảng thực hành CAD/CAM-CNC',
        organization: 'Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh',
        period: '2025 — 2026',
        detail:
          'Hướng dẫn thực hành Inventor, Mastercam, phay/tiện CNC, ép phun nhựa và thiết kế ngược; hỗ trợ sinh viên triển khai bài tập kỹ thuật.',
      },
      {
        role: 'Thực tập sản xuất',
        organization: 'Chế tạo khuôn đúc mẫu chảy & lập trình Robot ABB',
        period: '',
        detail:
          'Tham gia quy trình chế tạo khuôn đúc mẫu chảy và thực hành lập trình robot công nghiệp ABB bằng RAPID.',
      },
    ],
    educationHeading: 'HỌC VẤN & NGHIÊN CỨU',
    educationTitle: 'Kỹ sư Công nghệ Kỹ thuật Cơ khí',
    university: 'Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh',
    researchTitle: 'Đồ án tốt nghiệp · Composite Carbon 3K / Epoxy RB-02',
    research:
      'Chế tạo khuôn, thử nghiệm cơ tính và tối ưu hóa thông số vật liệu bằng Taguchi, ANOVA, phương pháp bề mặt đáp ứng (RSM) và mạng nơ-ron nhân tạo (ANN).',
    awardsHeading: 'GIẢI THƯỞNG & DỰ ÁN TIÊU BIỂU',
    awards: [
      {
        title: 'Giải Nhì · MTA Automation Competition',
        detail: 'Ứng dụng tự động hóa vào bài toán kỹ thuật thực tiễn.',
      },
      {
        title: 'Team SEIKI · Cuộc thi Thiết kế Khuôn mẫu Việt Nam lần 3',
        detail: 'Dự án thiết kế khuôn mẫu theo định hướng chế tạo.',
        href: '/projects',
      },
    ],
    projects: [
      {
        title: 'CNC & Mastercam Interactive Lab',
        detail: 'Không gian học tập và thực hành CNC tương tác.',
        href: '/cnc-lab',
      },
      {
        title: 'English Communication Lab',
        detail: 'Phòng luyện tiếng Anh giao tiếp theo tình huống.',
        href: '/english-lab',
      },
    ],
    back: '← Trang chủ',
    portraitAlt: 'Ảnh chân dung Nguyễn Công Thành',
    initials: 'NCT',
  },
  en: {
    toolbarLabel: 'CV language',
    vietnamese: 'Tiếng Việt',
    english: 'English',
    print: 'Download / Print CV (PDF)',
    eyebrow: 'PROFESSIONAL RESUME',
    name: 'NGUYEN CONG THANH',
    title: 'Mechanical Engineer • Tooling Design, CAD/CAM & R&D',
    location: 'Thu Duc City, Ho Chi Minh City, Vietnam',
    website: 'Personal portfolio',
    emailMissing: 'Contact via form',
    skills: 'SOFTWARE SKILLS',
    languagesHeading: 'LANGUAGES',
    softwareGroups: [
      { title: 'CAD / CAE', items: 'Inventor · Siemens NX · AutoCAD' },
      { title: 'CAM / CNC', items: 'Mastercam · CIMCO · G-Code' },
      { title: 'Reverse Engineering', items: 'GOM Scan · ATOS · Geomagic Design X' },
      { title: 'Data & R&D', items: 'Minitab · Design-Expert · MATLAB' },
      { title: 'Automation', items: 'TIA Portal · ABB Robot RAPID' },
    ],
    languages: ['Technical English', 'Industrial Chinese'],
    objectiveHeading: 'CAREER OBJECTIVE',
    objective:
      'Develop practical mechanical engineering solutions spanning mold design, CNC machining, and production automation. Apply experimental methods and data analysis to improve product quality, process performance, and manufacturability.',
    experienceHeading: 'ENGINEERING & TEACHING EXPERIENCE',
    experiences: [
      {
        role: 'Mechanical Engineer',
        organization: 'Plastic Injection Molding Operations & Production Management',
        period: '2026 — Present',
        detail:
          'Coordinate production plans, monitor machine parameters, optimize manufacturing processes, and support technical component supply management.',
      },
      {
        role: 'CAD/CAM-CNC Practical Teaching Assistant',
        organization: 'Ho Chi Minh City University of Technology and Education',
        period: '2025 — 2026',
        detail:
          'Guided practical work in Inventor, Mastercam, CNC milling and turning, plastic injection molding, and reverse engineering; supported students with engineering assignments.',
      },
      {
        role: 'Manufacturing Intern',
        organization: 'Investment Casting Mold Production & ABB Robot Programming',
        period: '',
        detail:
          'Participated in investment-casting mold manufacturing and practiced industrial robot programming with ABB RAPID.',
      },
    ],
    educationHeading: 'EDUCATION & RESEARCH',
    educationTitle: 'B.Eng. in Mechanical Engineering Technology',
    university: 'Ho Chi Minh City University of Technology and Education',
    researchTitle: 'Graduation Project · 3K Carbon Fiber / RB-02 Epoxy Composite',
    research:
      'Manufactured a mold, evaluated mechanical properties, and optimized material parameters using Taguchi design of experiments, ANOVA, response surface methodology (RSM), and artificial neural networks (ANN).',
    awardsHeading: 'AWARDS & SELECTED PROJECTS',
    awards: [
      {
        title: 'Second Prize · MTA Automation Competition',
        detail: 'Applied automation to a practical engineering challenge.',
      },
      {
        title: 'Team SEIKI · 3rd Vietnam Mold Design Competition',
        detail: 'A mold-design project focused on manufacturability.',
        href: '/projects',
      },
    ],
    projects: [
      {
        title: 'CNC & Mastercam Interactive Lab',
        detail: 'Interactive learning and practice space for CNC.',
        href: '/cnc-lab',
      },
      {
        title: 'English Communication Lab',
        detail: 'Scenario-based English communication practice.',
        href: '/english-lab',
      },
    ],
    back: '← Home',
    portraitAlt: 'Portrait of Nguyen Cong Thanh',
    initials: 'NCT',
  },
};

export default function CvDocument({ contactEmail, portraitUrl }: CvDocumentProps) {
  const [language, setLanguage] = useState<Language>('vi');
  const text = content[language];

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
              onClick={() => setLanguage('vi')}
              aria-pressed={language === 'vi'}
              className={language === 'vi' ? styles.activeLanguage : ''}
            >
              {text.vietnamese}
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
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
            <h1 className={styles.name}>{text.name}</h1>
            <p className={styles.title}>{text.title}</p>
            <div className={styles.contactList}>
              <span>{text.location}</span>
              <Link href="/" className={styles.contactLink}>
                {text.website}
              </Link>
              {contactEmail ? (
                <a className={styles.contactLink} href={`mailto:${contactEmail}`}>
                  {contactEmail}
                </a>
              ) : (
                <Link href="/contact" className={styles.contactLink}>
                  {text.emailMissing}
                </Link>
              )}
            </div>
          </div>
          <div className={styles.portrait}>
            {portraitUrl ? (
              <Image
                src={portraitUrl}
                alt={text.portraitAlt}
                width={144}
                height={176}
                unoptimized
                priority
              />
            ) : (
              <span aria-label={text.portraitAlt}>{text.initials}</span>
            )}
          </div>
        </header>

        <div className={styles.columns}>
          <aside className={styles.sidebar}>
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>{text.skills}</h2>
              <div className={styles.skillGroups}>
                {text.softwareGroups.map((group) => (
                  <div className={styles.skillGroup} key={group.title}>
                    <h3>{group.title}</h3>
                    <p>{group.items}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>{text.languagesHeading}</h2>
              <ul className={styles.languageList}>
                {text.languages.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

          </aside>

          <div className={styles.mainColumn}>
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>{text.objectiveHeading}</h2>
              <p className={styles.objective}>{text.objective}</p>
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>{text.experienceHeading}</h2>
              <div className={styles.timeline}>
                {text.experiences.map((item) => (
                  <article className={styles.entry} key={item.role}>
                    <div className={styles.entryHeading}>
                      <div>
                        <h3>{item.role}</h3>
                        <p className={styles.organization}>{item.organization}</p>
                      </div>
                      {item.period && <span className={styles.period}>{item.period}</span>}
                    </div>
                    <p className={styles.detail}>{item.detail}</p>
                  </article>
                ))}
              </div>
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>{text.educationHeading}</h2>
              <article className={styles.entry}>
                <h3>{text.educationTitle}</h3>
                <p className={styles.organization}>{text.university}</p>
                <h3 className={styles.researchTitle}>{text.researchTitle}</h3>
                <p className={styles.detail}>{text.research}</p>
              </article>
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>{text.awardsHeading}</h2>
              <div className={styles.projectGrid}>
                {text.awards.map((award) => (
                  <article className={styles.project} key={award.title}>
                    {award.href ? (
                      <Link href={award.href} className={styles.projectTitle}>
                        {award.title}
                      </Link>
                    ) : (
                      <h3 className={styles.projectTitle}>{award.title}</h3>
                    )}
                    <p>{award.detail}</p>
                  </article>
                ))}
                {text.projects.map((project) => (
                  <article className={styles.project} key={project.href}>
                    <Link href={project.href} className={styles.projectTitle}>
                      {project.title}
                    </Link>
                    <p>{project.detail}</p>
                  </article>
                ))}
              </div>
            </section>
          </div>
        </div>
      </article>
    </main>
  );
}
