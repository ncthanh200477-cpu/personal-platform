import Link from 'next/link';
import LocalizedText from '@/components/LocalizedText';

const practiceRooms = [
  {
    href: '/cnc-lab',
    title: 'CNC & Mastercam Interactive Lab',
    description:
      'Khám phá G-code, chiến lược CAM và các bài thực hành CNC qua tình huống tương tác.',
    accent: 'sky',
    icon: (
      <>
        <path d="M5 5h14v14H5z" />
        <path d="M8 9h8M8 12h5M8 15h8M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5" />
      </>
    ),
  },
  {
    href: '/english-lab',
    title: 'English Communication Lab',
    description:
      'Luyện hội thoại du lịch với shadowing, dictation, ghi âm và trò chơi phản xạ.',
    accent: 'violet',
    icon: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v14H6.5A2.5 2.5 0 0 0 4 19.5v-14Z" />
        <path d="M4 5.5v14M8 7h7m-7 4h7m-7 4h4" />
      </>
    ),
  },
];

interface PracticeRoomCardsProps {
  className?: string;
}

export default function PracticeRoomCards({ className = '' }: PracticeRoomCardsProps) {
  return (
    <section className={className} aria-labelledby="practice-rooms-heading">
      <div className="mb-5">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
          LEARN BY DOING
        </p>
        <h2
          id="practice-rooms-heading"
          className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl"
        >
          <LocalizedText vi="Khóa học & Lộ trình" en="Courses & Roadmap" />
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          <LocalizedText
            vi="Hai phòng thực hành tương tác giúp bạn học qua bài tập, tình huống và phản hồi trực tiếp."
            en="Two interactive practice labs help you learn through exercises, scenarios, and immediate feedback."
          />
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {practiceRooms.map((room) => {
          const isEnglish = room.accent === 'violet';
          return (
            <Link
              key={room.href}
              href={room.href}
              className={`group flex min-h-48 items-start gap-4 rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg dark:bg-[#0A192F] sm:p-6 ${
                isEnglish
                  ? 'border-violet-200 hover:border-violet-400 dark:border-violet-900/70 dark:hover:border-violet-500'
                  : 'border-sky-200 hover:border-sky-400 dark:border-sky-900/70 dark:hover:border-sky-500'
              }`}
            >
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                  isEnglish
                    ? 'bg-violet-100 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300'
                    : 'bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300'
                }`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6"
                >
                  {room.icon}
                </svg>
              </span>
              <span className="min-w-0">
                <span
                  className={`block text-lg font-bold text-slate-900 transition dark:text-white ${
                    isEnglish
                      ? 'group-hover:text-violet-700 dark:group-hover:text-violet-300'
                      : 'group-hover:text-sky-700 dark:group-hover:text-sky-300'
                  }`}
                >
                  {room.title === 'CNC & Mastercam Interactive Lab'
                    ? room.title
                    : <LocalizedText vi={room.title} en={room.title} />}
                </span>
                <span className="mt-2 block text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  <LocalizedText
                    vi={room.description}
                    en={isEnglish
                      ? 'Practice travel conversations with shadowing, dictation, recording, and response games.'
                      : 'Explore G-code, CAM strategies, and CNC exercises through interactive scenarios.'}
                  />
                </span>
                <span
                  className={`mt-4 inline-block text-sm font-semibold ${
                    isEnglish
                      ? 'text-violet-700 dark:text-violet-300'
                      : 'text-sky-700 dark:text-sky-300'
                  }`}
                >
                  <LocalizedText vi="Vào phòng thực hành" en="Enter practice lab" /> <span aria-hidden="true">→</span>
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
