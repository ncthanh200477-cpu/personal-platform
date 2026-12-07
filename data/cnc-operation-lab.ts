export interface CncOperationReference {
  code: string;
  title: string;
  detail: string;
  example?: string;
}

export interface CncOperationCycle {
  id: string;
  title: string;
  lines: { code: string; explanation: string }[];
}

export interface CncOperationStep {
  id: string;
  title: string;
  control: string;
  instructions: string[];
  checkpoint: string;
}

export interface CncOperationExamQuestion {
  id: string;
  kind: 'choice' | 'fill';
  prompt: string;
  answer: string;
  options?: string[];
  explanation: string;
}

export const latheSyntax: CncOperationReference[] = [
  {
    code: 'Txxxx',
    title: 'Gọi dao và offset',
    detail: 'Hai số đầu là vị trí ổ dao; hai số sau là số offset hình học tương ứng.',
    example: 'T0202 = vị trí dao 02 + offset 02',
  },
  {
    code: 'G96 S...',
    title: 'Tốc độ cắt không đổi',
    detail: 'S theo m/min. Cần đặt giới hạn tốc độ trục chính bằng G92 S... để tránh quá tốc.',
    example: 'G96 S180 G92 S2500',
  },
  {
    code: 'G97 S...',
    title: 'Tốc độ trục chính cố định',
    detail: 'S theo vòng/phút (rev/min). Tốc độ tính theo đường kính: n = 1000*Vc/(pi*D).',
    example: 'G97 S800',
  },
  {
    code: 'G95 F...',
    title: 'Lượng chạy dao theo vòng',
    detail: 'Lượng chạy dao F theo mm/rev (mm/vòng), thường dùng trong tiện.',
    example: 'G95 F0.2',
  },
  {
    code: 'G00 / G01',
    title: 'Chạy nhanh / nội suy đường thẳng',
    detail: 'G00 định vị nhanh; G01 chạy đường thẳng với lượng chạy dao F.',
    example: 'G00 X... Z...  ·  G01 X... Z... F...',
  },
  {
    code: 'G90 / G91',
    title: 'Tọa độ tuyệt đối / tương đối',
    detail: 'G90 lập trình theo gốc đang chọn; G91 lập trình theo lượng dịch chuyển. Trên một số hệ Fanuc tiện, G90 có thể mang chức năng chu trình tiện nên cần xác nhận model điều khiển.',
    example: 'G90 X25 Z-30  ·  G91 U-5 W-10',
  },
  {
    code: 'G02 / G03',
    title: 'Nội suy cung tròn',
    detail: 'G02 nội suy cung theo chiều kim đồng hồ; G03 ngược chiều kim đồng hồ theo mặt phẳng và quy ước controller.',
    example: 'G02 X... Z... R...  ·  G03 X... Z... R...',
  },
  {
    code: 'G01 X... Z... R...',
    title: 'Bo cung nhanh',
    detail: 'Dùng R để chỉ bán kính bo tại góc chuyển tiếp theo cú pháp được yêu cầu.',
  },
  {
    code: 'G01 X... Z... C...',
    title: 'Vát cạnh nhanh',
    detail: 'Dùng C để chỉ kích thước vát cạnh tại góc chuyển tiếp theo cú pháp được yêu cầu.',
  },
  {
    code: 'G41 / G42 / G40',
    title: 'Bù bán kính mũi dao',
    detail: 'G41/G42 bật bù trái/phải theo chiều chạy dao; G40 hủy bù. Kiểm tra hướng mũi dao và hình học thực tế.',
    example: 'G41 X... Z...  ·  G42 X... Z...  ·  G40',
  },
];

