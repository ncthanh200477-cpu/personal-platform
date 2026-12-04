export type MascotMood = 'welcome' | 'happy' | 'thinking';

interface RobotMascotProps {
  mood?: MascotMood;
  className?: string;
}

const sceneTitles: Record<string, string> = {
  immigration: 'Nhập cảnh và hộ chiếu',
  'airport-check-in': 'Quầy làm thủ tục sân bay',
  'on-the-plane': 'Bên trong máy bay',
  'hotel-reservation': 'Đặt phòng khách sạn',
  'hotel-check-in': 'Nhận phòng khách sạn',
  'hotel-check-out': 'Trả phòng khách sạn',
  restaurant: 'Bữa ăn tại nhà hàng',
  'fast-food': 'Đồ ăn nhanh',
  attractions: 'Chụp ảnh tại điểm tham quan',
  shopping: 'Mua sắm',
};

export function RobotMascot({ mood = 'welcome', className = '' }: RobotMascotProps) {
  const expression = {
    welcome: 'Chào bạn! Cùng luyện nói tiếng Anh nhé.',
    happy: 'Tuyệt vời! Bạn làm rất tốt!',
    thinking: 'Không sao, mình cùng thử lại nhé!',
  }[mood];

  return (
    <svg
      viewBox="0 0 180 170"
      role="img"
      aria-label={`Rô-bốt kỹ sư nhí: ${expression}`}
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <ellipse cx="92" cy="158" rx="47" ry="7" fill="#0F172A" opacity=".12" />
      {mood === 'happy' && (
        <g fill="#FBBF24">
          <path d="m31 35 3.5 8.5L43 47l-8.5 3.5L31 59l-3.5-8.5L19 47l8.5-3.5L31 35Z" />
          <path d="m151 60 2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5 2.5-6Z" />
        </g>
      )}
      {mood === 'thinking' && (
        <g>
          <circle cx="142" cy="35" r="13" fill="#FEF3C7" />
          <text x="142" y="41" textAnchor="middle" fill="#B45309" fontSize="19" fontWeight="700">?</text>
        </g>
      )}
      <path d="M88 25V16" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
      <circle cx="88" cy="12" r="6" fill="#FBBF24" stroke="#D97706" strokeWidth="2" />

      <path d="M52 59c0-17 13-30 30-30h25c17 0 30 13 30 30v28H52V59Z" fill="#E0F2FE" stroke="#334155" strokeWidth="4" />
      <path d="M50 52c0-19 14-34 32-34h25c18 0 32 15 32 34" stroke="#7C3AED" strokeWidth="10" strokeLinecap="round" />
      <rect x="43" y="48" width="17" height="32" rx="8.5" fill="#A78BFA" stroke="#5B21B6" strokeWidth="3" />
      <rect x="130" y="48" width="17" height="32" rx="8.5" fill="#A78BFA" stroke="#5B21B6" strokeWidth="3" />
      <circle cx="51.5" cy="64" r="3" fill="#FDE68A" />
      <circle cx="138.5" cy="64" r="3" fill="#FDE68A" />

      <rect x="63" y="48" width="70" height="47" rx="19" fill="#F8FAFC" stroke="#334155" strokeWidth="4" />
      {mood === 'thinking' ? (
        <g fill="#1E293B">
          <path d="M78 63c4-5 10-5 14 0l-2 2c-3-3-7-3-10 0l-2-2Z" />
          <path d="M104 63c4-5 10-5 14 0l-2 2c-3-3-7-3-10 0l-2-2Z" />
          <circle cx="86" cy="71" r="3.5" />
          <circle cx="111" cy="71" r="3.5" />
          <path d="M91 83c4-5 10-5 14 0" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <circle cx="85" cy="67" r="5" fill="#1E293B" />
          <circle cx="111" cy="67" r="5" fill="#1E293B" />
          <circle cx="87" cy="65" r="1.5" fill="#fff" />
          <circle cx="113" cy="65" r="1.5" fill="#fff" />
          <path
            d={mood === 'happy' ? 'M83 79c6 11 22 11 29 0' : 'M88 80c4 5 12 5 17 0'}
            stroke="#334155"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      )}
      <circle cx="73" cy="78" r="4" fill="#FDA4AF" opacity=".7" />
      <circle cx="123" cy="78" r="4" fill="#FDA4AF" opacity=".7" />

      <path d="M66 96h57c9 0 16 7 16 16v24H50v-24c0-9 7-16 16-16Z" fill="#38BDF8" stroke="#334155" strokeWidth="4" />
      <path d="M74 97c2 8 8 12 20 12s18-4 20-12" fill="#FDE68A" stroke="#334155" strokeWidth="3" />
      <rect x="80" y="116" width="28" height="17" rx="5" fill="#E0F2FE" stroke="#0369A1" strokeWidth="2.5" />
      <path d="m94 119 2.3 4.7 5.2.8-3.8 3.7.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.7 5.2-.8 2.3-4.7Z" fill="#F59E0B" />

      {mood === 'happy' ? (
        <g stroke="#334155" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M53 109 40 95l-7-19" />
          <path d="m32 76-5 7m5-7 7 4" stroke="#F59E0B" />
          <path d="m136 110 12-15 3-14" />
          <path d="m151 81-6-5m6 5 6-6" stroke="#F59E0B" />
          <path d="M73 135v13m42-13v13" />
          <path d="M63 150h20m22 0h20" />
        </g>
      ) : mood === 'thinking' ? (
        <g stroke="#334155" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M53 109 39 119 34 137" />
          <path d="m34 137 11-2m-11 2 3-10" stroke="#F59E0B" />
          <path d="m136 109 12 8-20 1" />
          <path d="M73 135v13m42-13v13" />
          <path d="M63 150h20m22 0h20" />
        </g>
      ) : (
        <g stroke="#334155" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M53 109 39 121l-3 15" />
          <path d="m36 136 7-3" stroke="#F59E0B" />
          <path d="m136 109 13-13 3-14" />
          <path d="m152 82-6-5m6 5 6-6" stroke="#F59E0B" />
          <path d="M73 135v13m42-13v13" />
          <path d="M63 150h20m22 0h20" />
        </g>
      )}
    </svg>
  );
}

