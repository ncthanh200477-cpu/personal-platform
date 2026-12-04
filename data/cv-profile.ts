export type CvHighlightType = 'award' | 'project';

export interface CvExperience {
  role: string;
  organization: string;
  period: string;
  description: string;
}

export interface CvEducation {
  degree: string;
  institution: string;
  researchTitle: string;
  research: string;
}

export interface CvSkillGroup {
  category: string;
  skills: string[];
}

export interface CvHighlight {
  type: CvHighlightType;
  title: string;
  description: string;
  href: string;
}

export interface CvProfileData {
  fullName: string;
  professionalTitle: string;
  email: string;
  phone: string;
  address: string;
  objective: string;
  experiences: CvExperience[];
  education: CvEducation;
  skillGroups: CvSkillGroup[];
  languages: string[];
  highlights: CvHighlight[];
}

export const DEFAULT_CV_DATA: Record<'vi' | 'en', CvProfileData> = {
  vi: {
    fullName: 'NGUYỄN CÔNG THÀNH',
    professionalTitle: 'Kỹ sư Cơ khí • Thiết kế Khuôn mẫu, CAD/CAM & R&D',
    email: '',
    phone: '',
    address: 'TP. Thủ Đức, TP. Hồ Chí Minh',
    objective:
      'Phát triển các giải pháp cơ khí từ thiết kế khuôn, gia công CNC đến tự động hóa sản xuất; kết hợp thực nghiệm và phân tích dữ liệu để nâng cao chất lượng, hiệu suất và khả năng chế tạo.',
    experiences: [
      {
        role: 'Kỹ sư Cơ khí',
        organization: 'Vận hành & quản lý sản xuất ép phun nhựa',
        period: '2026 — Hiện tại',
        description:
          'Điều độ kế hoạch, kiểm soát thông số máy và tối ưu quy trình sản xuất; phối hợp quản lý nguồn cung ứng linh kiện kỹ thuật.',
      },
      {
        role: 'Trợ giảng thực hành CAD/CAM-CNC',
        organization: 'Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh',
        period: '2025 — 2026',
        description:
          'Hướng dẫn thực hành Inventor, Mastercam, phay/tiện CNC, ép phun nhựa và thiết kế ngược; hỗ trợ sinh viên triển khai bài tập kỹ thuật.',
      },
      {
        role: 'Thực tập sản xuất',
        organization: 'Chế tạo khuôn đúc mẫu chảy & lập trình Robot ABB',
        period: '',
        description:
          'Tham gia quy trình chế tạo khuôn đúc mẫu chảy và thực hành lập trình robot công nghiệp ABB bằng RAPID.',
      },
    ],
    education: {
      degree: 'Kỹ sư Công nghệ Kỹ thuật Cơ khí',
      institution: 'Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh',
      researchTitle: 'Đồ án tốt nghiệp · Composite Carbon 3K / Epoxy RB-02',
      research:
        'Chế tạo khuôn, thử nghiệm cơ tính và tối ưu hóa thông số vật liệu bằng Taguchi, ANOVA, phương pháp bề mặt đáp ứng (RSM) và mạng nơ-ron nhân tạo (ANN).',
    },
    skillGroups: [
      { category: 'CAD / CAE', skills: ['Inventor', 'Siemens NX', 'AutoCAD'] },
      { category: 'CAM / CNC', skills: ['Mastercam', 'CIMCO', 'G-Code'] },
      {
        category: 'Thiết kế ngược',
        skills: ['GOM Scan', 'ATOS', 'Geomagic Design X'],
      },
      { category: 'Data & R&D', skills: ['Minitab', 'Design-Expert', 'MATLAB'] },
      { category: 'Tự động hóa', skills: ['TIA Portal', 'ABB Robot RAPID'] },
    ],
    languages: ['Tiếng Anh kỹ thuật', 'Tiếng Trung công nghiệp'],
    highlights: [
      {
        type: 'award',
        title: 'Giải Nhì · MTA Automation Competition',
        description: 'Ứng dụng tự động hóa vào bài toán kỹ thuật thực tiễn.',
        href: '',
      },
      {
        type: 'award',
        title: 'Team SEIKI · Cuộc thi Thiết kế Khuôn mẫu Việt Nam lần 3',
        description: 'Dự án thiết kế khuôn mẫu theo định hướng chế tạo.',
        href: '/projects',
      },
      {
        type: 'project',
        title: 'CNC & Mastercam Interactive Lab',
        description: 'Không gian học tập và thực hành CNC tương tác.',
        href: '/cnc-lab',
      },
      {
        type: 'project',
        title: 'English Communication Lab',
        description: 'Phòng luyện tiếng Anh giao tiếp theo tình huống.',
        href: '/english-lab',
      },
    ],
  },
  en: {
    fullName: 'NGUYEN CONG THANH',
    professionalTitle: 'Mechanical Engineer • Tooling Design, CAD/CAM & R&D',
    email: '',
    phone: '',
    address: 'Thu Duc City, Ho Chi Minh City, Vietnam',
    objective:
      'Develop practical mechanical engineering solutions spanning mold design, CNC machining, and production automation. Apply experimental methods and data analysis to improve product quality, process performance, and manufacturability.',
    experiences: [
      {
        role: 'Mechanical Engineer',
        organization: 'Plastic Injection Molding Operations & Production Management',
        period: '2026 — Present',
        description:
          'Coordinate production plans, monitor machine parameters, optimize manufacturing processes, and support technical component supply management.',
      },
      {
        role: 'CAD/CAM-CNC Practical Teaching Assistant',
        organization: 'Ho Chi Minh City University of Technology and Education',
        period: '2025 — 2026',
        description:
          'Guided practical work in Inventor, Mastercam, CNC milling and turning, plastic injection molding, and reverse engineering; supported students with engineering assignments.',
      },
      {
        role: 'Manufacturing Intern',
        organization: 'Investment Casting Mold Production & ABB Robot Programming',
        period: '',
        description:
          'Participated in investment-casting mold manufacturing and practiced industrial robot programming with ABB RAPID.',
      },
    ],
    education: {
      degree: 'B.Eng. in Mechanical Engineering Technology',
      institution: 'Ho Chi Minh City University of Technology and Education',
      researchTitle: 'Graduation Project · 3K Carbon Fiber / RB-02 Epoxy Composite',
      research:
        'Manufactured a mold, evaluated mechanical properties, and optimized material parameters using Taguchi design of experiments, ANOVA, response surface methodology (RSM), and artificial neural networks (ANN).',
    },
    skillGroups: [
      { category: 'CAD / CAE', skills: ['Inventor', 'Siemens NX', 'AutoCAD'] },
      { category: 'CAM / CNC', skills: ['Mastercam', 'CIMCO', 'G-Code'] },
      {
        category: 'Reverse Engineering',
        skills: ['GOM Scan', 'ATOS', 'Geomagic Design X'],
      },
      { category: 'Data & R&D', skills: ['Minitab', 'Design-Expert', 'MATLAB'] },
      { category: 'Automation', skills: ['TIA Portal', 'ABB Robot RAPID'] },
    ],
    languages: ['Technical English', 'Industrial Chinese'],
    highlights: [
      {
        type: 'award',
        title: 'Second Prize · MTA Automation Competition',
        description: 'Applied automation to a practical engineering challenge.',
        href: '',
      },
      {
        type: 'award',
        title: 'Team SEIKI · 3rd Vietnam Mold Design Competition',
        description: 'A mold-design project focused on manufacturability.',
        href: '/projects',
      },
      {
        type: 'project',
        title: 'CNC & Mastercam Interactive Lab',
        description: 'Interactive learning and practice space for CNC.',
        href: '/cnc-lab',
      },
      {
        type: 'project',
        title: 'English Communication Lab',
        description: 'Scenario-based English communication practice.',
        href: '/english-lab',
      },
    ],
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.length <= maxLength;
}

function isTextArray(value: unknown, maxItems: number, maxLength: number): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= maxItems &&
    value.every((item) => isText(item, maxLength))
  );
}

