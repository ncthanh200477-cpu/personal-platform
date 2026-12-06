'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  englishTopics,
  type EnglishDialogue,
  type EnglishTopic,
} from '@/data/english-lab';
import {
  RobotMascot,
  SceneIllustration,
  type MascotMood,
} from '@/components/EnglishLabIllustrations';
import MemberAccount from '@/components/MemberAccount';
import LabMemberProgress, { useLabProgress } from '@/components/LabMemberProgress';
import MemberDownloadButton from '@/components/MemberDownloadButton';
import {
  EnglishLabRestaurantFlashcards,
  EnglishLabRestaurantPractice,
} from '@/components/EnglishLabRestaurantActivities';

type LabMode = 'notebook' | 'shadowing' | 'dictation' | 'games';

const cardClass =
  'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0A192F] sm:p-6';

const secondaryButtonClass =
  'inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-sky-500 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-sky-300';

const primaryButtonClass =
  'inline-flex min-h-11 items-center justify-center rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50';

const modes: { id: LabMode; label: string; detail: string }[] = [
  { id: 'notebook', label: 'Sổ tay & Từ vựng', detail: 'Mẫu câu · Video' },
  { id: 'shadowing', label: 'Shadowing Studio', detail: 'Nghe · Ghi âm' },
  { id: 'dictation', label: 'Luyện chép từ', detail: 'Dictation' },
  { id: 'games', label: 'Trò chơi phản xạ', detail: 'Phản xạ · Ghép câu' },
];