export const turningCycles: CncOperationCycle[] = [
  {
    id: 'facing',
    title: 'Vạt mặt',
    lines: [
      { code: 'G00 X... Z...', explanation: 'Đưa dao đến vị trí tiếp cận đã kiểm tra, ở ngoài phôi.' },
      { code: 'G01 Z0 F...', explanation: 'Tiến dao có kiểm soát đến mặt đầu Z0 theo lượng chạy dao đã xác minh.' },
      { code: 'G01 X0', explanation: 'Vạt mặt về tâm theo trục X; dùng điểm và chiều chạy phù hợp với bản vẽ.' },
      { code: 'G00 X... Z...', explanation: 'Rút dao về vị trí an toàn sau nguyên công.' },
    ],
  },
  {
    id: 'roughing-g73-u',
    title: 'Tiện thô · dạng G73 U... R...',
    lines: [
      { code: 'G73 U... R...', explanation: 'Khai báo lượng ăn dao/chiều sâu chu kỳ và lượng lùi dao theo định dạng của controller.' },
      { code: 'G73 P... Q... U+... W+... F...', explanation: 'Gọi biên dạng từ block P đến Q; U/W là lượng dư X/Z theo cú pháp đã nêu.' },
    ],
  },
  {
    id: 'roughing-g73-pq',
    title: 'Tiện thô · dạng G73 P... Q...',
    lines: [
      { code: 'G73 U... R...', explanation: 'Dòng thứ nhất thiết lập thông số chu kỳ tiện thô.' },
      { code: 'G73 P... Q... U+... W+...', explanation: 'Dòng thứ hai gọi đoạn biên dạng P–Q và để lại lượng dư gia công.' },
      { code: 'N... G01 X... Z...', explanation: 'Các block N trong đoạn P–Q mô tả biên dạng; cần khớp số block thực tế.' },
      { code: 'N... G01 X... Z...', explanation: 'Kết thúc biên dạng tại block Q; xác minh chiều chạy và giới hạn phôi.' },
    ],
  },
  {
    id: 'finishing-g72',
    title: 'Tiện tinh · G72 P... Q...',
    lines: [
      { code: 'G72 P... Q...', explanation: 'Gọi đoạn biên dạng từ block P đến block Q theo cú pháp được nêu trong giáo trình.' },
      { code: 'N... G01 X... Z...', explanation: 'Block P bắt đầu biên dạng tinh; tọa độ phải theo hệ X/Z và chuẩn đã thiết lập.' },
      { code: 'N... G01 X... Z...', explanation: 'Block Q kết thúc biên dạng. G72 có thể khác chức năng theo nhóm điều khiển; đối chiếu Fanuc 21M/0-T trước khi chạy.' },
    ],
  },
  {
    id: 'grooving-g77',
    title: 'Cắt rãnh · G77',
    lines: [
      { code: 'G77 X... Z... P... Q... R2', explanation: 'X/Z xác định vị trí cuối; P/Q và R2 là tham số chu kỳ theo định dạng trong yêu cầu.' },
      { code: 'F...', explanation: 'Đặt lượng chạy dao phù hợp với dao rãnh, vật liệu và giới hạn gá đặt.' },
    ],
  },
  {
    id: 'threading-g78',
    title: 'Tiện ren · G78',
    lines: [
      { code: 'G78 P020060 Q200 R0.2', explanation: 'Khai báo chu kỳ ren, lượng ăn dao nhỏ nhất và lượng dư tinh theo cấu hình controller.' },
      { code: 'G78 X12.72 Z-12 P640 Q100 F1', explanation: 'Ví dụ ren M14x1: X/Z là kích thước đích; P/Q là tham số chu kỳ; F1 là bước ren 1 mm/vòng.' },
      { code: 'G97 S...', explanation: 'Chọn tốc độ trục chính cố định phù hợp khi tiện ren; kiểm tra đồng bộ trục chính.' },
    ],
  },
  {
    id: 'deep-drilling-g83',
    title: 'Khoan lỗ sâu · G83',
    lines: [
      { code: 'G98 / G99', explanation: 'Chọn mặt phẳng hồi dao: vị trí ban đầu (G98) hoặc mặt phẳng an toàn R (G99).' },
      { code: 'G83 X0 Z-35 Q3000', explanation: 'Khoan chu kỳ nhấp tại X0 đến Z-35; Q3000 là bước khoan theo đơn vị/định dạng của máy.' },
      { code: 'G80', explanation: 'Hủy chu kỳ cố định trước khi chuyển sang thao tác khác.' },
    ],
  },
];