function isSafeHref(value: string) {
  return (
    value === '' ||
    (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) ||
    /^https:\/\//i.test(value)
  );
}

export function isCvProfileData(value: unknown): value is CvProfileData {
  if (!isRecord(value) || !isRecord(value.education)) return false;

  const education = value.education;
  const experiencesValid =
    Array.isArray(value.experiences) &&
    value.experiences.length <= 30 &&
    value.experiences.every(
      (item) =>
        isRecord(item) &&
        isText(item.role, 200) &&
        isText(item.organization, 300) &&
        isText(item.period, 100) &&
        isText(item.description, 3000)
    );
  const skillGroupsValid =
    Array.isArray(value.skillGroups) &&
    value.skillGroups.length <= 30 &&
    value.skillGroups.every(
      (group) =>
        isRecord(group) &&
        isText(group.category, 100) &&
        isTextArray(group.skills, 50, 100)
    );
  const highlightsValid =
    Array.isArray(value.highlights) &&
    value.highlights.length <= 50 &&
    value.highlights.every(
      (item) =>
        isRecord(item) &&
        (item.type === 'award' || item.type === 'project') &&
        isText(item.title, 300) &&
        isText(item.description, 2000) &&
        isText(item.href, 1000) &&
        isSafeHref(item.href)
    );

  return (
    isText(value.fullName, 200) &&
    isText(value.professionalTitle, 300) &&
    isText(value.email, 320) &&
    (value.email === '' ||
      (typeof value.email === 'string' &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email))) &&
    isText(value.phone, 100) &&
    isText(value.address, 300) &&
    isText(value.objective, 3000) &&
    experiencesValid &&
    isText(education.degree, 300) &&
    isText(education.institution, 300) &&
    isText(education.researchTitle, 300) &&
    isText(education.research, 3000) &&
    skillGroupsValid &&
    isTextArray(value.languages, 30, 200) &&
    highlightsValid
  );
}
