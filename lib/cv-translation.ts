import type { CvProfileData } from '@/data/cv-profile';

const exactTranslations = new Map<string, string>([
  ['NGUYỄN CÔNG THÀNH', 'NGUYEN CONG THANH'],
  [
    'Kỹ sư Cơ khí • Thiết kế Khuôn mẫu, CAD/CAM & R&D',
    'Mechanical Engineer • Mold Design, CAD/CAM & R&D',
  ],
  ['TP. Thủ Đức, TP. Hồ Chí Minh', 'Thu Duc City, Ho Chi Minh City, Vietnam'],
  [
    'Phát triển các giải pháp cơ khí từ thiết kế khuôn, gia công CNC đến tự động hóa sản xuất; kết hợp thực nghiệm và phân tích dữ liệu để nâng cao chất lượng, hiệu suất và khả năng chế tạo.',
    'Develop mechanical engineering solutions spanning mold design, CNC machining, and production automation. Apply experimental methods and data analysis to improve quality, performance, and manufacturability.',
  ],
  ['Kỹ sư Cơ khí', 'Mechanical Engineer'],
  ['Thực tập sản xuất', 'Manufacturing Intern'],
  [
    'Vận hành & quản lý sản xuất ép phun nhựa',
    'Plastic Injection Molding Operations & Production Management',
  ],
  [
    'Điều độ kế hoạch, kiểm soát thông số máy và tối ưu quy trình sản xuất; phối hợp quản lý nguồn cung ứng linh kiện kỹ thuật.',
    'Coordinate production plans, monitor machine parameters, optimize manufacturing processes, and support technical component supply management.',
  ],
  ['Trợ giảng thực hành CAD/CAM-CNC', 'CAD/CAM-CNC Practical Teaching Assistant'],
  [
    'Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh',
    'Ho Chi Minh City University of Technology and Education',
  ],
  [
    'Hướng dẫn thực hành Inventor, Mastercam, phay/tiện CNC, ép phun nhựa và thiết kế ngược; hỗ trợ sinh viên triển khai bài tập kỹ thuật.',
    'Guided practical work in Inventor, Mastercam, CNC milling and turning, plastic injection molding, and reverse engineering; supported students with engineering assignments.',
  ],
  ['Thực tập sản xuất', 'Manufacturing Intern'],
  [
    'Chế tạo khuôn đúc mẫu chảy & lập trình Robot ABB',
    'Investment Casting Mold Production & ABB Robot Programming',
  ],
  [
    'Tham gia quy trình chế tạo khuôn đúc mẫu chảy và thực hành lập trình robot công nghiệp ABB bằng RAPID.',
    'Participated in investment-casting mold manufacturing and practiced industrial robot programming with ABB RAPID.',
  ],
  ['Kỹ sư Công nghệ Kỹ thuật Cơ khí', 'B.Eng. in Mechanical Engineering Technology'],
  [
    'Đồ án tốt nghiệp · Composite Carbon 3K / Epoxy RB-02',
    'Graduation Thesis · 3K Carbon Fiber / RB-02 Epoxy Composite',
  ],
  [
    'Chế tạo khuôn, thử nghiệm cơ tính và tối ưu hóa thông số vật liệu bằng Taguchi, ANOVA, phương pháp bề mặt đáp ứng (RSM) và mạng nơ-ron nhân tạo (ANN).',
    'Manufactured a mold, evaluated mechanical properties, and optimized material parameters using Taguchi design of experiments, ANOVA, response surface methodology (RSM), and artificial neural networks (ANN).',
  ],
  ['Thiết kế ngược', 'Reverse Engineering'],
  ['Tự động hóa', 'Automation'],
  ['Tiếng Anh kỹ thuật', 'Technical English'],
  ['Tiếng Trung công nghiệp', 'Industrial Chinese'],
  [
    'Giải Nhì · MTA Automation Competition',
    'Second Prize · MTA Automation Competition',
  ],
  [
    'Ứng dụng tự động hóa vào bài toán kỹ thuật thực tiễn.',
    'Applied automation to a practical engineering challenge.',
  ],
  [
    'Team SEIKI · Cuộc thi Thiết kế Khuôn mẫu Việt Nam lần 3',
    'Team SEIKI · 3rd Vietnam Mold Design Competition',
  ],
  [
    'Dự án thiết kế khuôn mẫu theo định hướng chế tạo.',
    'A mold-design project focused on manufacturability.',
  ],
  [
    'Không gian học tập và thực hành CNC tương tác.',
    'Interactive learning and practice space for CNC.',
  ],
  [
    'Phòng luyện tiếng Anh giao tiếp theo tình huống.',
    'Scenario-based English communication practice.',
  ],
]);

