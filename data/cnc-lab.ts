// Kho học liệu và ngân hàng câu hỏi của CNC & Mastercam Interactive Lab.
// Để xuất bản nội dung thật, điền videoUrl và materialUrl bằng URL video/tài liệu.
// File nội bộ đặt trong public/downloads thì dùng URL dạng /downloads/ten-file.pdf.
// Không dùng URL giả.
export interface CncLesson {
  id: string;
  category: string;
  title: string;
  summary: string;
  cheatSheet: string[];
  videoUrl: string;
  materialUrl: string;
  materialLabel: string;
}

export interface BugScenario {
  id: string;
  title: string;
  context: string;
  codeLines: string[];
  bugLine: number;
  explanation: string;
}

export interface CncQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const cncLessons: CncLesson[] = [
  {
    id: 'gcode-safe-start',
    category: 'G-CODE TAY · NỀN TẢNG',
    title: 'Cấu trúc chương trình và Safe Start',
    summary:
      'Nhận diện các lệnh modal, thiết lập hệ tọa độ và trạng thái ban đầu trước khi chạy một nguyên công phay.',
    cheatSheet: [
      'G21/G20 chọn đơn vị mm/inch; kiểm tra đúng theo bản vẽ và thiết lập máy.',
      'G90/G91 chọn tọa độ tuyệt đối/tương đối; trạng thái modal tiếp tục có hiệu lực.',
      'G17, G40, G49, G80 thường được đưa vào dòng khởi tạo để xác lập mặt phẳng và hủy bù/chu trình cũ.',
      'G54 chọn gốc phôi; cần đối chiếu offset thực tế trước khi chạy.',
    ],
    videoUrl: '',
    materialUrl: '',
    materialLabel: 'PDF · Bài tập Safe Start (.pdf)',
  },
  {
    id: 'tool-compensation',
    category: 'G-CODE TAY · BÙ DAO',
    title: 'Bù chiều dài dao G43 và bù bán kính G41/G42',
    summary:
      'Phân biệt bù chiều dài theo offset H với bù bán kính theo offset D; nhận biết thời điểm kích hoạt và hủy bù an toàn.',
    cheatSheet: [
      'G43 Hxx gọi bù chiều dài dao theo bảng offset H của máy.',
      'G41/G42 bật bù bán kính trái/phải theo hướng chạy dao; Dxx gọi offset bán kính.',
      'Tạo đoạn lead-in/lead-out đủ dài khi bật hoặc tắt bù bán kính.',
      'G49 hủy bù chiều dài; G40 hủy bù bán kính trước khi kết thúc nguyên công.',
    ],
    videoUrl: '',
    materialUrl: '',
    materialLabel: 'PDF · Phiếu thực hành bù dao (.pdf)',
  },
  {
    id: 'mastercam-2d',
    category: 'MASTERCAM · 2D',
    title: '2D Contour và Dynamic Mill',
    summary:
      'Chọn chuỗi hình học, thiết lập phôi và so sánh đường chạy dao contour với chiến lược phay phá Dynamic Mill.',
    cheatSheet: [
      '2D Contour bám theo chuỗi biên dạng đã chọn; kiểm tra chiều chạy dao và bù cutter compensation.',
      'Dynamic Mill điều chỉnh đường chạy để duy trì mức ăn dao ổn định trong vùng phay phá.',
      'Thiết lập stock, depth cuts và lead-in/out phù hợp với dao, vật liệu và đồ gá.',
      'Backplot và Verify đường chạy trước khi xuất mã NC.',
    ],
    videoUrl: '',
    materialUrl: '',
    materialLabel: 'MASTERCAM · Bài thực hành 2D (.mcam / .pdf)',
  },
  {
    id: 'mastercam-3d',
    category: 'MASTERCAM · 3D',
    title: 'OptiRough và kiểm tra phôi 3D',
    summary:
      'Lập nguyên công phá thô 3D dựa trên mô hình, kiểm tra lượng dư và mô phỏng quá trình bóc vật liệu.',
    cheatSheet: [
      'OptiRough phù hợp cho phá thô 3D theo vùng gia công và phôi được khai báo.',
      'Xác nhận model, stock model, giới hạn gia công và hướng trục dao.',
      'Chọn dao, bước xuống dao và lượng dư dựa trên khuyến nghị dụng cụ cắt.',
      'Dùng Verify/stock comparison để tìm va chạm, vùng còn dư và sai lệch trước khi post.',
    ],
    videoUrl: '',
    materialUrl: '',
    materialLabel: 'MASTERCAM · Bài thực hành 3D (.mcam / .pdf)',
  },
];