export const latheOperationSteps: CncOperationStep[] = [
  {
    id: 'lathe-home',
    title: 'Về chuẩn máy',
    control: 'REF → X+ → Z+',
    instructions: [
      'Chọn REF trên bảng điều khiển Fanuc 21M / 0-T.',
      'Quan sát vùng làm việc, xác nhận cửa/che chắn đóng và đường chạy trục thông thoáng.',
      'Đưa X+ về chuẩn trước, sau đó mới đưa Z+ về chuẩn theo trình tự bài học.',
    ],
    checkpoint: 'X và Z hiển thị đã về chuẩn máy; không có báo động.',
  },
  {
    id: 'lathe-tool-change',
    title: 'Thay dao',
    control: 'MDI → PROG → T0202 → Cycle Start',
    instructions: [
      'Chọn MDI, mở PROG và nhập block gọi dao T0202.',
      'Kiểm tra vị trí turret, dao lắp đúng ổ và mã offset tương ứng.',
      'Xác nhận vùng làm việc an toàn trước khi nhấn Cycle Start.',
    ],
    checkpoint: 'Turret ở đúng vị trí dao 02 và offset 02 được gọi.',
  },
  {
    id: 'lathe-spindle',
    title: 'Cho phôi quay',
    control: 'MDI → S800 M3 → Cycle Start',
    instructions: [
      'Xác nhận phôi được kẹp chắc, chìa khóa mâm cặp đã lấy ra và cửa bảo vệ đóng.',
      'Trong MDI nhập S800 M3, xác nhận chiều quay và giới hạn tốc độ phù hợp.',
      'Khởi động từ vị trí đứng an toàn, quan sát trục chính trước khi tiếp tục.',
    ],
    checkpoint: 'Trục chính quay đúng chiều và tốc độ yêu cầu; không có rung/va chạm.',
  },
  {
    id: 'lathe-work-zero',
    title: 'Xét chuẩn phôi bằng dao chuẩn T0202',
    control: 'POS → OFFSET / Work Shift → ORIGIN',
    instructions: [
      'Vạt mặt phôi; tại POS ghi lại Z_machine đúng thời điểm dao chạm mặt.',
      'Trong OFFSET trang Work Shift nhập Z = -Z_machine.',
      'Dùng ORIGIN để đặt Z_Relative = 0 cho mặt đầu.',
      'Tiện trụ chuẩn, đo đường kính X_đo; tại Offset/Geometry, ô G02 nhập X = X_machine - X_đo, Z = 0.',
    ],
    checkpoint: 'Đối chiếu lại dấu, đơn vị và số đo thực tế trước khi xác nhận offset.',
  },
  {
    id: 'lathe-secondary-tool',
    title: 'Đo dao phụ thứ 2 · T0404',
    control: 'T0404 → chạm mặt đầu / mặt trụ → G04',
    instructions: [
      'Gọi T0404 và xác nhận đúng dao phụ cùng offset 04.',
      'Chạm mặt đầu theo quy trình an toàn; ghi Z_Relative vào ô G04 theo bảng offset của bài học.',
      'Chạm mặt trụ, đo X_đo; nhập X = X_machine - X_đo vào G04.',
      'Rà lại giá trị và vị trí ô offset trước khi lưu.',
    ],
    checkpoint: 'Offset dao phụ được kiểm tra độc lập với dao chuẩn T0202.',
  },
  {
    id: 'lathe-graphics',
    title: 'Mô phỏng đường chạy',
    control: 'GRAPH / SIMULATION',
    instructions: [
      'Nạp chương trình và chọn chế độ mô phỏng/đồ họa theo máy.',
      'Đối chiếu phôi, biên dạng, chiều X/Z, dao và lượng dư.',
      'Dừng lại để kiểm tra mọi đường chạy sát mâm cặp, chấu kẹp hoặc vai phôi.',
    ],
    checkpoint: 'Không có va chạm hoặc chuyển động ngoài vùng gia công dự kiến.',
  },
  {
    id: 'lathe-edit',
    title: 'Sửa chương trình',
    control: 'EDIT → PROG',
    instructions: [
      'Chỉ sửa block đã xác định; kiểm tra số dòng, dấu âm/dương, X/Z, F, S và offset.',
      'So sánh lại nội dung sau chỉnh sửa với bản chương trình đã duyệt.',
      'Lưu chương trình rồi chạy mô phỏng lại từ đầu.',
    ],
    checkpoint: 'Chương trình đã sửa được rà soát và mô phỏng lại.',
  },
  {
    id: 'lathe-single-block',
    title: 'Chạy kiểm tra từng câu lệnh',
    control: 'MEM + SBL (Single Block)',
    instructions: [
      'Chọn MEM, bật SBL và xác nhận chế độ chạy thử theo quy trình của xưởng.',
      'Chạy từng block với người vận hành ở vị trí điều khiển; theo dõi vị trí và trạng thái.',
      'Dùng Feed Hold / Emergency Stop theo quy định nếu phát hiện bất thường; không đứng trong vùng nguy hiểm.',
    ],
    checkpoint: 'Các block đầu được xác nhận an toàn trước khi cân nhắc chạy tiếp.',
  },
];