const technicalTerms: Array<[string, string]> = [
  ['đại học sư phạm kỹ thuật tp. hồ chí minh', 'Ho Chi Minh City University of Technology and Education'],
  ['máy ép phun nhựa', 'Plastic Injection Molding Machine'],
  ['khuôn đúc mẫu chảy', 'Investment Casting Mold'],
  ['kỹ sư công nghệ kỹ thuật cơ khí', 'B.Eng. in Mechanical Engineering Technology'],
  ['trợ giảng thực hành', 'Practical Teaching Assistant'],
  ['đồ án tốt nghiệp', 'Graduation Thesis'],
  ['thiết kế khuôn mẫu', 'Mold Design'],
  ['khuôn mẫu', 'mold'],
  ['kỹ sư cơ khí', 'Mechanical Engineer'],
  ['thực tập sinh', 'Intern'],
  ['thực tập', 'Internship'],
  ['hiện tại', 'Present'],
  ['đúc mẫu chảy', 'investment casting'],
  ['ép phun nhựa', 'plastic injection molding'],
  ['thiết kế ngược', 'Reverse Engineering'],
  ['tự động hóa', 'automation'],
  ['lập trình robot công nghiệp', 'industrial robot programming'],
  ['phân tích dữ liệu', 'data analysis'],
  ['khả năng chế tạo', 'manufacturability'],
  ['tối ưu hóa', 'optimize'],
  ['tối ưu', 'optimize'],
  ['thử nghiệm cơ tính', 'mechanical testing'],
  ['cơ tính', 'mechanical properties'],
  ['thông số máy', 'machine parameters'],
  ['quy trình sản xuất', 'manufacturing processes'],
  ['quản lý sản xuất', 'production management'],
  ['gia công cnc', 'CNC machining'],
  ['lập trình', 'programming'],
  ['phay/tiện cnc', 'CNC milling and turning'],
  ['chế tạo', 'manufacturing'],
  ['vật liệu', 'materials'],
  ['cơ khí', 'mechanical engineering'],
  ['sản xuất', 'production'],
  ['công nghiệp', 'industrial'],
  ['hướng dẫn thực hành', 'guided practical work'],
  ['trợ giảng', 'Teaching Assistant'],
  ['sinh viên', 'students'],
  ['bài tập kỹ thuật', 'engineering assignments'],
  ['nghiên cứu', 'research'],
  ['học tập', 'learning'],
  ['giải nhì', 'Second Prize'],
  ['cuộc thi', 'Competition'],
  ['tiếng anh kỹ thuật', 'Technical English'],
  ['tiếng trung công nghiệp', 'Industrial Chinese'],
];

const sortedTechnicalTerms = [...technicalTerms].sort(
  ([left], [right]) => right.length - left.length
);

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function translateText(value: string) {
  const exact = exactTranslations.get(value.trim());
  if (exact) return exact;

  return sortedTechnicalTerms.reduce(
    (translated, [source, target]) =>
      translated.replace(new RegExp(escapeRegExp(source), 'gi'), target),
    value
  );
}

export function translateCvProfileToEnglish(data: CvProfileData): CvProfileData {
  return {
    ...data,
    fullName: translateText(data.fullName),
    professionalTitle: translateText(data.professionalTitle),
    address: translateText(data.address),
    objective: translateText(data.objective),
    experiences: data.experiences.map((experience) => ({
      ...experience,
      role: translateText(experience.role),
      organization: translateText(experience.organization),
      period: translateText(experience.period),
      description: translateText(experience.description),
    })),
    education: {
      ...data.education,
      degree: translateText(data.education.degree),
      institution: translateText(data.education.institution),
      researchTitle: translateText(data.education.researchTitle),
      research: translateText(data.education.research),
    },
    skillGroups: data.skillGroups.map((group) => ({
      ...group,
      category: translateText(group.category),
      skills: group.skills.map(translateText),
    })),
    languages: data.languages.map(translateText),
    highlights: data.highlights.map((highlight) => ({
      ...highlight,
      title: translateText(highlight.title),
      description: translateText(highlight.description),
    })),
  };
}