interface SceneIllustrationProps {
  sceneId: string;
  className?: string;
}

export function SceneIllustration({ sceneId, className = '' }: SceneIllustrationProps) {
  let scene = null;

  switch (sceneId) {
    case 'immigration':
      scene = (
        <>
          <path d="M10 95h160" stroke="#93C5FD" strokeWidth="3" />
          <rect x="24" y="27" width="48" height="64" rx="8" fill="#EF4444" />
          <path d="M48 38v40m-11-20h22" stroke="#FDE68A" strokeWidth="4" strokeLinecap="round" />
          <circle cx="113" cy="45" r="15" fill="#FBBF24" />
          <path d="M87 90c2-20 12-29 26-29s24 9 26 29" fill="#38BDF8" />
          <path d="M88 73h50v18H88z" fill="#1D4ED8" />
          <circle cx="109" cy="44" r="2" fill="#334155" />
          <circle cx="118" cy="44" r="2" fill="#334155" />
          <path d="M108 51c3 3 7 3 10 0" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
          <path d="m128 23 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z" fill="#34D399" />
          <path d="M32 84h31" stroke="#FCA5A5" strokeWidth="3" strokeLinecap="round" />
        </>
      );
      break;
    case 'airport-check-in':
      scene = (
        <>
          <path d="M10 94h160" stroke="#93C5FD" strokeWidth="3" />
          <rect x="16" y="36" width="97" height="47" rx="7" fill="#38BDF8" />
          <rect x="24" y="43" width="80" height="25" rx="4" fill="#E0F2FE" />
          <path d="M35 55h32m8 0h18" stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />
          <path d="M26 83v10m76-10v10" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
          <rect x="122" y="53" width="34" height="39" rx="7" fill="#FB923C" />
          <path d="M131 53v-5c0-8 16-8 16 0v5m-8 12v8" stroke="#9A3412" strokeWidth="3" strokeLinecap="round" />
          <path d="m135 22 18-8-4 12 15 10-3 4-18-6-8 8-3-2 4-10-10-4 1-3 11 1 4-5-7 1Z" fill="#7C3AED" />
          <circle cx="141" cy="74" r="2.5" fill="#FDE68A" />
        </>
      );
      break;
    case 'on-the-plane':
      scene = (
        <>
          <rect x="20" y="20" width="92" height="78" rx="14" fill="#DBEAFE" stroke="#60A5FA" strokeWidth="4" />
          <path d="M66 20v78M20 59h92" stroke="#60A5FA" strokeWidth="3" />
          <circle cx="48" cy="44" r="9" fill="#FBBF24" />
          <path d="M30 74c11-15 20-8 27-1 8-13 20-9 28 1" fill="#34D399" />
          <path d="m104 69 37-14-6 15 24 11-3 5-28-4-12 13-4-2 5-15-16-5 1-3 17 1 4-6-12 3-2-3Z" fill="#7C3AED" />
          <path d="M24 105h130" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" />
          <circle cx="150" cy="28" r="7" fill="#FDE68A" />
        </>
      );
      break;
    case 'hotel-reservation':
      scene = (
        <>
          <path d="M16 96h150" stroke="#93C5FD" strokeWidth="3" />
          <path d="M45 37 90 18l45 19v55H45V37Z" fill="#FB923C" />
          <path d="M38 40 90 15l52 25" stroke="#9A3412" strokeWidth="6" strokeLinejoin="round" />
          <rect x="80" y="62" width="21" height="30" rx="3" fill="#7C2D12" />
          <rect x="55" y="48" width="15" height="14" rx="3" fill="#FEF3C7" />
          <rect x="110" y="48" width="15" height="14" rx="3" fill="#FEF3C7" />
          <path d="M59 55h7m-3.5-3.5v7m49-3.5h7m-3.5-3.5v7" stroke="#38BDF8" strokeWidth="2" />
          <rect x="74" y="25" width="32" height="18" rx="7" fill="#FEF3C7" />
          <path d="M89 28v12m-5-6h10" stroke="#EF4444" strokeWidth="2.5" />
          <circle cx="148" cy="27" r="8" fill="#FBBF24" />
        </>
      );
      break;
    case 'hotel-check-in':
      scene = (
        <>
          <path d="M12 95h156" stroke="#93C5FD" strokeWidth="3" />
          <rect x="24" y="48" width="99" height="43" rx="8" fill="#38BDF8" />
          <rect x="33" y="56" width="77" height="26" rx="5" fill="#E0F2FE" />
          <path d="M44 70h56" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" />
          <path d="M34 91v7m79-7v7" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
          <rect x="132" y="56" width="27" height="36" rx="5" fill="#A78BFA" />
          <path d="M138 56v-5a8 8 0 0 1 16 0v5" stroke="#5B21B6" strokeWidth="3" />
          <circle cx="145" cy="72" r="3" fill="#FDE68A" />
          <path d="M42 43c0-9 8-16 18-16h38" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
          <circle cx="102" cy="27" r="8" fill="#FBBF24" />
          <path d="m150 25 3 5 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1 3-5Z" fill="#34D399" />
        </>
      );
      break;
    case 'hotel-check-out':
      scene = (
        <>
          <path d="M16 96h148" stroke="#93C5FD" strokeWidth="3" />
          <rect x="106" y="19" width="47" height="77" rx="5" fill="#FDBA74" />
          <path d="M119 96V33h23v63" fill="#FFEDD5" stroke="#C2410C" strokeWidth="3" />
          <circle cx="137" cy="65" r="2" fill="#C2410C" />
          <rect x="31" y="53" width="58" height="41" rx="8" fill="#7C3AED" />
          <path d="M46 53v-8c0-11 28-11 28 0v8" stroke="#5B21B6" strokeWidth="5" strokeLinecap="round" />
          <path d="M42 65h36m-36 9h36" stroke="#C4B5FD" strokeWidth="3" />
          <circle cx="60" cy="81" r="3" fill="#FDE68A" />
          <path d="m31 35 4 7 8 1-6 6 1 8-7-4-7 4 1-8-6-6 8-1 4-7Z" fill="#34D399" />
        </>
      );
      break;
    case 'restaurant':
      scene = (
        <>
          <path d="M12 96h156" stroke="#93C5FD" strokeWidth="3" />
          <path d="M38 58h104l-9 14H47l-9-14Z" fill="#FB923C" />
          <path d="M52 72v23m76-23v23" stroke="#9A3412" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="90" cy="55" rx="30" ry="13" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="3" />
          <ellipse cx="90" cy="54" rx="17" ry="7" fill="#34D399" />
          <circle cx="84" cy="53" r="4" fill="#EF4444" />
          <circle cx="97" cy="55" r="4" fill="#FBBF24" />
          <path d="M37 33v18m-6-18v9m12-9v9m-6 0v10m100-19v18m-7-18v8a7 7 0 0 0 14 0v-8m-7 8v10" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
          <path d="M57 35h66" stroke="#38BDF8" strokeWidth="3" strokeDasharray="4 5" />
        </>
      );
      break;
    case 'fast-food':
      scene = (
        <>
          <path d="M16 96h148" stroke="#93C5FD" strokeWidth="3" />
          <path d="M43 69h95l-6 24H49l-6-24Z" fill="#FDE68A" />
          <path d="M42 65c2-20 19-33 47-33s45 13 48 33H42Z" fill="#F59E0B" />
          <path d="M49 59c10-7 18 7 28 0 10-7 18 7 29 0 8-5 15 3 23 0" stroke="#EF4444" strokeWidth="5" strokeLinecap="round" />
          <path d="M44 68h95" stroke="#22C55E" strokeWidth="7" strokeLinecap="round" />
          <rect x="130" y="30" width="24" height="44" rx="5" fill="#EF4444" transform="rotate(10 130 30)" />
          <path d="m136 34 8 2-7 29-8-2 7-29Z" fill="#FDE68A" />
          <path d="m40 36 8-12m8 12 4-15m8 15 0-13" stroke="#FBBF24" strokeWidth="4" strokeLinecap="round" />
          <circle cx="92" cy="43" r="3" fill="#FEF3C7" />
        </>
      );
      break;
    case 'attractions':
      scene = (
        <>
          <circle cx="143" cy="28" r="13" fill="#FBBF24" />
          <path d="m14 91 37-42 30 32 25-29 47 39H14Z" fill="#34D399" />
          <path d="m38 63 13-14 15 16-9-3-5 4-5-3-5 3-4-3Z" fill="#E0F2FE" />
          <path d="M14 92h151" stroke="#16A34A" strokeWidth="4" />
          <rect x="78" y="42" width="47" height="36" rx="8" fill="#7C3AED" />
          <rect x="86" y="35" width="15" height="9" rx="3" fill="#A78BFA" />
          <circle cx="101" cy="60" r="12" fill="#E0F2FE" stroke="#5B21B6" strokeWidth="4" />
          <circle cx="101" cy="60" r="5" fill="#38BDF8" />
          <path d="M125 49h10" stroke="#FDE68A" strokeWidth="4" strokeLinecap="round" />
          <path d="m27 36 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z" fill="#FB7185" />
        </>
      );
      break;
    case 'shopping':
      scene = (
        <>
          <path d="M14 96h152" stroke="#93C5FD" strokeWidth="3" />
          <path d="M27 44h48l-5 49H32l-5-49Z" fill="#FB7185" />
          <path d="M39 46V36c0-14 24-14 24 0v10" stroke="#BE123C" strokeWidth="4" strokeLinecap="round" />
          <path d="M34 57h35" stroke="#FECDD3" strokeWidth="4" strokeLinecap="round" />
          <path d="M84 55h65l-7 39H91l-7-39Z" fill="#38BDF8" />
          <path d="M101 57V44c0-15 31-15 31 0v13" stroke="#0369A1" strokeWidth="4" strokeLinecap="round" />
          <path d="m105 70 8 8 17-18" stroke="#FDE68A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="143" cy="30" r="8" fill="#FBBF24" />
          <path d="m85 31 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z" fill="#A78BFA" />
        </>
      );
      break;
    default:
      scene = (
        <>
          <circle cx="90" cy="59" r="29" fill="#BAE6FD" />
          <path d="M28 94h124" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
          <path d="m71 64 13 13 26-31" stroke="#0F766E" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
  }

  return (
    <svg
      viewBox="0 0 180 118"
      role="img"
      aria-label={sceneTitles[sceneId] ?? 'Minh họa hội thoại'}
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="3" y="3" width="174" height="112" rx="20" fill="#EFF6FF" />
      <circle cx="158" cy="18" r="4" fill="#7DD3FC" opacity=".8" />
      <circle cx="18" cy="22" r="3" fill="#FBBF24" opacity=".8" />
      {scene}
    </svg>
  );
}