export const millingSyntax: CncOperationReference[] = [
  { code: 'Txx M6', title: 'Gọi dao và thay dao', detail: 'Txx chọn dao; M6 gọi chu trình thay dao theo cấu hình máy.' },
  { code: 'G20 / G21', title: 'Đơn vị', detail: 'G20 chọn inch; G21 chọn mm. Xác nhận đơn vị của bản vẽ, offset và post.' },
  { code: 'G91 G28 Z0', title: 'Về chuẩn trục Z', detail: 'Đưa Z về chuẩn máy theo trình tự an toàn được yêu cầu; Z trước X/Y.' },
  { code: 'G91 G28 X0 Y0', title: 'Về chuẩn trục X/Y', detail: 'Sau khi Z đã rút về an toàn, đưa X/Y về chuẩn máy.' },
  { code: 'G17 / G18 / G19', title: 'Chọn mặt phẳng', detail: 'Lần lượt chọn mặt phẳng XY, XZ hoặc YZ.' },
  { code: 'G90 / G91', title: 'Tọa độ tuyệt đối / tương đối', detail: 'G90 theo gốc tọa độ đang chọn; G91 theo lượng dịch chuyển.', example: 'G90 X... Y...  ·  G91 X... Y...' },
  { code: 'G54–G59', title: 'Gốc tọa độ phôi', detail: 'Chọn một trong các hệ tọa độ phôi đã thiết lập và xác nhận trên máy.', example: 'G54  ·  G90 X... Y...' },
  { code: 'G43 Hxx / G44 Hxx / G49', title: 'Bù chiều dài dao', detail: 'G43/G44 gọi bù chiều dài dương/âm theo Hxx; G49 hủy bù.' },
  { code: 'G41 Dxx / G42 Dxx / G40', title: 'Bù bán kính dao', detail: 'G41/G42 bật bù trái/phải theo Dxx; G40 hủy bù bán kính.', example: 'G41 D01 X... Y...  ·  G42 D01 X... Y...  ·  G40' },
  { code: 'G16 / G15', title: 'Tọa độ cực', detail: 'G16 bật lập trình cực (X là bán kính, Y là góc quay theo yêu cầu); G15 hủy.', example: 'G16 X50 Y90  ·  G15' },
  { code: 'G90 G52 X... Y... Z...', title: 'Dời gốc cục bộ', detail: 'G52 thiết lập dời gốc cục bộ; G90 chỉ chế độ tuyệt đối cho các tọa độ tiếp theo.' },
  { code: 'M98 P...xxxx / M99', title: 'Gọi và kết thúc chương trình con', detail: 'M98 gọi chương trình con; bốn số cuối của P là tên chương trình, các số đứng trước là số lần lặp. M99 kết thúc chương trình con và trở về chương trình gọi.' },
];

export const holeCycles: CncOperationReference[] = [
  { code: 'G98', title: 'Hồi dao về vị trí ban đầu', detail: 'Sau chu kỳ, dao lùi về cao độ ban đầu.' },
  { code: 'G99', title: 'Hồi dao về mặt phẳng R', detail: 'Sau chu kỳ, dao lùi về mặt phẳng an toàn R.' },
  { code: 'G81 X... Y... Z... R... F...', title: 'Khoan cạn', detail: 'Chu trình khoan cơ bản; khai báo vị trí X/Y, chiều sâu Z, mặt phẳng R và lượng chạy dao F phù hợp.' },
  { code: 'G82 X... Y... Z... R... P... F...', title: 'Khoan có tạm dừng', detail: 'P là thời gian dừng đáy theo đơn vị và quy ước của controller; X/Y là vị trí lỗ, Z là chiều sâu, R là mặt phẳng an toàn.' },
  { code: 'G83 X... Y... Z... R... Q... F...', title: 'Khoan lỗ sâu', detail: 'Q khai báo bước khoan nhấp; xác nhận đơn vị, chiều sâu Z, mặt phẳng R và quy ước điều khiển.' },
  { code: 'G84 X... Y... Z... R... F...', title: 'Taro ren phải', detail: 'Chu trình taro ren phải; kiểm tra đồng bộ trục chính, vị trí lỗ và thông số taro.' },
  { code: 'G74 X... Y... Z... R... F...', title: 'Taro ren trái', detail: 'Chu trình taro ren trái theo hệ lệnh được yêu cầu; xác nhận đúng chiều quay và mặt phẳng hồi.' },
  { code: 'G80', title: 'Hủy chu trình cố định', detail: 'Hủy chu trình khoan/taro trước khi chuyển sang chuyển động khác.' },
];