export const bugScenarios: BugScenario[] = [
  {
    id: 'missing-g43',
    title: 'Thiếu bù chiều dài dao',
    context: 'Chương trình gọi dao mới nhưng đi xuống chiều sâu cắt mà chưa gọi offset chiều dài.',
    codeLines: [
      'G21 G17 G90 G40 G49 G80',
      'T01 M06',
      'G54',
      'S2500 M03',
      'G00 X0 Y0',
      'G00 Z50',
      'M08',
      'G01 Z-5 F150',
      'G01 X50 F300',
      'M30',
    ],
    bugLine: 8,
    explanation:
      'Trước khi tiến dao vào chiều sâu, cần kiểm tra và gọi bù chiều dài phù hợp, thường là G43 H01 theo quy ước offset của máy. Thiếu bù có thể khiến vị trí Z thực tế không như dự kiến. Luôn xác nhận bảng offset và mô phỏng trên đúng post/controller.',
  },
  {
    id: 'wrong-distance-mode',
    title: 'Nhầm chế độ tọa độ tuyệt đối/tương đối',
    context: 'Các tọa độ X/Y bên dưới được viết theo gốc G54 nhưng chế độ gia số đang được bật.',
    codeLines: [
      'G21 G17 G90 G40 G49 G80',
      'G91',
      'T02 M06',
      'G54',
      'S1800 M03',
      'G00 X10 Y10',
      'G00 Z5',
      'G01 Z-2 F100',
      'G01 X40 Y0 F300',
      'M30',
    ],
    bugLine: 2,
    explanation:
      'G91 làm tọa độ tiếp theo được hiểu là lượng dịch chuyển tương đối từ vị trí hiện tại. Với chương trình này các điểm X/Y được khai báo theo gốc phôi, nên cần dùng G90 và kiểm tra lại toàn bộ tọa độ trước khi chạy.',
  },
  {
    id: 'forgot-g40',
    title: 'Quên hủy bù bán kính dao',
    context: 'G41 được bật khi vào biên dạng nhưng dao chạy rapid rời chi tiết khi bù vẫn còn hiệu lực.',
    codeLines: [
      'G21 G17 G90 G40 G49 G80',
      'T03 M06',
      'G54',
      'S2200 M03',
      'G00 X-5 Y-5',
      'G01 Z-8 F120',
      'G41 D03 X0 Y0 F220',
      'G01 X40 Y0',
      'G00 Z50',
      'M30',
    ],
    bugLine: 9,
    explanation:
      'G41 vẫn còn hiệu lực ở dòng này. Cần tạo đoạn thoát dao phù hợp rồi hủy bù bằng G40 trước khi rút dao hoặc chuyển vị trí. Hình học lead-out và khoảng hở phải được kiểm tra theo dao, controller và đồ gá thực tế.',
  },
  {
    id: 'wrong-units',
    title: 'Sai hệ đơn vị',
    context: 'Bản vẽ và tọa độ chương trình dùng milimét, nhưng dòng khởi tạo lại chọn inch.',
    codeLines: [
      'G20 G17 G90 G40 G49 G80',
      'T04 M06',
      'G54',
      'S1600 M03',
      'G00 X25 Y10',
      'G00 Z5',
      'G01 Z-1.5 F100',
      'G01 X75 F240',
      'G00 Z50',
      'M30',
    ],
    bugLine: 1,
    explanation:
      'G20 chọn inch, còn tọa độ đang được ghi theo mm. Dùng sai hệ đơn vị có thể làm kích thước đường chạy sai nghiêm trọng. Chọn G21 cho hệ mm (hoặc G20 nếu toàn bộ setup là inch), rồi xác minh đơn vị máy, post và phôi.',
  },
  {
    id: 'rapid-into-stock',
    title: 'Dùng chạy nhanh để đi vào vật liệu',
    context: 'Trục Z đi thẳng vào chiều sâu cắt bằng chuyển động rapid thay vì tiến dao có kiểm soát.',
    codeLines: [
      'G21 G17 G90 G40 G49 G80',
      'T05 M06',
      'G54',
      'S2000 M03',
      'G00 X20 Y20',
      'G00 Z5',
      'M08',
      'G00 Z-8',
      'G01 X60 F250',
      'M30',
    ],
    bugLine: 8,
    explanation:
      'G00 là chạy nhanh, không phải chuyển động cắt có lượng chạy dao được kiểm soát. Nếu điểm Z-8 nằm trong phôi, hãy dùng chuyển động tiến dao phù hợp (ví dụ G01 với F đã xác minh) và kiểm tra cách tiếp cận, chiều sâu, dao và vật liệu trong mô phỏng.',
  },
];

