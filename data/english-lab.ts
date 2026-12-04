export interface EnglishVocabulary {
  term: string;
  meaning: string;
}

export interface EnglishDialogue {
  id: string;
  question: string;
  answer: string;
  questionVi: string;
  answerVi: string;
  vocab: EnglishVocabulary[];
  startTime: number;
}

export interface EnglishScenario {
  id: string;
  title: string;
  startTime: number;
  dialogues: EnglishDialogue[];
}

export interface EnglishTopic {
  id: string;
  title: string;
  description: string;
  videoId: string;
  materialUrl: string;
  materialLabel: string;
  scenarios: EnglishScenario[];
}

const dialogue = (
  id: string,
  question: string,
  answer: string,
  questionVi: string,
  answerVi: string,
  vocab: EnglishVocabulary[],
  startTime: number
): EnglishDialogue => ({
  id,
  question,
  answer,
  questionVi,
  answerVi,
  vocab,
  startTime,
});

export const englishTopics: EnglishTopic[] = [
  {
    id: 'travel-airport',
    title: 'Tiếng Anh Giao Tiếp Du Lịch & Sân Bay',
    description:
      'Thực hành những mẫu câu thiết yếu trong hành trình từ nhập cảnh, lên máy bay đến khách sạn, nhà hàng và mua sắm.',
    videoId: 'XeHFrxbHMm0',
    materialUrl: '',
    materialLabel: 'Tải bộ tài liệu thực hành giao tiếp (.pdf)',
    scenarios: [
      {
        id: 'immigration',
        title: 'Nhập cảnh',
        startTime: 0,
        dialogues: [
          dialogue('immigration-purpose', 'What is the purpose of your visit?', "I'm here to travel.", 'Mục đích chuyến thăm của bạn là gì?', 'Tôi đến đây để du lịch.', [{ term: 'purpose of your visit', meaning: 'mục đích chuyến thăm' }, { term: 'travel', meaning: 'du lịch' }], 0),
          dialogue('immigration-stay', 'How long do you intend to stay?', 'I plan to stay for one week.', 'Bạn dự định ở lại bao lâu?', 'Tôi dự định ở lại một tuần.', [{ term: 'intend to stay', meaning: 'dự định ở lại' }, { term: 'one week', meaning: 'một tuần' }], 0),
          dialogue('immigration-hotel', 'Where will you be staying?', "I'm staying at the new hotel in Tokyo.", 'Bạn sẽ lưu trú ở đâu?', 'Tôi sẽ ở khách sạn mới tại Tokyo.', [{ term: 'be staying', meaning: 'đang/sẽ lưu trú' }, { term: 'hotel', meaning: 'khách sạn' }], 0),
          dialogue('immigration-first-time', 'Is this your first time visiting?', 'Yes, this is my first time.', 'Đây có phải lần đầu bạn đến đây không?', 'Vâng, đây là lần đầu tiên của tôi.', [{ term: 'first time', meaning: 'lần đầu tiên' }, { term: 'visiting', meaning: 'đến thăm' }], 0),
          dialogue('immigration-declare', 'Do you have anything to declare?', 'Yes, I have over ten thousand dollars in cash.', 'Bạn có gì cần khai báo không?', 'Có, tôi mang hơn mười nghìn đô la tiền mặt.', [{ term: 'declare', meaning: 'khai báo (hải quan)' }, { term: 'in cash', meaning: 'bằng tiền mặt' }], 0),
        ],
      },
      {
        id: 'airport-check-in',
        title: 'Quầy thủ tục sân bay',
        startTime: 149,
        dialogues: [
          dialogue('checkin-boarding-pass', 'May I see your boarding pass?', 'Yes, here it is.', 'Tôi có thể xem thẻ lên máy bay của bạn không?', 'Vâng, đây ạ.', [{ term: 'boarding pass', meaning: 'thẻ lên máy bay' }, { term: 'here it is', meaning: 'đây ạ' }], 149),
          dialogue('checkin-passport', 'May I see your passport?', 'Sure, here you go.', 'Tôi có thể xem hộ chiếu của bạn không?', 'Được chứ, của bạn đây.', [{ term: 'passport', meaning: 'hộ chiếu' }, { term: 'here you go', meaning: 'của bạn đây' }], 149),
          dialogue('checkin-destination', 'Where are you flying to today?', 'To Japan.', 'Hôm nay bạn bay đến đâu?', 'Đến Nhật Bản.', [{ term: 'flying to', meaning: 'bay đến' }, { term: 'destination', meaning: 'điểm đến' }], 149),
          dialogue('checkin-seat', 'Would you like a window or an aisle seat?', "I'd like a window seat.", 'Bạn muốn ghế cạnh cửa sổ hay ghế cạnh lối đi?', 'Tôi muốn ghế cạnh cửa sổ.', [{ term: 'window seat', meaning: 'ghế cạnh cửa sổ' }, { term: 'aisle seat', meaning: 'ghế cạnh lối đi' }], 149),
          dialogue('checkin-plane-item', 'Can I take this on a plane?', "Yes, that's fine.", 'Tôi có thể mang món này lên máy bay không?', 'Được, không sao đâu.', [{ term: 'take this on', meaning: 'mang món này lên' }, { term: "that's fine", meaning: 'như vậy được/không sao' }], 149),
          dialogue('checkin-liquids', 'Can I bring liquids on the plane?', 'Yes, but there are restrictions.', 'Tôi có thể mang chất lỏng lên máy bay không?', 'Có, nhưng có một số hạn chế.', [{ term: 'liquids', meaning: 'chất lỏng' }, { term: 'restrictions', meaning: 'các hạn chế' }], 149),
          dialogue('checkin-baggage', 'Do you have any baggage to check?', 'Yes, I have one.', 'Bạn có hành lý nào cần ký gửi không?', 'Có, tôi có một kiện.', [{ term: 'baggage to check', meaning: 'hành lý cần ký gửi' }, { term: 'one', meaning: 'một kiện' }], 149),
          dialogue('checkin-bags', 'Are you checking any bags?', 'Two bags, one checked and one carry-on.', 'Bạn có ký gửi túi nào không?', 'Hai túi, một túi ký gửi và một túi xách tay.', [{ term: 'checked', meaning: 'được ký gửi' }, { term: 'carry-on', meaning: 'hành lý xách tay' }], 149),
          dialogue('checkin-scale', 'Could you place your bag on the scale?', 'Of course.', 'Bạn có thể đặt túi lên cân được không?', 'Tất nhiên rồi.', [{ term: 'place ... on', meaning: 'đặt ... lên' }, { term: 'scale', meaning: 'cái cân' }], 149),
          dialogue('checkin-boarding-time', 'When does boarding begin?', "Boarding begins at eight o'clock.", 'Khi nào bắt đầu lên máy bay?', 'Việc lên máy bay bắt đầu lúc tám giờ.', [{ term: 'boarding', meaning: 'lên máy bay' }, { term: 'begin', meaning: 'bắt đầu' }], 149),
        ],
      },
      {
        id: 'on-the-plane',
        title: 'Trên máy bay',
        startTime: 431,
        dialogues: [
          dialogue('plane-takeoff', 'When are we taking off?', "We'll be taking off shortly.", 'Khi nào máy bay cất cánh?', 'Máy bay sẽ cất cánh trong ít phút nữa.', [{ term: 'take off', meaning: 'cất cánh' }, { term: 'shortly', meaning: 'trong ít phút nữa' }], 431),
          dialogue('plane-seatbelt', 'Please fasten your seat belt.', 'Oh, I almost forgot.', 'Vui lòng thắt dây an toàn.', 'Ồ, tôi suýt quên mất.', [{ term: 'fasten', meaning: 'thắt/cài chặt' }, { term: 'seat belt', meaning: 'dây an toàn' }], 431),
          dialogue('plane-blanket', 'Could I get a blanket, please?', "Yes, I'll bring it to you shortly.", 'Cho tôi xin một chiếc chăn được không?', 'Vâng, tôi sẽ mang đến cho bạn ngay.', [{ term: 'blanket', meaning: 'chăn' }, { term: 'bring ... to you', meaning: 'mang ... đến cho bạn' }], 431),
          dialogue('plane-drink', 'Would you like anything to drink?', "I'd like some water, please.", 'Bạn có muốn uống gì không?', 'Cho tôi xin một ít nước.', [{ term: 'anything to drink', meaning: 'thứ gì để uống' }, { term: 'some water', meaning: 'một ít nước' }], 431),
          dialogue('plane-meal', 'Would you like beef or chicken?', 'Beef, please.', 'Bạn muốn thịt bò hay thịt gà?', 'Cho tôi thịt bò.', [{ term: 'beef', meaning: 'thịt bò' }, { term: 'chicken', meaning: 'thịt gà' }], 431),
        ],
      },
      {
        id: 'hotel-reservation',
        title: 'Đặt phòng khách sạn',
        startTime: 570,
        dialogues: [
          dialogue('reservation-help', 'How can I help you?', "I'd like to make a reservation.", 'Tôi có thể giúp gì cho bạn?', 'Tôi muốn đặt phòng.', [{ term: 'make a reservation', meaning: 'đặt chỗ/đặt phòng' }, { term: 'help', meaning: 'giúp đỡ' }], 570),
          dialogue('reservation-duration', 'How long will you be staying?', 'For two nights, please.', 'Bạn sẽ ở lại trong bao lâu?', 'Cho tôi đặt hai đêm.', [{ term: 'how long', meaning: 'bao lâu' }, { term: 'two nights', meaning: 'hai đêm' }], 570),
          dialogue('reservation-price', 'How much is it per night?', "It's fifty dollars per night.", 'Giá mỗi đêm là bao nhiêu?', 'Giá là năm mươi đô la một đêm.', [{ term: 'per night', meaning: 'mỗi đêm' }, { term: 'how much', meaning: 'giá bao nhiêu' }], 570),
          dialogue('reservation-breakfast', 'Is breakfast included?', "No, it's going to be a separate charge.", 'Bữa sáng đã bao gồm trong giá chưa?', 'Chưa, bữa sáng sẽ được tính phí riêng.', [{ term: 'included', meaning: 'được bao gồm' }, { term: 'separate charge', meaning: 'khoản phí riêng' }], 570),
        ],
      },
      {
        id: 'hotel-check-in',
        title: 'Nhận phòng',
        startTime: 680,
        dialogues: [
          dialogue('hotel-checkin-request', "I'd like to check in, please.", "Sure, what's the name?", 'Tôi muốn làm thủ tục nhận phòng.', 'Được chứ, bạn tên gì?', [{ term: 'check in', meaning: 'làm thủ tục nhận phòng' }, { term: "what's the name", meaning: 'xin hỏi tên đặt phòng' }], 680),
          dialogue('hotel-last-name', 'May I have the last name of the reservation?', 'The reservation is under An.', 'Cho tôi xin họ của người đặt phòng được không?', 'Đặt phòng dưới tên An.', [{ term: 'last name', meaning: 'họ' }, { term: 'under (a name)', meaning: 'dưới tên (ai)' }], 680),
          dialogue('hotel-breakfast-time', 'What time is breakfast served?', 'Between 6 a.m. and 10 a.m.', 'Bữa sáng được phục vụ lúc mấy giờ?', 'Từ 6 giờ sáng đến 10 giờ sáng.', [{ term: 'served', meaning: 'được phục vụ' }, { term: 'between ... and ...', meaning: 'trong khoảng ... đến ...' }], 680),
          dialogue('hotel-wakeup', 'Would you like a wake-up call?', 'No, thank you.', 'Bạn có muốn dịch vụ gọi báo thức không?', 'Không, cảm ơn.', [{ term: 'wake-up call', meaning: 'cuộc gọi báo thức' }, { term: 'would you like', meaning: 'bạn có muốn ... không' }], 680),
        ],
      },
      {
        id: 'hotel-check-out',
        title: 'Trả phòng',
        startTime: 823,
        dialogues: [
          dialogue('checkout-time', 'What time is check out?', 'You should check out by 11 a.m.', 'Mấy giờ cần trả phòng?', 'Bạn nên trả phòng trước 11 giờ sáng.', [{ term: 'check out', meaning: 'làm thủ tục trả phòng' }, { term: 'by 11 a.m.', meaning: 'trước 11 giờ sáng' }], 823),
          dialogue('checkout-request', "I'd like to check out.", 'Sure, did you enjoy your stay?', 'Tôi muốn làm thủ tục trả phòng.', 'Được chứ, bạn có hài lòng với kỳ nghỉ không?', [{ term: 'check out', meaning: 'trả phòng' }, { term: 'enjoy your stay', meaning: 'có kỳ nghỉ vui vẻ/hài lòng' }], 823),
        ],
      },
      {
        id: 'restaurant',
        title: 'Nhà hàng',
        startTime: 854,
        dialogues: [
          dialogue('restaurant-table', 'Table for two, please.', 'There will be a 10 minute wait.', 'Cho tôi bàn dành cho hai người.', 'Bạn sẽ cần đợi khoảng 10 phút.', [{ term: 'table for two', meaning: 'bàn dành cho hai người' }, { term: 'a 10 minute wait', meaning: 'thời gian chờ 10 phút' }], 854),
          dialogue('restaurant-menu', 'Could I see the menu, please?', 'Of course.', 'Cho tôi xem thực đơn được không?', 'Tất nhiên rồi.', [{ term: 'menu', meaning: 'thực đơn' }, { term: 'of course', meaning: 'tất nhiên' }], 854),
          dialogue('restaurant-order', 'Can I take your order?', 'Yes, I would like an order of this.', 'Tôi có thể ghi món cho bạn không?', 'Vâng, tôi muốn gọi một phần món này.', [{ term: 'take your order', meaning: 'ghi nhận món bạn gọi' }, { term: 'an order of', meaning: 'một phần (món ăn)' }], 854),
          dialogue('restaurant-recommend', 'What do you recommend?', 'This is quite nice.', 'Bạn gợi ý món nào?', 'Món này khá ngon/ổn.', [{ term: 'recommend', meaning: 'gợi ý/đề xuất' }, { term: 'quite nice', meaning: 'khá ngon/khá tốt' }], 854),
          dialogue('restaurant-drink', 'Is there anything I can get you to drink?', "I'd like a Coke, please.", 'Tôi có thể lấy đồ uống gì cho bạn?', 'Cho tôi một lon Coke.', [{ term: 'to drink', meaning: 'để uống' }, { term: "I'd like", meaning: 'tôi muốn' }], 854),
          dialogue('restaurant-anything-else', 'Can I get you anything else?', "We're good for now.", 'Tôi có thể mang thêm gì cho bạn không?', 'Hiện tại chúng tôi chưa cần thêm gì.', [{ term: 'anything else', meaning: 'thứ gì khác/thêm gì' }, { term: 'for now', meaning: 'hiện tại/lúc này' }], 854),
          dialogue('restaurant-refill', 'Can I get a refill?', "Sure, I'll be right back.", 'Tôi có thể xin thêm (đồ uống) không?', 'Được, tôi sẽ quay lại ngay.', [{ term: 'refill', meaning: 'phần rót thêm/châm thêm' }, { term: 'right back', meaning: 'quay lại ngay' }], 854),
          dialogue('restaurant-check', 'Can we have the check, please?', 'Absolutely.', 'Cho chúng tôi xin hóa đơn được không?', 'Chắc chắn rồi.', [{ term: 'the check', meaning: 'hóa đơn (nhà hàng)' }, { term: 'absolutely', meaning: 'chắc chắn/được chứ' }], 854),
          dialogue('restaurant-split-bill', 'Can we split the bill?', 'No problem.', 'Chúng tôi chia hóa đơn được không?', 'Không vấn đề gì.', [{ term: 'split the bill', meaning: 'chia hóa đơn' }, { term: 'no problem', meaning: 'không vấn đề gì' }], 854),
          dialogue('restaurant-cash', 'Can I pay in cash?', 'Sure.', 'Tôi có thể trả bằng tiền mặt không?', 'Được chứ.', [{ term: 'pay in cash', meaning: 'trả bằng tiền mặt' }, { term: 'cash', meaning: 'tiền mặt' }], 854),
        ],
      },
      {
        id: 'fast-food',
        title: 'Đồ ăn nhanh',
        startTime: 1103,
        dialogues: [
          dialogue('fastfood-here-togo', 'For here or to go?', 'To go, please.', 'Bạn dùng tại chỗ hay mang đi?', 'Cho tôi mang đi.', [{ term: 'for here', meaning: 'dùng tại chỗ' }, { term: 'to go', meaning: 'mang đi' }], 1103),
          dialogue('fastfood-total', 'Your total is eighteen dollars.', 'Here you go, keep the change.', 'Tổng cộng là mười tám đô la.', 'Của bạn đây, cứ giữ tiền thừa nhé.', [{ term: 'total', meaning: 'tổng cộng' }, { term: 'keep the change', meaning: 'giữ lại tiền thừa' }], 1103),
        ],
      },
      {
        id: 'attractions',
        title: 'Điểm tham quan',
        startTime: 1159,
        dialogues: [
          dialogue('attraction-admission', 'How much is admission?', "It's three dollars for adults and one dollar for kids.", 'Vé vào cửa giá bao nhiêu?', 'Vé người lớn là ba đô la và trẻ em là một đô la.', [{ term: 'admission', meaning: 'vé vào cửa/phí vào cửa' }, { term: 'adults', meaning: 'người lớn' }], 1159),
          dialogue('attraction-card', 'Do you take card?', 'Certainly, we do take cards.', 'Ở đây có nhận thanh toán bằng thẻ không?', 'Chắc chắn, chúng tôi có nhận thẻ.', [{ term: 'take card', meaning: 'nhận thanh toán bằng thẻ' }, { term: 'certainly', meaning: 'chắc chắn' }], 1159),
          dialogue('attraction-photo', 'Would you mind taking a photo of us?', 'No problem.', 'Bạn có phiền chụp giúp chúng tôi một tấm ảnh không?', 'Không vấn đề gì.', [{ term: 'would you mind', meaning: 'bạn có phiền ... không' }, { term: 'take a photo', meaning: 'chụp ảnh' }], 1159),
        ],
      },
      {
        id: 'shopping',
        title: 'Mua sắm',
        startTime: 1244,
        dialogues: [
          dialogue('shopping-help', 'How can I help you?', "I'm just looking around.", 'Tôi có thể giúp gì cho bạn?', 'Tôi chỉ đang xem quanh thôi.', [{ term: 'looking around', meaning: 'xem quanh/xem hàng' }, { term: 'just', meaning: 'chỉ' }], 1244),
          dialogue('shopping-size', 'Do you have this in a smaller size?', 'Let me go check.', 'Bạn có món này cỡ nhỏ hơn không?', 'Để tôi đi kiểm tra nhé.', [{ term: 'smaller size', meaning: 'cỡ nhỏ hơn' }, { term: 'let me check', meaning: 'để tôi kiểm tra' }], 1244),
          dialogue('shopping-price', 'How much is it?', "It's ten dollars.", 'Món này giá bao nhiêu?', 'Món này giá mười đô la.', [{ term: 'how much', meaning: 'giá bao nhiêu' }, { term: 'ten dollars', meaning: 'mười đô la' }], 1244),
          dialogue('shopping-bag', 'Can I get a bag?', 'Sure, no problem.', 'Tôi có thể xin một chiếc túi không?', 'Được chứ, không vấn đề gì.', [{ term: 'get a bag', meaning: 'lấy/xin một chiếc túi' }, { term: 'no problem', meaning: 'không vấn đề gì' }], 1244),
          dialogue('shopping-tax-refund', 'Can I get a tax refund?', 'Yes, please let me see your passport.', 'Tôi có thể được hoàn thuế không?', 'Có, vui lòng cho tôi xem hộ chiếu của bạn.', [{ term: 'tax refund', meaning: 'hoàn thuế' }, { term: 'passport', meaning: 'hộ chiếu' }], 1244),
        ],
      },
    ],
  },
];