export const subprogramExamples = [
  {
    number: 'O0010',
    title: 'Chương trình chính (mô phỏng)',
    lines: [
      { code: 'O0010', explanation: 'Tên chương trình chính.' },
      { code: 'G21 G17 G90 G54 G40 G49 G80', explanation: 'Thiết lập mm, mặt phẳng XY, tọa độ tuyệt đối, gốc phôi và trạng thái bù/chu trình.' },
      { code: 'T01 M6', explanation: 'Chọn dao 01 và gọi thay dao.' },
      { code: 'G91 G28 Z0', explanation: 'Về chuẩn Z trước.' },
      { code: 'G91 G28 X0 Y0', explanation: 'Sau đó mới về chuẩn X/Y.' },
      { code: 'G90', explanation: 'Trở lại tọa độ tuyệt đối.' },
      { code: 'M98 P0040011', explanation: 'Gọi O0011 lặp 4 lần: 004 là số lần lặp, 0011 là bốn số cuối.' },
      { code: 'M30', explanation: 'Kết thúc chương trình chính.' },
    ],
  },
  {
    number: 'O0011',
    title: 'Chương trình con (mô phỏng)',
    lines: [
      { code: 'O0011', explanation: 'Tên chương trình con được gọi từ O0010.' },
      { code: 'G90 G54', explanation: 'Chọn tọa độ tuyệt đối và gốc phôi; phải khớp với chương trình chính.' },
      { code: 'G00 X... Y...', explanation: 'Định vị đến vị trí lỗ đã xác minh.' },
      { code: 'G98 G81 Z... R... F...', explanation: 'Khoan chu kỳ G81 và hồi về mặt phẳng ban đầu theo G98.' },
      { code: 'G80', explanation: 'Hủy chu trình cố định.' },
      { code: 'M99', explanation: 'Kết thúc chương trình con và trở về chương trình gọi.' },
    ],
  },
];

export const millingOperationSteps: CncOperationStep[] = [
  {
    id: 'mill-startup',
    title: 'Khởi động và kiểm tra máy',
    control: 'POWER → kiểm tra trạng thái',
    instructions: [
      'Khởi động máy theo tài liệu máy; kiểm tra E-stop, cửa bảo vệ, áp suất và báo động.',
      'Xác nhận dao, holder, phôi và đồ gá đã được lắp chắc chắn.',
      'Giữ khu vực bàn máy thông thoáng; không đưa tay vào vùng làm việc khi máy có thể chuyển động.',
    ],
    checkpoint: 'Máy sẵn sàng, không có báo động và cửa/che chắn đúng trạng thái.',
  },
  {
    id: 'mill-reference',
    title: 'Về chuẩn máy',
    control: 'REF / ZERO RETURN',
    instructions: [
      'Chọn REF theo quy trình máy và kiểm tra trục cần về chuẩn.',
      'Dùng trình tự trục an toàn của máy; nếu chương trình dùng G28 thì đưa Z về trước X/Y.',
    ],
    checkpoint: 'Các trục được xác nhận đã về chuẩn, tọa độ máy hiển thị hợp lệ.',
  },
  {
    id: 'mill-fixture',
    title: 'Kiểm tra và gá phôi',
    control: 'JOG / HANDLE · STEP',
    instructions: [
      'Làm sạch mặt bàn, phôi và đồ gá; rà độ phẳng và độ vuông theo phương pháp của xưởng.',
      'Dùng giấy mỏng thấm ướt và chế độ STEP bước 10 như trong bài thực hành để xác định tiếp xúc.',
      'Giữ tay ngoài vùng chuyển động; chỉ thao tác với trục theo quy trình huấn luyện và che chắn.',
    ],
    checkpoint: 'Phôi được gá chắc và mặt chuẩn được xác định.',
  },
  {
    id: 'mill-set-x',
    title: 'Xét chuẩn X/Y tại góc phôi',
    control: 'G54 · X_Machine ± R',
    instructions: [
      'Chạm cạnh phôi bằng dụng cụ rà phù hợp và xác định bán kính R của dụng cụ.',
      'Tính X/Y theo dấu và hướng tiếp cận: X_Machine ± R; xác định tương tự cho Y.',
      'Ghi giá trị vào đúng ô G54, đối chiếu dấu và đơn vị trước khi xác nhận.',
    ],
    checkpoint: 'Offset G54 X/Y khớp với góc chuẩn đã chọn.',
  },
  {
    id: 'mill-center',
    title: 'Hoặc xét chuẩn tại tâm',
    control: 'G54 · X_Relative / 2',
    instructions: [
      'Khi xác định chuẩn tâm, dùng X_Relative / 2 để tính vị trí tâm theo phương X.',
      'Đối chiếu tọa độ tương đối và vị trí phôi; nhập vào đúng ô G54.',
    ],
    checkpoint: 'Tâm phôi và offset G54 được kiểm tra độc lập.',
  },
  {
    id: 'mill-tool-length',
    title: 'Đo chiều dài dao',
    control: 'OFFSET / TOOL GEOMETRY · Hxx',
    instructions: [
      'Đo dao theo quy trình của máy và dụng cụ đo đang dùng.',
      'Ghi Hxx = Z_Relative vào đúng số H tương ứng với dao.',
      'Xác nhận quy ước chiều dài dao, đơn vị và trạng thái G43/G49.',
    ],
    checkpoint: 'Offset chiều dài Hxx đã được đối chiếu với dao đang lắp.',
  },
  {
    id: 'mill-dry-run',
    title: 'Chạy thử vị trí và chiều dài dao',
    control: 'G90 G54 G0 X0 Y0 · G43 Hxx Z20',
    instructions: [
      'Mô phỏng trước; sau đó kiểm tra vị trí tiếp cận an toàn theo quy trình xưởng.',
      'Chạy thử từng block với SINGLE BLOCK và quan sát DIST. TO GO.',
      'Xác nhận Z20 là cao độ an toàn trong setup cụ thể, không mặc định an toàn cho mọi gá đặt.',
    ],
    checkpoint: 'Vị trí X0 Y0 và Z20 không va chạm theo mô phỏng và kiểm tra tại máy.',
  },
  {
    id: 'mill-simulation',
    title: 'Mô phỏng toàn bộ chương trình',
    control: 'GRAPH / VERIFY',
    instructions: [
      'Kiểm tra thứ tự dao, tốc độ, lượng chạy dao, G54, Hxx và đường chạy.',
      'Xem DIST. TO GO và trạng thái modal ở các đoạn quan trọng.',
      'Dừng nếu thấy va chạm, tọa độ bất thường hoặc đường chạy ngoài vùng phôi.',
    ],
    checkpoint: 'Toàn bộ đường chạy và các giá trị modal đã được rà soát.',
  },
  {
    id: 'mill-memory',
    title: 'Chạy chương trình MEM',
    control: 'MEM + SINGLE BLOCK',
    instructions: [
      'Chọn MEM và SINGLE BLOCK; xác nhận override theo quy định đào tạo/xưởng.',
      'Theo dõi từng block đầu, khoảng hở dao và màn hình DIST. TO GO.',
      'Chỉ chuyển bước khi người hướng dẫn/người vận hành xác nhận điều kiện an toàn.',
    ],
    checkpoint: 'Các block đầu tiên được kiểm tra và không có dấu hiệu bất thường.',
  },
  {
    id: 'mill-end',
    title: 'Cất dao và tắt máy',
    control: 'T01 → vị trí an toàn → POWER OFF',
    instructions: [
      'Kết thúc chương trình, rút dao về vị trí an toàn và gọi/cất dao T01 theo quy trình máy.',
      'Chờ trục chính dừng hẳn; thu dọn phoi bằng dụng cụ phù hợp, không dùng tay.',
      'Tắt máy theo hướng dẫn của xưởng và ghi nhận bất thường nếu có.',
    ],
    checkpoint: 'Dao được cất, trục chính dừng và máy được tắt đúng quy trình.',
  },
];

