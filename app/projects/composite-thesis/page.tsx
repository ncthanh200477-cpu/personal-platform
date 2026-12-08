import type { Metadata } from 'next';
import CompositeThesisCaseStudy from '@/components/CompositeThesisCaseStudy';

export const metadata: Metadata = {
  title: 'Carbon/Epoxy Composite Thesis | Nguyễn Công Thành',
  description:
    'Case study về chế tạo mẫu composite carbon/epoxy, thử nghiệm cơ tính và tối ưu hóa quy trình bằng Taguchi, RSM và ANN.',
};

export default function CompositeThesisPage() {
  return <CompositeThesisCaseStudy />;
}
