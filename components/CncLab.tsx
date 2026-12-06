'use client';

import Link from 'next/link';
import { useState } from 'react';
import { bugScenarios, cncLessons, cncQuizQuestions } from '@/data/cnc-lab';
import MemberAccount from '@/components/MemberAccount';
import LabMemberProgress, { useLabProgress } from '@/components/LabMemberProgress';
import MemberDownloadButton from '@/components/MemberDownloadButton';

const cardClass =
  'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0A192F] sm:p-6';

const secondaryButtonClass =
  'inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-sky-500 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-sky-300';

export default function CncLab() {
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [bugScore, setBugScore] = useState(0);
  const [bugAnsweredCount, setBugAnsweredCount] = useState(0);
  const [quizQuestionIndex, setQuizQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const progress = useLabProgress('cnc', 'cnc-practice');
  const totalExercises = bugScenarios.length + cncQuizQuestions.length;

  const scenario = bugScenarios[scenarioIndex];
  const question = cncQuizQuestions[quizQuestionIndex];
  const quizComplete = quizQuestionIndex === cncQuizQuestions.length;

  const handleLineClick = (lineNumber: number) => {
    if (selectedLine !== null) return;

    setSelectedLine(lineNumber);
    setBugAnsweredCount((count) => count + 1);
    if (lineNumber === scenario.bugLine) {
      setBugScore((score) => score + 1);
      void progress.saveCompleted(
        `bug:${scenario.id}`,
        (bugScore + quizScore + 1) * 100
      );
    }
  };

  const advanceScenario = () => {
    if (scenarioIndex === bugScenarios.length - 1) {
      setScenarioIndex(0);
      setBugScore(0);
      setBugAnsweredCount(0);
    } else {
      setScenarioIndex((index) => index + 1);
    }
    setSelectedLine(null);
  };

  const handleQuizAnswer = (optionIndex: number) => {
    if (selectedOption !== null || !question) return;

    setSelectedOption(optionIndex);
    if (optionIndex === question.correctIndex) {
      setQuizScore((score) => score + 1);
      void progress.saveCompleted(
        `quiz:${question.id}`,
        (bugScore + quizScore + 1) * 100
      );
    }
  };

  const advanceQuiz = () => {
    setQuizQuestionIndex((index) => index + 1);
    setSelectedOption(null);
  };

  const restartQuiz = () => {
    setQuizQuestionIndex(0);
    setSelectedOption(null);
    setQuizScore(0);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="relative overflow-hidden rounded-3xl border border-sky-500/20 bg-gradient-to-br from-sky-50 via-white to-cyan-50 p-6 dark:from-[#0A192F] dark:via-[#06101e] dark:to-cyan-950/30 sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #0284c7 1px, transparent 1px), linear-gradient(to bottom, #0284c7 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/courses"
              className="font-mono text-xs text-sky-700 transition hover:text-sky-900 dark:text-sky-300 dark:hover:text-white"
            >
              ← Khóa học &amp; Lộ trình
            </Link>
            <MemberAccount nextPath="/cnc-lab" />
          </div>
          <p className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-sky-700 dark:text-sky-300">
            CNC · MASTERCAM · OPEN LEARNING
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl lg:text-5xl">
            CNC &amp; Mastercam Interactive Lab
          </h1>
          <p className="mt-4 max-w-3xl leading-relaxed text-slate-600 dark:text-slate-300">
            Kho chuyên đề và sân chơi luyện tư duy lập trình CNC, G-code và chiến lược CAM.
            Nội dung phục vụ học tập, chia sẻ kiến thức mở và phi thương mại.
          </p>
          <div className="mt-6 flex flex-wrap gap-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
            <span className="rounded-full border border-slate-300 bg-white/80 px-3 py-1 dark:border-slate-700 dark:bg-slate-900/60">
              {cncLessons.length} CHUYÊN ĐỀ
            </span>
            <span className="rounded-full border border-slate-300 bg-white/80 px-3 py-1 dark:border-slate-700 dark:bg-slate-900/60">
              {bugScenarios.length} TÌNH HUỐNG
            </span>
            <span className="rounded-full border border-slate-300 bg-white/80 px-3 py-1 dark:border-slate-700 dark:bg-slate-900/60">
              {cncQuizQuestions.length} CÂU TRẮC NGHIỆM
            </span>
          </div>
        </div>
      </header>

      <section className="mt-5 rounded-2xl border border-sky-300/70 bg-sky-50/80 p-5 dark:border-sky-900/70 dark:bg-sky-950/25 sm:flex sm:items-center sm:justify-between sm:gap-5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sky-700 dark:text-sky-300">
            PHÒNG THỰC HÀNH CHUYÊN SÂU
          </p>
          <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            Lập trình &amp; Vận hành CNC · Fanuc 21M
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Học chu trình tiện/phay, thao tác máy từng bước và luyện bài sát hạch.
          </p>
        </div>
        <Link
          href="/cnc-operation-lab"
          className="mt-4 inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500 sm:mt-0"
        >
          Vào phòng Lab →
        </Link>
      </section>

      <LabMemberProgress
        progress={progress}
        nextPath="/cnc-lab"
        completedCount={progress.completedIds.length}
        totalCount={totalExercises}
      />

      <section id="archive" className="mt-12 scroll-mt-24">
        <div className="mb-6">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
            01 / KNOWLEDGE ARCHIVE
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Kho Lưu trữ Chuyên đề
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            G-code tay và Mastercam 2D/3D. Video, file thực hành và nội dung tóm tắt có thể được
            cập nhật tập trung trong <code className="font-mono text-sky-700 dark:text-sky-300">data/cnc-lab.ts</code>.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {cncLessons.map((lesson) => (
            <article key={lesson.id} className={cardClass}>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sky-700 dark:text-sky-300">
                {lesson.category}
              </p>
              <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                {lesson.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {lesson.summary}
              </p>

              <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-900/60">
                <h4 className="font-mono text-[11px] font-medium uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Cheat Sheet · Ý chính
                </h4>
                <ul className="mt-3 space-y-2">
                  {lesson.cheatSheet.map((point) => (
                    <li
                      key={point}
                      className="flex gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm"
                    >
                      <span aria-hidden="true" className="font-mono text-sky-600 dark:text-sky-400">
                        +
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {lesson.videoUrl ? (
                  <a
                    href={lesson.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={secondaryButtonClass}
                  >
                    Xem video hướng dẫn ↗
                  </a>
                ) : (
                  <button type="button" disabled className={secondaryButtonClass}>
                    Video đang cập nhật
                  </button>
                )}
                <MemberDownloadButton
                  href={lesson.materialUrl}
                  label={`Tải ${lesson.materialLabel}`}
                  className={secondaryButtonClass}
                />
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="playground" className="mt-14 scroll-mt-24 border-t border-slate-200 pt-10 dark:border-slate-800 sm:mt-16 sm:pt-12">
        <div className="mb-6">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
            02 / CNC ENGINEERING PLAYGROUND
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Sân chơi Kỹ thuật CNC
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Chọn đáp án để nhận phản hồi và giải thích ngay. Các ví dụ chỉ phục vụ học tập/mô phỏng;
            luôn đối chiếu controller, post, offset và xác minh đường chạy trước khi gia công thật.
          </p>
        </div>

        <div className="grid items-start gap-5 xl:grid-cols-2">
          <article className={cardClass}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-300">
                  GAME 01 · DEBUG
                </p>
                <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                  G-Code Bug Hunter
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Tìm dòng có lỗi logic gia công trong chương trình mẫu.
                </p>
              </div>
              <span className="rounded-full bg-sky-100 px-3 py-1 font-mono text-xs text-sky-800 dark:bg-sky-400/10 dark:text-sky-300">
                Điểm {bugScore}/{bugAnsweredCount}
              </span>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                TÌNH HUỐNG {scenarioIndex + 1} / {bugScenarios.length}
              </p>
              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-sky-500 transition-all"
                  style={{ width: `${((scenarioIndex + 1) / bugScenarios.length) * 100}%` }}
                />
              </div>
            </div>

            <h4 className="mt-4 font-semibold text-slate-900 dark:text-slate-100">{scenario.title}</h4>
            <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {scenario.context}
            </p>

            <div className="mt-4 space-y-1 rounded-xl bg-slate-100 p-2 dark:bg-slate-950/80">
              {scenario.codeLines.map((codeLine, index) => {
                const lineNumber = index + 1;
                const isSelected = selectedLine === lineNumber;
                const isBug = scenario.bugLine === lineNumber;
                let lineStateClass =
                  'border-transparent text-slate-700 hover:border-sky-300 hover:bg-white dark:text-slate-300 dark:hover:border-sky-800 dark:hover:bg-slate-900';

                if (selectedLine !== null && isBug) {
                  lineStateClass =
                    'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200';
                } else if (isSelected) {
                  lineStateClass =
                    'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200';
                }

                return (
                  <button
                    key={`${scenario.id}-${lineNumber}`}
                    type="button"
                    onClick={() => handleLineClick(lineNumber)}
                    disabled={selectedLine !== null}
                    aria-pressed={isSelected}
                    className={`flex w-full items-start gap-3 rounded-md border px-2.5 py-2 text-left font-mono text-[11px] transition sm:text-xs ${lineStateClass}`}
                  >
                    <span className="w-5 shrink-0 text-right text-[10px] opacity-60">
                      {String(lineNumber).padStart(2, '0')}
                    </span>
                    <code className="min-w-0 whitespace-pre-wrap break-all">{codeLine}</code>
                  </button>
                );
              })}
            </div>

            {selectedLine !== null && (
              <div
                role="status"
                aria-live="polite"
                className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-900 dark:bg-sky-950/40"
              >
                <p className="font-semibold text-slate-900 dark:text-white">
                  {selectedLine === scenario.bugLine ? 'Chính xác — bạn đã tìm thấy điểm cần kiểm tra.' : 'Chưa đúng — hãy xem dòng được đánh dấu.'}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {scenario.explanation}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={advanceScenario}
              disabled={selectedLine === null}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {scenarioIndex === bugScenarios.length - 1 ? 'Chơi lại 5 tình huống' : 'Tình huống tiếp theo →'}
            </button>
          </article>

          <article className={cardClass}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-300">
                  GAME 02 · QUIZ
                </p>
                <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                  Thử thách G/M-Code &amp; Mastercam
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Trắc nghiệm lệnh máy và chiến lược chạy dao.
                </p>
              </div>
              <span className="rounded-full bg-sky-100 px-3 py-1 font-mono text-xs text-sky-800 dark:bg-sky-400/10 dark:text-sky-300">
                Điểm {quizScore}/{Math.min(quizQuestionIndex + (selectedOption === null ? 0 : 1), cncQuizQuestions.length)}
              </span>
            </div>

            {quizComplete ? (
              <div className="mt-6 rounded-xl border border-sky-200 bg-sky-50 p-5 text-center dark:border-sky-900 dark:bg-sky-950/40">
                <p className="font-mono text-xs uppercase tracking-wider text-sky-700 dark:text-sky-300">
                  HOÀN THÀNH
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                  {quizScore} / {cncQuizQuestions.length}
                </p>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  Hãy xem lại phần giải thích rồi thử lại để củng cố kiến thức.
                </p>
                <button
                  type="button"
                  onClick={restartQuiz}
                  className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500"
                >
                  Làm lại trắc nghiệm
                </button>
              </div>
            ) : (
              <>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    CÂU {quizQuestionIndex + 1} / {cncQuizQuestions.length}
                  </p>
                  <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-sky-500 transition-all"
                      style={{ width: `${((quizQuestionIndex + 1) / cncQuizQuestions.length) * 100}%` }}
                    />
                  </div>
                </div>

                <h4 className="mt-4 font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
                  {question.question}
                </h4>
                <div className="mt-4 space-y-2">
                  {question.options.map((option, index) => {
                    const isCorrect = index === question.correctIndex;
                    const isSelected = selectedOption === index;
                    let optionStateClass =
                      'border-slate-200 bg-white text-slate-700 hover:border-sky-400 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-200 dark:hover:border-sky-700 dark:hover:bg-slate-900';

                    if (selectedOption !== null && isCorrect) {
                      optionStateClass =
                        'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200';
                    } else if (isSelected) {
                      optionStateClass =
                        'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200';
                    }

                    return (
                      <button
                        key={`${question.id}-${index}`}
                        type="button"
                        onClick={() => handleQuizAnswer(index)}
                        disabled={selectedOption !== null}
                        aria-pressed={isSelected}
                        className={`flex min-h-11 w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition ${optionStateClass}`}
                      >
                        <span className="font-mono text-xs opacity-60">{String.fromCharCode(65 + index)}.</span>
                        <span>{option}</span>
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-900 dark:bg-sky-950/40"
                  >
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {selectedOption === question.correctIndex ? 'Chính xác!' : 'Chưa chính xác.'}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {question.explanation}
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={advanceQuiz}
                  disabled={selectedOption === null}
                  className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {quizQuestionIndex === cncQuizQuestions.length - 1 ? 'Xem kết quả →' : 'Câu tiếp theo →'}
                </button>
              </>
            )}
          </article>
        </div>
      </section>
    </div>
  );
}