export const cncOperationExam: CncOperationExamQuestion[] = [
  {
    id: 'tool-call-t0202',
    kind: 'choice',
    prompt: 'Theo quy ước Txxxx trong bài học, T0202 có nghĩa là gì?',
    answer: 'Ổ dao 02 và offset 02',
    options: ['Ổ dao 02 và offset 02', 'Ổ dao 20 và offset 02', 'Ổ dao 02 và offset 20', 'Dao 20, không gọi offset'],
    explanation: 'Hai chữ số đầu là vị trí ổ dao; hai chữ số cuối là số offset.',
  },
  {
    id: 'g96-units',
    kind: 'fill',
    prompt: 'G96 S... dùng tốc độ cắt có đơn vị nào?',
    answer: 'm/min',
    explanation: 'Trong quy ước được nêu, G96 S là tốc độ cắt bề mặt, tính bằng m/min.',
  },
  {
    id: 'g92-limit',
    kind: 'choice',
    prompt: 'Khi tiện G96, lệnh nào dùng để đặt giới hạn vòng quay trục chính?',
    answer: 'G92 S...',
    options: ['G92 S...', 'G95 F...', 'G40', 'G80'],
    explanation: 'G92 S... giới hạn tốc độ trục chính tối đa khi dùng tốc độ cắt không đổi.',
  },
  {
    id: 'g97-formula',
    kind: 'choice',
    prompt: 'Công thức tính n khi dùng G97 theo đường kính D và tốc độ cắt Vc là gì?',
    answer: 'n = 1000*Vc/(pi*D)',
    options: ['n = 1000*Vc/(pi*D)', 'n = pi*D/(1000*Vc)', 'n = Vc*D/1000', 'n = 1000*pi*D/Vc'],
    explanation: 'n = 1000*Vc/(pi*D), trong đó n là rev/min, Vc là m/min và D là đường kính.',
  },
  {
    id: 'g95-units',
    kind: 'fill',
    prompt: 'G95 quy định lượng chạy dao F theo đơn vị nào?',
    answer: 'mm/rev',
    explanation: 'G95 dùng lượng chạy dao theo mỗi vòng quay: mm/rev.',
  },
  {
    id: 'home-sequence',
    kind: 'choice',
    prompt: 'Theo trình tự về chuẩn an toàn được nêu cho máy phay, trục nào về trước?',
    answer: 'Z trước, sau đó X/Y',
    options: ['Z trước, sau đó X/Y', 'X/Y trước, sau đó Z', 'Tất cả trục đồng thời', 'Chỉ trục Y'],
    explanation: 'Dùng G91 G28 Z0 trước, rồi G91 G28 X0 Y0.',
  },
  {
    id: 'lathe-x-offset',
    kind: 'fill',
    prompt: 'Khi xét chuẩn trụ tiện, công thức nhập X vào Geometry là ____.',
    answer: 'X_machine-X_đo',
    explanation: 'Theo trình tự nêu: X = X_machine - X_đo; nhập Z = 0 vào ô tương ứng.',
  },
  {
    id: 'lathe-z-shift',
    kind: 'fill',
    prompt: 'Sau khi vạt mặt, Work Shift nhập Z bằng ____.',
    answer: '-Z_machine',
    explanation: 'Lấy Z_machine tại thời điểm chạm mặt rồi nhập giá trị đối dấu Z = -Z_machine.',
  },
  {
    id: 'g98-g99',
    kind: 'choice',
    prompt: 'Lệnh nào hồi dao về mặt phẳng R thay vì vị trí ban đầu?',
    answer: 'G99',
    options: ['G99', 'G98', 'G80', 'G90'],
    explanation: 'G98 hồi về vị trí ban đầu; G99 hồi về mặt phẳng an toàn R.',
  },
  {
    id: 'g83-q',
    kind: 'fill',
    prompt: 'Trong chu trình khoan sâu G83, tham số nào chỉ bước khoan nhấp?',
    answer: 'Q',
    explanation: 'Q là tham số bước khoan nhấp; xác nhận cách nhập và đơn vị theo controller.',
  },
  {
    id: 'g82-p',
    kind: 'choice',
    prompt: 'Trong G82, P được dùng cho thông số nào theo nội dung bài học?',
    answer: 'Thời gian tạm dừng, đơn vị ms',
    options: ['Thời gian tạm dừng, đơn vị ms', 'Bán kính dao', 'Tốc độ cắt m/min', 'Số offset chiều dài'],
    explanation: 'G82 dùng P cho thời gian dừng đáy, tính bằng mili giây (ms) theo yêu cầu.',
  },
  {
    id: 'g84',
    kind: 'choice',
    prompt: 'Chu trình taro ren phải được nêu trong bảng lệnh là gì?',
    answer: 'G84',
    options: ['G84', 'G74', 'G83', 'G80'],
    explanation: 'Theo hệ lệnh được nêu: G84 taro ren phải, G74 taro ren trái.',
  },
  {
    id: 'g73',
    kind: 'choice',
    prompt: 'Cặp lệnh nào dùng cho dạng tiện thô G73 được yêu cầu?',
    answer: 'G73 U... R... và G73 P... Q... U+... W+...',
    options: [
      'G73 U... R... và G73 P... Q... U+... W+...',
      'G81 P... Q... và G80',
      'G41 D... và G40',
      'G98 G83 X0 Z... Q...',
    ],
    explanation: 'Dạng G73 gồm dòng tham số chu kỳ và dòng gọi biên dạng P–Q với lượng dư U/W.',
  },
  {
    id: 'm98-parse',
    kind: 'choice',
    prompt: 'Với M98 P0040080, lệnh gọi lặp bao nhiêu lần và chương trình con nào?',
    answer: '4 lần, O0080',
    options: ['4 lần, O0080', '40 lần, O0800', '8 lần, O0040', '1 lần, O0080'],
    explanation: 'Bốn số cuối là số chương trình con (0080); phần đứng trước là số lần lặp (004 = 4).',
  },
  {
    id: 'm99',
    kind: 'fill',
    prompt: 'Lệnh kết thúc chương trình con và trở về chương trình gọi là ____.',
    answer: 'M99',
    explanation: 'M99 kết thúc chương trình con và quay về chương trình gọi; M30 kết thúc chương trình chính.',
  },
];

