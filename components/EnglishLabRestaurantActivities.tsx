'use client';

import { useState } from 'react';
import type {
  EnglishPracticeQuestion,
  EnglishVocabulary,
} from '@/data/english-lab';
import type { LabProgressState } from '@/components/LabMemberProgress';

const cardClass =
  'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0A192F] sm:p-6';

const secondaryButtonClass =
  'inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-sky-500 hover:text-sky-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-sky-300';

const primaryButtonClass =
  'inline-flex min-h-11 items-center justify-center rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50';

function normalizeAnswer(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function EnglishLabRestaurantFlashcards({
  flashcards,
}: {
  flashcards: EnglishVocabulary[];
}) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const card = flashcards[index];

  const changeCard = (nextIndex: number) => {
    setIndex((nextIndex + flashcards.length) % flashcards.length);
    setRevealed(false);
  };

  if (!card) return null;

  return (
    <article className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sky-700 dark:text-sky-300">
            FLASHCARDS · CỤM TỪ ĂN ĐIỂM
          </p>
          <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            Lật thẻ để ôn từ vựng
          </h3>
        </div>
        <span className="rounded-full bg-sky-100 px-3 py-1 font-mono text-xs text-sky-800 dark:bg-sky-400/10 dark:text-sky-300">
          {index + 1} / {flashcards.length}
        </span>
      </div>

      <button
        type="button"
        onClick={() => setRevealed((value) => !value)}
        aria-pressed={revealed}
        className="mt-5 flex min-h-40 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-sky-300 bg-sky-50/80 p-6 text-center transition hover:border-sky-500 dark:border-sky-800 dark:bg-sky-950/25"
      >
        <span className="font-mono text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-300">
          {revealed ? 'NGHĨA TIẾNG VIỆT' : 'CỤM TỪ TIẾNG ANH'}
        </span>
        <span className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
          {revealed ? card.meaning : card.term}
        </span>
        <span className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          {revealed ? 'Nhấn để xem mặt tiếng Anh' : 'Nhấn để lật thẻ'}
        </span>
      </button>

      <div className="mt-4 flex justify-between gap-2">
        <button type="button" onClick={() => changeCard(index - 1)} className={secondaryButtonClass}>
          ← Thẻ trước
        </button>
        <button type="button" onClick={() => changeCard(index + 1)} className={secondaryButtonClass}>
          Thẻ tiếp theo →
        </button>
      </div>
    </article>
  );
}

export function EnglishLabRestaurantPractice({
  questions,
  saveCompleted,
}: {
  questions: EnglishPracticeQuestion[];
  saveCompleted: LabProgressState['saveCompleted'];
}) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const question = questions[index];

  if (!question) return null;

  const checkAnswer = () => {
    if (result !== null || !answer.trim()) return;

    const correct = normalizeAnswer(answer) === normalizeAnswer(question.answer);
    const nextScore = score + Number(correct);
    setResult(correct);
    setScore(nextScore);
    void saveCompleted(
      `practice-${question.id}`,
      Math.round((nextScore / questions.length) * 100)
    );
  };

  const advance = () => {
    if (index === questions.length - 1) {
      setIndex(0);
      setScore(0);
    } else {
      setIndex((value) => value + 1);
    }
    setAnswer('');
    setResult(null);
  };

  return (
    <article className={`${cardClass} xl:col-span-2`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-300">
            MINI-GAME · LUYỆN PHẢN XẠ & ĐIỀN TỪ
          </p>
          <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            Chọn hoặc điền cụm từ phù hợp
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Hoàn thành {questions.length} câu; điểm được lưu vào tiến độ khi bạn đăng nhập.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            Câu {index + 1} / {questions.length}
          </span>
          <span className="rounded-full bg-emerald-100 px-3 py-1 font-mono text-xs text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300">
            Điểm {score} / {questions.length}
          </span>
        </div>
      </div>

      <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-900/60 sm:p-5">
        <p className="text-lg font-semibold leading-relaxed text-slate-900 dark:text-white">
          {question.prompt}
        </p>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{question.promptVi}</p>
      </div>

      {question.kind === 'choice' ? (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {(question.choices ?? []).map((choice, choiceIndex) => {
            const selected = answer === choice;
            const isCorrect = normalizeAnswer(choice) === normalizeAnswer(question.answer);
            const feedbackClass =
              result !== null && isCorrect
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                : result !== null && selected
                  ? 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
                  : selected
                    ? 'border-sky-400 bg-sky-50 text-sky-900 dark:border-sky-700 dark:bg-sky-950/40 dark:text-sky-200'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-200';

            return (
              <button
                key={`${question.id}-${choice}`}
                type="button"
                disabled={result !== null}
                onClick={() => setAnswer(choice)}
                aria-pressed={selected}
                className={`flex min-h-11 items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition disabled:cursor-default ${feedbackClass}`}
              >
                <span className="font-mono text-xs opacity-60">{String.fromCharCode(65 + choiceIndex)}.</span>
                <span>{choice}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            checkAnswer();
          }}
        >
          <label htmlFor={`restaurant-answer-${question.id}`} className="sr-only">
            Cụm từ còn thiếu
          </label>
          <input
            id={`restaurant-answer-${question.id}`}
            type="text"
            autoComplete="off"
            value={answer}
            disabled={result !== null}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder="Nhập cụm từ tiếng Anh..."
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 disabled:opacity-70 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <button type="submit" disabled={!answer.trim() || result !== null} className={primaryButtonClass}>
            Kiểm tra
          </button>
        </form>
      )}

      {question.kind === 'choice' && (
        <button
          type="button"
          disabled={!answer || result !== null}
          onClick={checkAnswer}
          className={`${primaryButtonClass} mt-4 w-full sm:w-auto`}
        >
          Kiểm tra
        </button>
      )}

      {result !== null && (
        <div
          role="status"
          className={`mt-4 rounded-lg p-4 text-sm leading-relaxed ${
            result
              ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200'
          }`}
        >
          <p className="font-semibold">
            {result ? 'Chính xác!' : `Chưa chính xác. Đáp án đúng: ${question.answer}`}
          </p>
          <p className="mt-1">{question.explanation}</p>
        </div>
      )}

      <div className="mt-5 flex justify-end">
        <button type="button" disabled={result === null} onClick={advance} className={secondaryButtonClass}>
          {index === questions.length - 1 ? 'Làm lại mini-game ↺' : 'Câu tiếp theo →'}
        </button>
      </div>
    </article>
  );
}