function shuffle<T>(items: T[]): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function normalizeAnswer(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightVocabulary(text: string, dialogue: EnglishDialogue) {
  const terms = dialogue.vocab
    .map(({ term }) => term)
    .filter((term) => !term.includes('...'))
    .sort((first, second) => second.length - first.length);

  if (terms.length === 0) return text;

  const expression = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  return text.split(expression).map((part, index) => {
    const isVocabulary = terms.some((term) => term.toLowerCase() === part.toLowerCase());
    return isVocabulary ? (
      <mark
        key={`${part}-${index}`}
        className="rounded bg-amber-100 px-0.5 text-amber-900 dark:bg-amber-300/15 dark:text-amber-200"
      >
        {part}
      </mark>
    ) : (
      part
    );
  });
}

function getDictation(dialogue: EnglishDialogue) {
  const choices = dialogue.vocab.flatMap((item) => {
    const candidates = [dialogue.question, dialogue.answer].filter((sentence) =>
      sentence.toLowerCase().includes(item.term.toLowerCase())
    );
    return candidates.map((sentence) => ({ sentence, target: item.term }));
  });

  if (choices.length > 0) {
    return choices[Math.floor(Math.random() * choices.length)];
  }

  const target = dialogue.answer.split(/\s+/)[0].replace(/[.,!?]$/, '');
  return { sentence: dialogue.answer, target };
}

export default function EnglishLab() {
  const [topicIndex, setTopicIndex] = useState(0);
  const [activeMode, setActiveMode] = useState<LabMode>('notebook');
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [videoStart, setVideoStart] = useState<number | null>(null);
  const [speechError, setSpeechError] = useState('');
  const [speechAccent, setSpeechAccent] = useState<'en-US' | 'en-GB'>('en-US');
  const [speechRate, setSpeechRate] = useState<0.75 | 1>(1);
  const [recording, setRecording] = useState(false);
  const [recordingError, setRecordingError] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [dictationIndex, setDictationIndex] = useState(0);
  const [dictationInput, setDictationInput] = useState('');
  const [dictationResult, setDictationResult] = useState<'correct' | 'incorrect' | null>(null);
  const [dictationScore, setDictationScore] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [scenarioQuizIndex, setScenarioQuizIndex] = useState(0);
  const [scenarioChoice, setScenarioChoice] = useState<number | null>(null);
  const [scenarioFeedback, setScenarioFeedback] = useState('');
  const [scenarioScore, setScenarioScore] = useState(0);
  const [quizSeconds, setQuizSeconds] = useState(10);
  const [scrambleIndex, setScrambleIndex] = useState(0);
  const [selectedWords, setSelectedWords] = useState<number[]>([]);
  const [scrambleFeedback, setScrambleFeedback] = useState('');
  const [scrambleScore, setScrambleScore] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioUrlRef = useRef('');

  const topic: EnglishTopic = englishTopics[topicIndex] ?? englishTopics[0];
  const isRestaurantTopic = topic.id === 'restaurant-dining';
  const progress = useLabProgress('english', topic.id);
  const scenario = topic.scenarios[scenarioIndex] ?? topic.scenarios[0];
  const currentDialogue = scenario.dialogues[dialogueIndex] ?? scenario.dialogues[0];
  const allDialogues = useMemo(
    () => topic.scenarios.flatMap((item) => item.dialogues),
    [topic]
  );
  const completedScenarioCount = topic.scenarios.filter((item) =>
    item.dialogues.every((itemDialogue) => progress.completedIds.includes(itemDialogue.id))
  ).length;
  const dictationDialogue = allDialogues[dictationIndex] ?? allDialogues[0];
  const dictation = useMemo(
    () => getDictation(dictationDialogue),
    [dictationDialogue]
  );
  const quizDialogue = allDialogues[scenarioQuizIndex] ?? allDialogues[0];
  const quizChoices = useMemo(() => {
    const distractors = allDialogues
      .filter((item) => item.id !== quizDialogue.id)
      .map((item) => item.answer)
      .filter((answer, index, answers) => answer !== quizDialogue.answer && answers.indexOf(answer) === index);
    return shuffle([
      quizDialogue.answer,
      ...shuffle(distractors).slice(0, Math.min(3, distractors.length)),
    ]);
  }, [allDialogues, quizDialogue]);
  const scrambleDialogue = allDialogues[scrambleIndex] ?? allDialogues[0];
  const scrambleWords = useMemo(
    () =>
      shuffle(
        scrambleDialogue.answer
          .match(/\S+/g)
          ?.map((word, index) => ({ word, index })) ?? []
      ),
    [scrambleDialogue]
  );
  const selectedScrambleText = selectedWords
    .map((wordIndex) => scrambleDialogue.answer.match(/\S+/g)?.[wordIndex] ?? '')
    .join(' ');
  const dictationMaskedSentence = dictation.sentence.replace(
    new RegExp(escapeRegExp(dictation.target), 'i'),
    '________'
  );
  const activeSpeechAccent = isRestaurantTopic ? speechAccent : 'en-US';
  const activeSpeechRate = isRestaurantTopic ? speechRate : 1;
  useEffect(() => {
    if (activeMode !== 'games' || scenarioChoice !== null) return;

    let remaining = 10;
    const timer = window.setInterval(() => {
      remaining -= 1;
      setQuizSeconds(remaining);
      if (remaining === 0) {
        window.clearInterval(timer);
        setScenarioChoice(-1);
        setScenarioFeedback(`Hết giờ! Câu trả lời phù hợp là: ${quizDialogue.answer}`);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeMode, scenarioChoice, quizDialogue]);

  useEffect(
    () => () => {
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop();
        recorder.stream.getTracks().forEach((track) => track.stop());
      }
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      window.speechSynthesis?.cancel();
    },
    []
  );

  const speak = (text: string, rate: number = activeSpeechRate) => {
    setSpeechError('');
    if (!('speechSynthesis' in window)) {
      setSpeechError('Trình duyệt này chưa hỗ trợ phát âm tự động.');
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = activeSpeechAccent;
    utterance.rate = rate;
    const selectedVoice = window.speechSynthesis
      .getVoices()
      .find((voice) => voice.lang.toLowerCase() === activeSpeechAccent.toLowerCase());
    if (selectedVoice) utterance.voice = selectedVoice;
    utterance.onerror = () => setSpeechError('Không thể phát âm thanh. Vui lòng thử lại.');
    window.speechSynthesis.speak(utterance);
  };

  const startOrStopRecording = async () => {
    setRecordingError('');
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecordingError('Trình duyệt hoặc kết nối hiện tại không hỗ trợ ghi âm.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const options = MediaRecorder.isTypeSupported('audio/webm')
        ? { mimeType: 'audio/webm' }
        : undefined;
      const recorder = new MediaRecorder(stream, options);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onerror = () => {
        setRecordingError('Đã xảy ra lỗi khi ghi âm. Vui lòng thử lại.');
        setRecording(false);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        if (chunks.length === 0) {
          setRecordingError('Không thu được âm thanh. Hãy kiểm tra microphone và thử lại.');
          return;
        }
        if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
        const url = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
        audioUrlRef.current = url;
        setAudioUrl(url);
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setAudioUrl('');
    } catch (error) {
      setRecordingError(
        error instanceof Error && error.name === 'NotAllowedError'
          ? 'Bạn chưa cấp quyền microphone. Hãy cho phép truy cập microphone rồi thử lại.'
          : 'Không thể truy cập microphone. Hãy kiểm tra thiết bị và quyền trình duyệt.'
      );
    }
  };

  const checkDictation = () => {
    if (dictationResult !== null) return;

    const correct = normalizeAnswer(dictationInput) === normalizeAnswer(dictation.target);
    setDictationResult(correct ? 'correct' : 'incorrect');
    if (correct) {
      setDictationScore((score) => score + 1);
      void progress.saveCompleted(
        dictationDialogue.id,
        (scenarioScore + scrambleScore) * 100 + (dictationScore + 1) * 50
      );
    }
  };

  const nextDictation = () => {
    setDictationIndex((index) => (index + 1) % allDialogues.length);
    setDictationInput('');
    setDictationResult(null);
    setShowHint(false);
  };

  const chooseScenarioAnswer = (choiceIndex: number) => {
    if (scenarioChoice !== null) return;
    setScenarioChoice(choiceIndex);
    const correct = quizChoices[choiceIndex] === quizDialogue.answer;
    setScenarioFeedback(
      correct
        ? 'Chính xác! Câu trả lời này phù hợp với tình huống.'
        : `Chưa phù hợp. Câu trả lời tự nhiên nhất là: ${quizDialogue.answer}`
    );
    if (correct) {
      setScenarioScore((score) => score + 1);
      void progress.saveCompleted(
        quizDialogue.id,
        (scenarioScore + 1 + scrambleScore) * 100 + dictationScore * 50
      );
    }
  };

  const nextScenarioQuestion = () => {
    setScenarioQuizIndex((index) => (index + 1) % allDialogues.length);
    setScenarioChoice(null);
    setScenarioFeedback('');
    setQuizSeconds(10);
  };

  const checkScramble = () => {
    if (scrambleFeedback.startsWith('Chính xác')) return;

    if (normalizeAnswer(selectedScrambleText) === normalizeAnswer(scrambleDialogue.answer)) {
      setScrambleScore((score) => score + 1);
      setScrambleFeedback('Chính xác! Bạn đã ghép đúng câu.');
      void progress.saveCompleted(
        scrambleDialogue.id,
        (scenarioScore + scrambleScore + 1) * 100 + dictationScore * 50
      );
    } else {
      setScrambleFeedback('Chưa đúng thứ tự. Hãy thử sắp xếp lại các từ.');
    }
  };

  const nextScramble = () => {
    setScrambleIndex((index) => (index + 1) % allDialogues.length);
    setSelectedWords([]);
    setScrambleFeedback('');
  };

  let mascotMood: MascotMood = 'welcome';
  let mascotMessage = 'Chọn một hoạt động rồi cùng luyện tiếng Anh nhé!';

  if (activeMode === 'dictation' && dictationResult) {
    mascotMood = dictationResult === 'correct' ? 'happy' : 'thinking';
    mascotMessage =
      dictationResult === 'correct'
        ? 'Tuyệt vời! Bạn nghe và nhận ra từ rất chuẩn.'
        : 'Gần đúng rồi. Nghe lại câu và thử thêm lần nữa nhé.';
  } else if (activeMode === 'games') {
    if (scenarioChoice !== null) {
      mascotMood =
        scenarioChoice >= 0 && quizChoices[scenarioChoice] === quizDialogue.answer
          ? 'happy'
          : 'thinking';
      mascotMessage =
        scenarioChoice >= 0 && quizChoices[scenarioChoice] === quizDialogue.answer
          ? 'Đáp án tự nhiên đấy! Sẵn sàng cho tình huống kế tiếp chưa?'
          : 'Cùng xem lại câu trả lời phù hợp rồi thử tình huống khác nhé.';
    } else if (scrambleFeedback) {
      mascotMood = scrambleFeedback.startsWith('Chính xác') ? 'happy' : 'thinking';
      mascotMessage = scrambleFeedback;
    } else {
      mascotMessage = 'Bạn có 10 giây để chọn câu trả lời tự nhiên nhất!';
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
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
        <div className="relative flex items-center justify-between gap-2 sm:gap-5">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-sky-700 dark:text-sky-300">
              ENGLISH PRACTICE · LISTEN · SPEAK · PLAY
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl lg:text-5xl">
              English Lab
            </h1>
            <p className="mt-4 max-w-3xl leading-relaxed text-slate-600 dark:text-slate-300">
              Không gian luyện tiếng Anh giao tiếp qua mẫu câu thực tế, nghe nhại, chép từ và trò
              chơi phản xạ. Học theo nhịp độ của bạn, trên cả máy tính lẫn điện thoại.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 font-mono text-[10px] text-slate-600 dark:text-slate-300 sm:text-[11px]">
              <span className="rounded-full border border-slate-300 bg-white/80 px-3 py-1 dark:border-slate-700 dark:bg-slate-900/60">
                {topic.scenarios.length} CHẶNG TÌNH HUỐNG
              </span>
              <span className="rounded-full border border-slate-300 bg-white/80 px-3 py-1 dark:border-slate-700 dark:bg-slate-900/60">
                {allDialogues.length} MẪU HỘI THOẠI
              </span>
              <span className="rounded-full border border-slate-300 bg-white/80 px-3 py-1 dark:border-slate-700 dark:bg-slate-900/60">
                4 CHẾ ĐỘ LUYỆN TẬP
              </span>
            </div>
          </div>
          <RobotMascot mood="welcome" className="h-20 w-20 shrink-0 sm:h-36 sm:w-36" />
        </div>
      </header>

      <div className="mt-4 flex justify-end">
        <MemberAccount nextPath="/english-lab" />
      </div>
      <LabMemberProgress
        progress={progress}
        nextPath="/english-lab"
        completedCount={completedScenarioCount}
        totalCount={topic.scenarios.length}
      />

      <section className="mt-8 flex flex-wrap items-end justify-between gap-4" aria-label="Chọn chủ đề">
        <div className="min-w-0 flex-1">
          <label
            htmlFor="english-topic"
            className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
          >
            Chủ đề học
          </label>
          <select
            id="english-topic"
            value={topicIndex}
            onChange={(event) => {
              setTopicIndex(Number(event.target.value));
              setScenarioIndex(0);
              setDialogueIndex(0);
              setVideoStart(null);
              setDictationIndex(0);
              setScenarioQuizIndex(0);
              setScrambleIndex(0);
              setScenarioChoice(null);
              setScenarioFeedback('');
              setQuizSeconds(10);
              setScenarioScore(0);
              setDictationScore(0);
              setScrambleScore(0);
            }}
            className="min-h-11 w-full max-w-xl rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-[#0A192F] dark:text-slate-100"
          >
            {englishTopics.map((item, index) => (
              <option key={item.id} value={index}>
                {item.title}
              </option>
            ))}
          </select>
        </div>
        <MemberDownloadButton
          href={topic.materialUrl}
          label={topic.materialLabel}
          className={secondaryButtonClass}
        />
      </section>

      <nav
        aria-label="Chế độ luyện tập"
        className="mt-7 grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white/80 p-2 dark:border-slate-800 dark:bg-[#0A192F]/80 sm:grid-cols-4"
      >
        {modes.map((mode, index) => (
          <button
            key={mode.id}
            type="button"
            onClick={() => {
              if (mode.id === 'games' && scenarioChoice === null) setQuizSeconds(10);
              setActiveMode(mode.id);
            }}
            aria-pressed={activeMode === mode.id}
            className={`min-h-16 rounded-xl px-3 py-2 text-left transition ${
              activeMode === mode.id
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <span className="block text-xs font-mono opacity-75">0{index + 1}</span>
            <span className="mt-0.5 block text-sm font-semibold">{mode.label}</span>
            <span className="mt-0.5 hidden text-[11px] opacity-75 sm:block">{mode.detail}</span>
          </button>
        ))}
      </nav>

      {isRestaurantTopic && (
        <section
          aria-label="Cài đặt giọng đọc"
          className="mt-4 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white/80 p-4 dark:border-slate-800 dark:bg-[#0A192F]/80"
        >
          <div>
            <label htmlFor="restaurant-voice-accent" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Giọng đọc
            </label>
            <select
              id="restaurant-voice-accent"
              value={speechAccent}
              onChange={(event) => setSpeechAccent(event.target.value === 'en-GB' ? 'en-GB' : 'en-US')}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 dark:border-slate-700 dark:bg-[#0A192F] dark:text-slate-100"
            >
              <option value="en-US">Anh-Mỹ (US)</option>
              <option value="en-GB">Anh-Anh (UK)</option>
            </select>
          </div>
          <div>
            <label htmlFor="restaurant-voice-rate" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Tốc độ đọc
            </label>
            <select
              id="restaurant-voice-rate"
              value={speechRate}
              onChange={(event) => setSpeechRate(event.target.value === '0.75' ? 0.75 : 1)}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 dark:border-slate-700 dark:bg-[#0A192F] dark:text-slate-100"
            >
              <option value={0.75}>Chậm · 0.75x</option>
              <option value={1}>Thường · 1.0x</option>
            </select>
          </div>
          <p className="pb-2 text-xs text-slate-500 dark:text-slate-400">
            Áp dụng cho các nút nghe phát âm trong chủ đề này.
          </p>
        </section>
      )}

      <section
        aria-live="polite"
        className="mt-4 flex items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50/80 px-4 py-3 dark:border-sky-900/70 dark:bg-sky-950/25 sm:gap-5 sm:px-5"
      >
        <RobotMascot mood={mascotMood} className="h-16 w-16 shrink-0 sm:h-20 sm:w-20" />
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sky-700 dark:text-sky-300">
            {mascotMood === 'happy'
              ? 'HIGH FIVE!'
              : mascotMood === 'thinking'
                ? 'KEEP PRACTICING'
                : 'YOUR STUDY BUDDY'}
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100 sm:text-base">
            {mascotMessage}
          </p>
        </div>
      </section>

      {activeMode === 'notebook' && (
        <section className="mt-7 grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className={cardClass}>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              {topic.scenarios.length} chặng luyện tập
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-1">
              {topic.scenarios.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setScenarioIndex(index);
                    setDialogueIndex(0);
                    setVideoStart(null);
                  }}
                  aria-pressed={scenarioIndex === index}
                  className={`flex min-h-14 items-center justify-between gap-1.5 rounded-lg border px-2 py-2 text-left text-xs transition sm:gap-2 sm:px-3 ${
                    scenarioIndex === index
                      ? 'border-sky-500 bg-sky-50 font-semibold text-sky-900 dark:border-sky-500/70 dark:bg-sky-950/40 dark:text-sky-200'
                      : 'border-slate-200 text-slate-600 hover:border-sky-300 dark:border-slate-800 dark:text-slate-300 dark:hover:border-sky-800'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                    <SceneIllustration sceneId={item.id} className="h-8 w-12 shrink-0 sm:h-9 sm:w-14" />
                    <span className="min-w-0 leading-snug">
                      <span className="font-mono opacity-70">{String(index + 1).padStart(2, '0')}. </span>
                      {item.title}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[10px] opacity-70">
                    {Math.floor(item.startTime / 60)}:{String(item.startTime % 60).padStart(2, '0')}
                  </span>
                </button>
              ))}
            </div>
          </aside>

          <div className="space-y-5">
            <article className={cardClass}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                  <SceneIllustration sceneId={scenario.id} className="h-12 w-[4.5rem] shrink-0 sm:h-[4.5rem] sm:w-28" />
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sky-700 dark:text-sky-300">
                      CHẶNG {String(scenarioIndex + 1).padStart(2, '0')} / {topic.scenarios.length}
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                      {scenario.title}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setVideoStart(scenario.startTime)}
                  className={secondaryButtonClass}
                >
                  ▶ Mở đúng đoạn trên Video
                </button>
              </div>

              <div className="mt-5 space-y-3">
                {scenario.dialogues.map((item, index) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/50"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        ĐỐI THOẠI {String(index + 1).padStart(2, '0')}
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => speak(`${item.question} ${item.answer}`)}
                          className="text-xs font-semibold text-sky-700 hover:text-sky-900 dark:text-sky-300 dark:hover:text-white"
                        >
                          🔊 Nghe phát âm
                        </button>
                        <button
                          type="button"
                          onClick={() => setVideoStart(item.startTime)}
                          className="text-xs font-semibold text-slate-600 hover:text-sky-700 dark:text-slate-300 dark:hover:text-sky-300"
                          aria-label={`Phát video từ ${Math.floor(item.startTime / 60)} phút ${item.startTime % 60} giây`}
                        >
                          ▶ {Math.floor(item.startTime / 60)}:{String(item.startTime % 60).padStart(2, '0')}
                        </button>
                      </div>
                    </div>
                    <p className="mt-3 whitespace-pre-line text-base font-semibold leading-relaxed text-slate-900 dark:text-white sm:text-lg">
                      <span className="text-sky-700 dark:text-sky-300">Q:</span>{' '}
                      {highlightVocabulary(item.question, item)}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {item.questionVi}
                    </p>
                    <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-slate-800 dark:text-slate-100 sm:text-lg">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-300">A:</span>{' '}
                      {highlightVocabulary(item.answer, item)}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {item.answerVi}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.vocab.map((word) => (
                        <span
                          key={word.term}
                          title={word.meaning}
                          className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200"
                        >
                          {word.term} <span className="opacity-70">· {word.meaning}</span>
                        </span>
                      ))}
                    </div>
                    {item.explanation && (
                      <p className="mt-3 rounded-lg border-l-2 border-sky-400 bg-sky-50/80 px-3 py-2 text-xs leading-relaxed text-sky-900 dark:bg-sky-950/30 dark:text-sky-200">
                        <span className="font-semibold">Mẫu câu hay: </span>
                        {item.explanation}
                      </p>
                    )}
                  </article>
                ))}
              </div>
              {speechError && (
                <p role="status" className="mt-3 text-sm text-rose-700 dark:text-rose-300">
                  {speechError}
                </p>
              )}
            </article>

            {topic.flashcards && (
              <EnglishLabRestaurantFlashcards flashcards={topic.flashcards} />
            )}

            {videoStart !== null && (
              <article className={cardClass}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      Video bài học · {scenario.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Bắt đầu tại {Math.floor(videoStart / 60)}:{String(videoStart % 60).padStart(2, '0')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVideoStart(null)}
                    className={secondaryButtonClass}
                    aria-label="Đóng video"
                  >
                    Đóng
                  </button>
                </div>
                <div className="aspect-video overflow-hidden rounded-xl bg-black">
                  <iframe
                    title={`Video tiếng Anh: ${scenario.title}`}
                    src={`https://www.youtube-nocookie.com/embed/${topic.videoId}?start=${videoStart}&autoplay=1&rel=0`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                </div>
              </article>
            )}
          </div>
        </section>
      )}

      {activeMode === 'shadowing' && (
        <section className="mt-7 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <article className={cardClass}>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sky-700 dark:text-sky-300">
              SHADOWING STUDIO · {scenario.title}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              Nghe mẫu, nhại lại, rồi tự kiểm tra
            </h2>
            <SceneIllustration sceneId={scenario.id} className="mt-4 h-auto w-40 sm:w-52" />
            <div className="mt-6 space-y-4">
              <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5 dark:border-sky-900/70 dark:bg-sky-950/30 sm:p-7">
                <p className="font-mono text-xs uppercase tracking-wider text-sky-700 dark:text-sky-300">
                  HỎI
                </p>
                <p className="mt-3 text-2xl font-semibold leading-relaxed text-slate-950 dark:text-white sm:text-3xl">
                  {currentDialogue.question}
                </p>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{currentDialogue.questionVi}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {isRestaurantTopic ? (
                    <button type="button" onClick={() => speak(currentDialogue.question)} className={secondaryButtonClass}>
                      ▶ Nghe theo cài đặt
                    </button>
                  ) : (
                    <>
                      <button type="button" onClick={() => speak(currentDialogue.question, 0.78)} className={secondaryButtonClass}>
                        ▶ Nghe chậm
                      </button>
                      <button type="button" onClick={() => speak(currentDialogue.question)} className={secondaryButtonClass}>
                        ▶ Nghe thường
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900/70 dark:bg-emerald-950/25 sm:p-7">
                <p className="font-mono text-xs uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  TRẢ LỜI MẪU
                </p>
                <p className="mt-3 text-2xl font-semibold leading-relaxed text-slate-950 dark:text-white sm:text-3xl">
                  {currentDialogue.answer}
                </p>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{currentDialogue.answerVi}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {isRestaurantTopic ? (
                    <button type="button" onClick={() => speak(currentDialogue.answer)} className={secondaryButtonClass}>
                      ▶ Nghe theo cài đặt
                    </button>
                  ) : (
                    <>
                      <button type="button" onClick={() => speak(currentDialogue.answer, 0.78)} className={secondaryButtonClass}>
                        ▶ Nghe chậm
                      </button>
                      <button type="button" onClick={() => speak(currentDialogue.answer)} className={secondaryButtonClass}>
                        ▶ Nghe thường
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
            {speechError && <p role="status" className="mt-3 text-sm text-rose-700 dark:text-rose-300">{speechError}</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const nextDialogue = (dialogueIndex + 1) % scenario.dialogues.length;
                  setDialogueIndex(nextDialogue);
                }}
                className={primaryButtonClass}
              >
                Cặp hội thoại tiếp theo →
              </button>
              <select
                aria-label="Chọn cặp hội thoại"
                value={dialogueIndex}
                onChange={(event) => setDialogueIndex(Number(event.target.value))}
                className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 dark:border-slate-700 dark:bg-[#0A192F] dark:text-slate-100"
              >
                {scenario.dialogues.map((item, index) => (
                  <option key={item.id} value={index}>{index + 1}. {item.question}</option>
                ))}
              </select>
            </div>
          </article>

          <aside className={cardClass}>
            <p className="font-mono text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-300">
              YOUR TURN
            </p>
            <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
              Ghi âm giọng của bạn
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Nhại lại câu trả lời mẫu, sau đó nghe bản thu để tự kiểm tra nhịp điệu và độ rõ.
              Âm thanh được xử lý ngay trong trình duyệt.
            </p>
            <button
              type="button"
              onClick={startOrStopRecording}
              aria-pressed={recording}
              className={`mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white transition ${
                recording ? 'bg-rose-600 hover:bg-rose-500' : 'bg-sky-600 hover:bg-sky-500'
              }`}
            >
              <span aria-hidden="true">{recording ? '■' : '●'}</span>
              {recording ? 'Dừng ghi âm' : 'Ghi âm giọng của bạn'}
            </button>
            {recording && (
              <p role="status" className="mt-3 text-center text-sm font-medium text-rose-700 dark:text-rose-300">
                Đang ghi âm… hãy nói câu trả lời mẫu.
              </p>
            )}
            {recordingError && (
              <p role="alert" className="mt-3 text-sm leading-relaxed text-rose-700 dark:text-rose-300">
                {recordingError}
              </p>
            )}
            {audioUrl && (
              <div className="mt-5 rounded-xl bg-slate-100 p-4 dark:bg-slate-900">
                <p className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Bản ghi của bạn
                </p>
                <audio controls src={audioUrl} className="w-full">
                  Trình duyệt không hỗ trợ phát âm thanh.
                </audio>
              </div>
            )}
          </aside>
        </section>
      )}

      {activeMode === 'dictation' && (
        <section className="mt-7">
          <article className={`${cardClass} mx-auto max-w-3xl`}>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sky-700 dark:text-sky-300">
              DICTATION · CÂU {dictationIndex + 1} / {allDialogues.length}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              Nghe và điền từ còn thiếu
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Nghe câu tiếng Anh, tập trung vào từ vựng trọng tâm rồi nhập từ hoặc cụm từ bị ẩn.
            </p>

            <div className="mt-6 rounded-2xl bg-slate-50 p-5 dark:bg-slate-900/60 sm:p-7">
              <p className="text-center text-xl font-semibold leading-relaxed text-slate-900 dark:text-white sm:text-2xl">
                {dictationMaskedSentence}
              </p>
              <p className="mt-3 text-center text-sm text-slate-500 dark:text-slate-400">
                {dictation.sentence === dictationDialogue.question
                  ? dictationDialogue.questionVi
                  : dictationDialogue.answerVi}
              </p>
              <div className="mt-5 flex justify-center">
                <button type="button" onClick={() => speak(dictation.sentence)} className={primaryButtonClass}>
                  🔊 Nghe câu
                </button>
              </div>
            </div>

            <form
              className="mt-5"
              onSubmit={(event) => {
                event.preventDefault();
                checkDictation();
              }}
            >
              <label htmlFor="dictation-answer" className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-200">
                Từ hoặc cụm từ còn thiếu
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="dictation-answer"
                  type="text"
                  autoComplete="off"
                  value={dictationInput}
                  onChange={(event) => {
                    setDictationInput(event.target.value);
                    setDictationResult(null);
                  }}
                  placeholder="Gõ từ bạn nghe được..."
                  className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button type="submit" disabled={!dictationInput.trim()} className={primaryButtonClass}>
                  Kiểm tra
                </button>
                <button type="button" onClick={() => setShowHint((visible) => !visible)} className={secondaryButtonClass}>
                  {showHint ? 'Ẩn gợi ý' : 'Gợi ý'}
                </button>
              </div>
            </form>

            {showHint && (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                Gợi ý: {dictationDialogue.vocab.find((word) => word.term === dictation.target)?.meaning ?? 'Từ vựng trong câu'}
                {' · '}Bắt đầu bằng “{dictation.target[0]?.toUpperCase()}”
              </p>
            )}
            {dictationResult && (
              <p
                role="status"
                className={`mt-4 rounded-lg p-3 text-sm font-semibold ${
                  dictationResult === 'correct'
                    ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                }`}
              >
                {dictationResult === 'correct'
                  ? 'Chính xác! Bạn nghe rất tốt.'
                  : 'Chưa chính xác — hãy nghe lại hoặc dùng gợi ý.'}
              </p>
            )}
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={nextDictation} className={secondaryButtonClass}>
                Câu tiếp theo →
              </button>
            </div>
          </article>
        </section>
      )}

      {activeMode === 'games' && (
        <section className="mt-7 grid items-start gap-5 xl:grid-cols-2">
          <article className={cardClass}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-300">
                  GAME A · 10 GIÂY
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                  Phản xạ tình huống
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Chọn câu đáp phù hợp nhất với nhân viên.
                </p>
              </div>
              <span className="rounded-full bg-sky-100 px-3 py-1 font-mono text-xs text-sky-800 dark:bg-sky-400/10 dark:text-sky-300">
                Điểm {scenarioScore}
              </span>
            </div>
            <div className="mt-5 flex items-center justify-between gap-3">
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {scenarioQuizIndex + 1} / {allDialogues.length} · {topic.scenarios.find((item) =>
                  item.dialogues.some((dialogueItem) => dialogueItem.id === quizDialogue.id)
                )?.title}
              </span>
              <span
                aria-label={`${quizSeconds} giây còn lại`}
                className={`rounded-full px-3 py-1 font-mono text-sm font-bold ${
                  quizSeconds <= 3
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                00:{String(quizSeconds).padStart(2, '0')}
              </span>
            </div>
            <p className="mt-5 rounded-xl bg-slate-50 p-4 text-lg font-semibold leading-relaxed text-slate-900 dark:bg-slate-900/60 dark:text-white">
              “{quizDialogue.question}”
            </p>
            <div className="mt-4 space-y-2">
              {quizChoices.map((choice, index) => {
                const isCorrect = choice === quizDialogue.answer;
                const selected = scenarioChoice === index;
                const feedbackClass =
                  scenarioChoice !== null && isCorrect
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                    : selected
                      ? 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-200';
                return (
                  <button
                    key={`${quizDialogue.id}-${choice}`}
                    type="button"
                    disabled={scenarioChoice !== null}
                    onClick={() => chooseScenarioAnswer(index)}
                    aria-pressed={selected}
                    className={`flex min-h-11 w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition disabled:cursor-default ${feedbackClass}`}
                  >
                    <span className="font-mono text-xs opacity-60">{String.fromCharCode(65 + index)}.</span>
                    <span>{choice}</span>
                  </button>
                );
              })}
            </div>
            {scenarioFeedback && (
              <p role="status" className="mt-4 rounded-lg bg-sky-50 p-3 text-sm leading-relaxed text-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
                {scenarioFeedback}
              </p>
            )}
            <button
              type="button"
              disabled={scenarioChoice === null}
              onClick={nextScenarioQuestion}
              className={`${primaryButtonClass} mt-4 w-full`}
            >
              Câu hỏi tiếp theo →
            </button>
          </article>

          <article className={cardClass}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-sky-700 dark:text-sky-300">
                  GAME B · WORD PUZZLE
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                  Ghép từ thành câu
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Chạm các từ theo đúng thứ tự để tạo câu trả lời.
                </p>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 font-mono text-xs text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300">
                Điểm {scrambleScore}
              </span>
            </div>
            <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-900/60">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                CÂU HỎI
              </p>
              <p className="mt-2 font-semibold leading-relaxed text-slate-900 dark:text-white">
                {scrambleDialogue.question}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {scrambleDialogue.questionVi}
              </p>
            </div>
            <div className="mt-4 min-h-16 rounded-xl border border-dashed border-sky-300 bg-sky-50/70 p-3 dark:border-sky-800 dark:bg-sky-950/20">
              <p className="text-sm leading-relaxed text-slate-900 dark:text-white">
                {selectedScrambleText || <span className="text-slate-400">Câu của bạn sẽ hiện ở đây…</span>}
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {scrambleWords.map(({ word, index }) => (
                <button
                  key={`${scrambleDialogue.id}-word-${index}`}
                  type="button"
                  disabled={selectedWords.includes(index)}
                  onClick={() => {
                    setSelectedWords((words) => [...words, index]);
                    setScrambleFeedback('');
                  }}
                  className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 transition hover:border-sky-500 disabled:cursor-not-allowed disabled:opacity-30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {word}
                </button>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={selectedWords.length === 0}
                onClick={() => {
                  setSelectedWords([]);
                  setScrambleFeedback('');
                }}
                className={secondaryButtonClass}
              >
                Xóa câu
              </button>
              <button
                type="button"
                disabled={
                  selectedWords.length !== scrambleWords.length ||
                  scrambleFeedback.startsWith('Chính xác')
                }
                onClick={checkScramble}
                className={primaryButtonClass}
              >
                Kiểm tra câu
              </button>
              {scrambleFeedback.startsWith('Chính xác') && (
                <button type="button" onClick={nextScramble} className={secondaryButtonClass}>
                  Câu tiếp theo →
                </button>
              )}
            </div>
            {scrambleFeedback && (
              <p role="status" className={`mt-4 rounded-lg p-3 text-sm font-semibold ${
                scrambleFeedback.startsWith('Chính xác')
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
              }`}>
                {scrambleFeedback}
              </p>
            )}
          </article>

          {topic.practiceQuestions && (
            <EnglishLabRestaurantPractice
              key={topic.id}
              questions={topic.practiceQuestions}
              saveCompleted={progress.saveCompleted}
            />
          )}
        </section>
      )}
    </div>
  );
}