export interface CncToolpathSample {
  id: string;
  title: string;
  machine: 'lathe' | 'mill';
  lines: string[];
}

export const cncToolpathSamples: CncToolpathSample[] = [
  {
    id: 'lathe-profile',
    title: 'Mẫu 1 · Tiện biên dạng G00–G03, R/C',
    machine: 'lathe',
    lines: [
      'O0101 (LATHE PROFILE SIMULATION)',
      'T0202',
      'G21 G90 G97 S800 F0.2',
      'M03',
      'M08',
      'G00 X40 Z5',
      'G01 Z0 F0.2',
      'G01 X30 Z-5',
      'G01 X25 Z-7 C2',
      'G02 X20 Z-15 R8',
      'G03 X30 Z-25 R10',
      'G00 X50 Z5',
      'M05',
      'M09',
      'M30',
    ],
  },
  {
    id: 'lathe-rough-finish',
    title: 'Mẫu 2 · Tiện thô G73 nhiều lớp, tinh G72',
    machine: 'lathe',
    lines: [
      'O0102 (ROUGH AND FINISH SIMULATION)',
      'T0202',
      'G21 G90',
      'M03',
      'M08',
      'G96 S180',
      'G92 S2500',
      'G00 X42 Z2',
      'G73 U2 R1',
      'G73 P60 Q75 U0.4 W0.1 F0.2',
      'N60 G00 X34 Z0',
      'N65 G01 Z-10 F0.2',
      'N70 G01 X24 Z-10',
      'N75 G01 Z-30',
      'G42',
      'G72 P60 Q75',
      'G40',
      'G00 X50 Z5',
      'M05',
      'M09',
      'M30',
    ],
  },
  {
    id: 'lathe-thread',
    title: 'Mẫu 3 · Ren M14x1 G78 và khoan sâu G83',
    machine: 'lathe',
    lines: [
      'O0103 (THREAD AND DEEP DRILL SIMULATION)',
      'T0202',
      'G97 S300',
      'M03',
      'M08',
      'G00 X16 Z2',
      'G78 P020060 Q200 R0.2',
      'G78 X12.72 Z-12 P640 Q100 F1',
      'G00 X20 Z5',
      'T0404',
      'G98 G83 X0 Z-35 R2 Q3000 F0.12',
      'G00 X40 Z5',
      'M05',
      'M09',
      'M30',
    ],
  },
  {
    id: 'mill-compensation',
    title: 'Mẫu 1 · Phay biên dạng G41/G42, G90/G91',
    machine: 'mill',
    lines: [
      'O0012 (MILL PROFILE AND COMPENSATION)',
      'G21 G90 G17 G54',
      'T01 M06',
      'M03',
      'M08',
      'G00 X5 Y5 Z20',
      'G01 Z-2 F100',
      'G41 D02',
      'G01 X45 Y5 F250',
      'G01 X45 Y45',
      'G01 X5 Y45',
      'G01 X5 Y5',
      'G40',
      'G42 D02',
      'G01 X45 Y45',
      'G01 X5 Y45',
      'G40',
      'G91 G01 X40 Y0',
      'G90',
      'G00 Z20',
      'M05',
      'M09',
      'M30',
    ],
  },
  {
    id: 'mill-hole-cycles',
    title: 'Mẫu 2 · G81/G82/G83 và hồi dao G98/G99',
    machine: 'mill',
    lines: [
      'O0013 (HOLE CYCLE SIMULATION)',
      'G21 G90 G17 G54',
      'T03 M06',
      'M03',
      'M08',
      'G00 X10 Y10 Z20',
      'G98 G81 X10 Y10 Z-12 R2 F120',
      'G99 G82 X25 Y10 Z-12 R2 P800 F100',
      'G98 G83 X40 Y10 Z-18 R2 Q3000 F120',
      'G99 G83 X10 Y30 Z-18 R2 Q3000',
      'G80',
      'G00 Z20',
      'M05',
      'M09',
      'M30',
    ],
  },
  {
    id: 'mill-subprogram',
    title: 'Mẫu 3 · O0010/O0011, M98/M99, G68/G51',
    machine: 'mill',
    lines: [
      'O0010 (MAIN PROGRAM · FOUR CORNERS)',
      'G21 G90 G17 G54',
      'T01 M06',
      'M03',
      'M08',
      'G00 X0 Y0 Z20',
      'G68 X25 Y25 R0',
      'M98 P0011',
      'G68 X25 Y25 R90',
      'M98 P0011',
      'G68 X25 Y25 R270',
      'M98 P0011',
      'G69',
      'G51 X25 Y25 P-1',
      'M98 P0011',
      'G50',
      'M05',
      'M09',
      'M30',
      'O0011 (SUBPROGRAM · ONE CORNER)',
      'G00 X5 Y5 Z5',
      'G01 Z-2 F100',
      'G01 X15 Y5 F220',
      'G01 X15 Y15',
      'G01 X5 Y15',
      'G01 X5 Y5',
      'G00 Z20',
      'M99',
    ],
  },
];