export const cncQuizQuestions: CncQuizQuestion[] = [
  {
    id: 'g90',
    question: 'G90 thường chọn chế độ tọa độ nào?',
    options: ['Tọa độ tuyệt đối', 'Tọa độ tương đối', 'Hủy bù bán kính', 'Chọn mặt phẳng XY'],
    correctIndex: 0,
    explanation:
      'G90 chọn lập trình tọa độ tuyệt đối theo hệ tọa độ đang hoạt động. G91 là chế độ tương đối/gia số. Luôn xác nhận trạng thái modal khi đọc một chương trình đang chạy.',
  },
  {
    id: 'g43-h',
    question: 'Trong quy ước phổ biến của máy phay, G43 Hxx dùng để làm gì?',
    options: [
      'Gọi bù chiều dài dao theo offset H',
      'Gọi bù bán kính dao theo offset D',
      'Hủy mọi chu trình khoan',
      'Đổi chiều quay trục chính',
    ],
    correctIndex: 0,
    explanation:
      'G43 kích hoạt bù chiều dài dao dương; Hxx chọn ô offset chiều dài tương ứng. Cách khai báo cụ thể và quy trình an toàn phụ thuộc controller, post và thiết lập máy.',
  },
  {
    id: 'g40',
    question: 'G40 có chức năng chính nào?',
    options: [
      'Hủy bù bán kính dao',
      'Hủy bù chiều dài dao',
      'Chuyển sang tọa độ tương đối',
      'Bật tưới nguội',
    ],
    correctIndex: 0,
    explanation:
      'G40 hủy bù bán kính dao (G41/G42). Cần có đoạn vào/ra phù hợp để bật hoặc hủy bù mà không tạo chuyển động ngoài ý muốn.',
  },
  {
    id: 'm03',
    question: 'M03 thường điều khiển trạng thái nào của trục chính?',
    options: [
      'Quay thuận chiều kim đồng hồ',
      'Quay ngược chiều kim đồng hồ',
      'Dừng trục chính',
      'Thay dao tự động',
    ],
    correctIndex: 0,
    explanation:
      'M03 thường yêu cầu trục chính quay thuận; M04 thường quay ngược và M05 dừng trục chính. Chiều quay thực tế còn phụ thuộc loại dao và cấu hình máy.',
  },
  {
    id: 'm06',
    question: 'M06 thường được dùng để làm gì trong chương trình phay?',
    options: ['Thay dao', 'Bật trục chính', 'Kết thúc chương trình', 'Bật bù bán kính'],
    correctIndex: 0,
    explanation:
      'M06 thường gọi chu trình thay dao, thường kết hợp với lệnh chọn dao T. Quy trình thay dao và vị trí an toàn cần theo tài liệu máy.',
  },
  {
    id: 'dynamic-mill',
    question: 'Lợi ích điển hình của chiến lược Dynamic Mill trong Mastercam là gì?',
    options: [
      'Điều chỉnh đường chạy để duy trì mức ăn dao ổn định khi phá 2D',
      'Tự động đo chiều dài dao trên máy',
      'Thay thế hoàn toàn thao tác Verify',
      'Chỉ tạo đường chạy tiện ren',
    ],
    correctIndex: 0,
    explanation:
      'Dynamic Mill tạo đường chạy phá 2D thích ứng với vùng vật liệu để kiểm soát mức ăn dao và tải dao tốt hơn. Cần xác minh hình học, stock, holder, thông số cắt và năng lực máy.',
  },
  {
    id: 'optirough',
    question: 'OptiRough trong Mastercam thường được dùng cho loại nguyên công nào?',
    options: [
      'Phá thô 3D dựa trên mô hình và stock',
      'Đo kiểm tự động bằng đầu dò',
      'Tạo bản vẽ 2D',
      'Lập trình chu trình thay dao',
    ],
    correctIndex: 0,
    explanation:
      'OptiRough là chiến lược phá thô 3D. Cần thiết lập đúng mô hình, stock, vùng gia công và lượng dư; sau đó kiểm tra va chạm và phần vật liệu còn lại bằng Verify/stock comparison.',
  },
  {
    id: '2d-contour',
    question: '2D Contour phù hợp nhất với tác vụ nào?',
    options: [
      'Gia công dọc theo chuỗi biên dạng 2D được chọn',
      'Phá thô toàn bộ mô hình 3D',
      'Tự động thiết kế đồ gá',
      'Tạo chương trình PLC',
    ],
    correctIndex: 0,
    explanation:
      '2D Contour tạo đường chạy theo chuỗi biên dạng được chọn. Chiều chạy, bù dao, lead-in/out và chiều sâu cần được xem lại trong mô phỏng trước khi post mã.',
  },
];
