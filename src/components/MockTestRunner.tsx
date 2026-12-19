import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import { EXAM_SETS, SUBJECT_BY_ID, SUBJECTS } from '../data/nsiQuestionBank';
import {
  ExamAttemptRecord,
  ExamConfig,
  QuestionItem,
  SubjectId,
} from '../types/questionBank';
import {
  CalculatedExamSummary,
  calculateExamResult,
  formatTimerClock,
  isMcqQuestion,
  selectMockQuestions,
  toBengaliDigits,
} from '../utils/examEngine';
import { QuestionCard } from './QuestionCard';

interface MockTestRunnerProps {
  questions: QuestionItem[];
  questionsById: Record<string, QuestionItem>;
  activeConfig: ExamConfig | null;
  bookmarkSet: Set<string>;
  onStartExam: (config: ExamConfig) => void;
  onExitExam: () => void;
  onCompleteExam: (attempt: ExamAttemptRecord) => void;
  onRecordSingleAnswer: (questionId: string, selectedIndex: number, isCorrect: boolean) => void;
  onToggleBookmark: (id: string) => void;
}

export const MockTestRunner: React.FC<MockTestRunnerProps> = ({
  questions,
  questionsById,
  activeConfig,
  bookmarkSet,
  onStartExam,
  onExitExam,
  onCompleteExam,
  onRecordSingleAnswer,
  onToggleBookmark,
}) => {
  // Setup state
  const [selectedSubjects, setSelectedSubjects] = useState<SubjectId[]>(
    SUBJECTS.map((s) => s.id)
  );
  const [selectedChapter, setSelectedChapter] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [setSearchQuery, setSetSearchQuery] = useState<string>('');
  const [questionCount, setQuestionCount] = useState<number>(20);
  const [durationMinutes, setDurationMinutes] = useState<number>(20);
  const [negativeMarking, setNegativeMarking] = useState<boolean>(true);
  const [instantFeedback, setInstantFeedback] = useState<boolean>(true);

  // Active exam state
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [resultSummary, setResultSummary] = useState<CalculatedExamSummary | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong' | 'correct' | 'skipped'>('all');

  // Reset exam state whenever activeConfig changes
  useEffect(() => {
    if (activeConfig) {
      setAnswers({});
      setSecondsLeft(activeConfig.durationSeconds);
      setElapsedSeconds(0);
      setActiveIndex(0);
      setResultSummary(null);
      setReviewFilter('all');
    }
  }, [activeConfig?.id]);

  // Timer tick
  useEffect(() => {
    if (!activeConfig || resultSummary) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      if (activeConfig.durationSeconds > 0) {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            window.clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeConfig, resultSummary]);

  const handleFinishExam = () => {
    if (!activeConfig || resultSummary) return;
    const summary = calculateExamResult({
      attemptId: `att-${Date.now()}`,
      config: activeConfig,
      questionsById,
      answers,
      durationUsedSeconds: elapsedSeconds,
    });
    setResultSummary(summary);
    onCompleteExam(summary.attempt);
  };

  // Auto-submit when timer hits 0
  useEffect(() => {
    if (activeConfig && activeConfig.durationSeconds > 0 && secondsLeft === 0 && elapsedSeconds > 0 && !resultSummary) {
      handleFinishExam();
    }
  }, [secondsLeft, elapsedSeconds, activeConfig, resultSummary]);

  const examQuestions = useMemo(() => {
    if (!activeConfig) return [];
    return activeConfig.questionIds
      .map((id) => questionsById[id])
      .filter((q): q is QuestionItem => Boolean(q));
  }, [activeConfig, questionsById]);

  const singleSubjectId = selectedSubjects.length === 1 ? selectedSubjects[0] : null;

  const availableChapters = useMemo(() => {
    if (!singleSubjectId) return [];
    const set = new Set<string>();
    for (const q of questions) {
      if (q.subjectId === singleSubjectId && isMcqQuestion(q)) {
        set.add(q.chapter);
      }
    }
    return Array.from(set);
  }, [questions, singleSubjectId]);

  const effectiveChapter =
    singleSubjectId && selectedChapter !== 'all' && availableChapters.includes(selectedChapter)
      ? selectedChapter
      : 'all';

  const availableTopics = useMemo(() => {
    if (!singleSubjectId || effectiveChapter === 'all') return [];
    const set = new Set<string>();
    for (const q of questions) {
      if (q.subjectId === singleSubjectId && q.chapter === effectiveChapter && isMcqQuestion(q)) {
        set.add(q.topic || q.chapter);
      }
    }
    return Array.from(set);
  }, [questions, singleSubjectId, effectiveChapter]);

  const effectiveTopic =
    singleSubjectId &&
    effectiveChapter !== 'all' &&
    selectedTopic !== 'all' &&
    availableTopics.includes(selectedTopic)
      ? selectedTopic
      : 'all';

  const eligiblePoolCount = useMemo(() => {
    const allowed = new Set(selectedSubjects);
    return questions.filter((q) => {
      if (!isMcqQuestion(q) || !allowed.has(q.subjectId)) return false;
      if (effectiveChapter !== 'all' && q.chapter !== effectiveChapter) return false;
      if (effectiveTopic !== 'all' && (q.topic || q.chapter) !== effectiveTopic) return false;
      return true;
    }).length;
  }, [questions, selectedSubjects, effectiveChapter, effectiveTopic]);

  const filteredExamSets = useMemo(() => {
    const query = setSearchQuery.trim().toLowerCase();
    if (!query) return EXAM_SETS;
    return EXAM_SETS.filter((title) => title.toLowerCase().includes(query));
  }, [setSearchQuery]);

  const toggleSubject = (subId: SubjectId) => {
    setSelectedSubjects((prev) =>
      prev.includes(subId) ? prev.filter((id) => id !== subId) : [...prev, subId]
    );
    setSelectedChapter('all');
    setSelectedTopic('all');
  };

  const launchCustomMock = () => {
    if (selectedSubjects.length === 0) return;
    const picked = selectMockQuestions({
      allQuestions: questions,
      subjectIds: selectedSubjects,
      chapters: effectiveChapter !== 'all' ? [effectiveChapter] : undefined,
      topics: effectiveTopic !== 'all' ? [effectiveTopic] : undefined,
      count: questionCount,
    });
    if (picked.length === 0) return;
    const scopeLabel =
      effectiveTopic !== 'all'
        ? effectiveTopic
        : effectiveChapter !== 'all'
        ? effectiveChapter
        : 'কাস্টম মক টেস্ট';
    onStartExam({
      id: `mock-${Date.now()}`,
      title: `${scopeLabel} (${toBengaliDigits(picked.length)} প্রশ্ন)`,
      mode: 'custom_mock',
      questionIds: picked,
      durationSeconds: durationMinutes * 60,
      negativeMarkingPerWrong: negativeMarking ? 0.25 : 0,
      instantFeedback,
    });
  };

  const launchExamSet = (examSet: string) => {
    const ids = questions
      .filter((q) => q.examSet === examSet && isMcqQuestion(q))
      .map((q) => q.id);
    if (ids.length === 0) return;
    onStartExam({
      id: `set-${Date.now()}`,
      title: examSet,
      mode: 'exam_set',
      questionIds: ids,
      durationSeconds: Math.max(15, ids.length) * 60,
      negativeMarkingPerWrong: 0.25,
      instantFeedback,
    });
  };

  // 1. Setup View (when no active exam)
  if (!activeConfig) {
    return (
      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <SlidersHorizontal className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-1 shrink-0" aria-hidden="true" />
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                কাস্টম মক টেস্ট ও মডেল পরীক্ষা তৈরি করুন
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                বিষয়, অধ্যায়/টপিক, প্রশ্নের সংখ্যা, সময় ও তাৎক্ষণিক ব্যাখ্যা মোড সেট করে পরীক্ষা শুরু করুন
              </p>
            </div>
          </div>

          {/* Subject Selection */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                বিষয়সমূহ নির্বাচন করুন
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedSubjects(
                    selectedSubjects.length === SUBJECTS.length ? [] : SUBJECTS.map((s) => s.id)
                  );
                  setSelectedChapter('all');
                  setSelectedTopic('all');
                }}
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                {selectedSubjects.length === SUBJECTS.length ? 'সব বাতিল করুন' : 'সবগুলো সিলেক্ট করুন'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {SUBJECTS.map((sub) => {
                const checked = selectedSubjects.includes(sub.id);
                const count = questions.filter((q) => q.subjectId === sub.id && isMcqQuestion(q)).length;
                return (
                  <label
                    key={sub.id}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 cursor-pointer min-h-[44px] transition-colors ${
                      checked
                        ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 text-slate-900 dark:text-slate-100'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-sm font-medium">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSubject(sub.id)}
                        className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                      />
                      <span>{sub.nameBn}</span>
                    </span>
                    <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                      {toBengaliDigits(count)}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Chapter & Topic narrowing when 1 subject is selected */}
          {singleSubjectId && availableChapters.length > 0 && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-4">
              <div>
                <label htmlFor="mock-chapter" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  অধ্যায় (ঐচ্ছিক)
                </label>
                <select
                  id="mock-chapter"
                  value={effectiveChapter}
                  onChange={(e) => {
                    setSelectedChapter(e.target.value);
                    setSelectedTopic('all');
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 min-h-[42px]"
                >
                  <option value="all">সব অধ্যায়</option>
                  {availableChapters.map((chap) => (
                    <option key={chap} value={chap}>
                      {chap}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="mock-topic" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  টপিক (ঐচ্ছিক)
                </label>
                <select
                  id="mock-topic"
                  value={effectiveTopic}
                  disabled={effectiveChapter === 'all' || availableTopics.length === 0}
                  onChange={(e) => setSelectedTopic(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-50 min-h-[42px]"
                >
                  <option value="all">সব টপিক</option>
                  {availableTopics.map((tp) => (
                    <option key={tp} value={tp}>
                      {tp}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Numeric Parameters & Toggles */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="mock-count" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                প্রশ্নের সংখ্যা
              </label>
              <select
                id="mock-count"
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 min-h-[44px]"
              >
                <option value={10}>১০টি প্রশ্ন (দ্রুত)</option>
                <option value={20}>২০টি প্রশ্ন (স্ট্যান্ডার্ড)</option>
                <option value={40}>৪০টি প্রশ্ন (সেট)</option>
                <option value={80}>৮০টি প্রশ্ন (পূর্ণাঙ্গ)</option>
                <option value={100}>১০০টি প্রশ্ন (মডেল)</option>
              </select>
            </div>

            <div>
              <label htmlFor="mock-duration" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                পরীক্ষার সময়
              </label>
              <select
                id="mock-duration"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 min-h-[44px]"
              >
                <option value={10}>১০ মিনিট</option>
                <option value={20}>২০ মিনিট</option>
                <option value={40}>৪০ মিনিট</option>
                <option value={60}>৬০ মিনিট</option>
                <option value={0}>সময়সীমা ছাড়া</option>
              </select>
            </div>

            <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 cursor-pointer min-h-[44px] self-end">
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  নেগেটিভ মার্কিং (-০.২৫)
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  ভুল উত্তরে ০.২৫ কাটা যাবে
                </p>
              </div>
              <input
                type="checkbox"
                checked={negativeMarking}
                onChange={(e) => setNegativeMarking(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 cursor-pointer min-h-[44px] self-end">
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  তাৎক্ষণিক ব্যাখ্যা মোড
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  উত্তর দিলেই ব্যাখ্যা দেখাবে
                </p>
              </div>
              <input
                type="checkbox"
                checked={instantFeedback}
                onChange={(e) => setInstantFeedback(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
            </label>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              নির্বাচিত অংশে মোট {toBengaliDigits(eligiblePoolCount)}টি MCQ প্রশ্ন উপলব্ধ রয়েছে।
            </p>
            <button
              type="button"
              onClick={launchCustomMock}
              disabled={selectedSubjects.length === 0 || eligiblePoolCount === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 min-h-[44px] whitespace-nowrap"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>মক টেস্ট শুরু করুন</span>
            </button>
          </div>
        </section>

        {/* Full Previous Papers */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                বিগত সালের প্রশ্নপত্র সেট অনুযায়ী মক টেস্ট ({toBengaliDigits(EXAM_SETS.length)}টি সেট)
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                মূল পিডিএফ প্রশ্ন ব্যাংকের ১৭৭ পৃষ্ঠার সকল প্রশ্নপত্রের সেট অনুসারে পূর্ণাঙ্গ পরীক্ষা দিন
              </p>
            </div>
            <div className="w-full sm:w-64">
              <label htmlFor="mock-set-search" className="sr-only">
                প্রশ্নপত্র সেট খুঁজুন
              </label>
              <input
                id="mock-set-search"
                type="search"
                value={setSearchQuery}
                onChange={(e) => setSetSearchQuery(e.target.value)}
                placeholder="সেটের নাম বা সাল খুঁজুন..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 min-h-[40px]"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredExamSets.map((setTitle) => {
              const allInSet = questions.filter((q) => q.examSet === setTitle);
              const mcqCount = allInSet.filter(isMcqQuestion).length;
              const writtenCount = allInSet.length - mcqCount;
              const date = allInSet[0]?.examDate || '';
              return (
                <div
                  key={setTitle}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {setTitle}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      তারিখ: {date} · {toBengaliDigits(mcqCount)}টি MCQ
                      {writtenCount > 0 ? ` (+${toBengaliDigits(writtenCount)}টি লিখিত)` : ''} · নেগেটিভ -০.২৫
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={mcqCount === 0}
                    onClick={() => launchExamSet(setTitle)}
                    className="rounded-lg bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-700 disabled:opacity-50 whitespace-nowrap shrink-0 min-h-[40px]"
                  >
                    শুরু করুন
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // 2. Result & Explanation Review Screen
  if (resultSummary) {
    const { attempt, subjectBreakdown, wrongQuestionIds } = resultSummary;
    const filteredReviewQuestions = examQuestions.filter((q) => {
      const sel = attempt.answers[q.id];
      if (reviewFilter === 'wrong') return sel !== undefined && sel !== q.correctIndex;
      if (reviewFilter === 'correct') return sel === q.correctIndex;
      if (reviewFilter === 'skipped') return sel === undefined;
      return true;
    });

    return (
      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                পরীক্ষা সম্পন্ন হয়েছে
              </p>
              <h1 className="mt-1 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                {attempt.title} — ফলাফল ও ব্যাখ্যা পর্যালোচনা
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {wrongQuestionIds.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onStartExam({
                      id: `retry-${Date.now()}`,
                      title: 'ভুল প্রশ্নের রিট্রাই টেস্ট',
                      mode: 'mistake_retry',
                      questionIds: wrongQuestionIds,
                      durationSeconds: wrongQuestionIds.length * 60,
                      negativeMarkingPerWrong: 0,
                      instantFeedback: true,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-rose-700 min-h-[42px] whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>ভুলগুলো আবার পরীক্ষা দিন ({toBengaliDigits(wrongQuestionIds.length)})</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExitExam}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px] whitespace-nowrap"
              >
                নতুন মক টেস্ট
              </button>
            </div>
          </div>

          {/* Score Metrics */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">নেট নম্বর</p>
              <p className="mt-1 text-2xl font-bold font-mono-num text-emerald-700 dark:text-emerald-400">
                {toBengaliDigits(attempt.netScore)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">সঠিক উত্তর</p>
              <p className="mt-1 text-2xl font-bold font-mono-num text-emerald-700 dark:text-emerald-400">
                {toBengaliDigits(attempt.correctCount)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">ভুল উত্তর</p>
              <p className="mt-1 text-2xl font-bold font-mono-num text-rose-700 dark:text-rose-400">
                {toBengaliDigits(attempt.wrongCount)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">বাদ দেওয়া</p>
              <p className="mt-1 text-2xl font-bold font-mono-num text-slate-700 dark:text-slate-300">
                {toBengaliDigits(attempt.skippedCount)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">নেগেটিভ কাটা</p>
              <p className="mt-1 text-2xl font-bold font-mono-num text-amber-700 dark:text-amber-400">
                -{toBengaliDigits(attempt.negativeDeduction)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">ব্যয়িত সময়</p>
              <p className="mt-1 text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
                {formatTimerClock(attempt.durationUsedSeconds)}
              </p>
            </div>
          </div>

          {/* Subject-wise Breakdown Table */}
          {subjectBreakdown.length > 1 && (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-4 font-semibold">বিষয়</th>
                    <th className="py-2 px-3 font-semibold text-right">মোট</th>
                    <th className="py-2 px-3 font-semibold text-right">সঠিক</th>
                    <th className="py-2 px-3 font-semibold text-right">ভুল</th>
                    <th className="py-2 pl-3 font-semibold text-right">নির্ভুলতা</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {subjectBreakdown.map((sub) => (
                    <tr key={sub.subjectId}>
                      <td className="py-2.5 pr-4 font-medium text-slate-800 dark:text-slate-200">
                        {SUBJECT_BY_ID[sub.subjectId]?.nameBn}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num">{toBengaliDigits(sub.total)}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-emerald-700 dark:text-emerald-400">
                        {toBengaliDigits(sub.correct)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-rose-700 dark:text-rose-400">
                        {toBengaliDigits(sub.wrong)}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono-num font-semibold">
                        {toBengaliDigits(sub.accuracyPercent)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Filter Tabs for Detailed Explanations */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `সব প্রশ্ন (${toBengaliDigits(attempt.totalQuestions)})` },
              { id: 'wrong', label: `ভুল উত্তর (${toBengaliDigits(attempt.wrongCount)})` },
              { id: 'correct', label: `সঠিক উত্তর (${toBengaliDigits(attempt.correctCount)})` },
              { id: 'skipped', label: `বাদ দেওয়া (${toBengaliDigits(attempt.skippedCount)})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setReviewFilter(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors min-h-[40px] whitespace-nowrap ${
                reviewFilter === tab.id
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Review Question Cards with Full Explanations */}
        <div className="space-y-4">
          {filteredReviewQuestions.map((q) => {
            const origIndex = examQuestions.findIndex((item) => item.id === q.id);
            return (
              <QuestionCard
                key={q.id}
                question={q}
                indexNumber={origIndex + 1}
                isBookmarked={bookmarkSet.has(q.id)}
                onToggleBookmark={onToggleBookmark}
                hideAnswer={false}
                selectedOption={attempt.answers[q.id] ?? null}
                showExplanation={true}
              />
            );
          })}
        </div>
      </div>
    );
  }

  // 3. Active Exam Taking Screen
  const answeredCount = Object.keys(answers).length;
  const currentQuestion = examQuestions[activeIndex];

  const handleSelectOption = (question: QuestionItem, optIdx: number) => {
    if (activeConfig.instantFeedback && answers[question.id] !== undefined) {
      return; // Already locked in instant feedback mode
    }
    setAnswers((prev) => ({ ...prev, [question.id]: optIdx }));
    onRecordSingleAnswer(question.id, optIdx, optIdx === question.correctIndex);
  };

  return (
    <div className="space-y-5">
      {/* Exam Header Strip */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {activeConfig.title}
            {activeConfig.negativeMarkingPerWrong > 0
              ? ` · নেগেটিভ -${toBengaliDigits(activeConfig.negativeMarkingPerWrong)}`
              : ''}
          </p>
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5 font-mono-num">
            উত্তর দিয়েছেন: {toBengaliDigits(answeredCount)} / {toBengaliDigits(examQuestions.length)}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {activeConfig.durationSeconds > 0 && (
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-mono-num font-semibold ${
                secondsLeft <= 60
                  ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
              }`}
            >
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>{formatTimerClock(secondsLeft)}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleFinishExam}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 min-h-[42px] whitespace-nowrap"
          >
            পরীক্ষা জমা দিন
          </button>

          <button
            type="button"
            onClick={onExitExam}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px] whitespace-nowrap"
          >
            বাতিল
          </button>
        </div>
      </div>

      {/* Main Split: Active Question + Navigator Palette */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-4">
          {currentQuestion && (
            <QuestionCard
              question={currentQuestion}
              indexNumber={activeIndex + 1}
              isBookmarked={bookmarkSet.has(currentQuestion.id)}
              onToggleBookmark={onToggleBookmark}
              hideAnswer={true}
              selectedOption={answers[currentQuestion.id] ?? null}
              onSelectOption={(optIdx) => handleSelectOption(currentQuestion, optIdx)}
              showExplanation={activeConfig.instantFeedback}
            />
          )}

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 min-h-[44px]"
            >
              পূর্ববর্তী প্রশ্ন
            </button>

            {activeIndex < examQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() => setActiveIndex((i) => Math.min(examQuestions.length - 1, i + 1))}
                className="rounded-lg bg-slate-900 dark:bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-700 min-h-[44px]"
              >
                পরবর্তী প্রশ্ন
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinishExam}
                className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 min-h-[44px]"
              >
                পরীক্ষা শেষ করুন
              </button>
            )}
          </div>
        </div>

        {/* Question Palette */}
        <aside className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            প্রশ্ন নেভিগেটর
          </h2>
          <div className="mt-3 grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-2">
            {examQuestions.map((q, idx) => {
              const sel = answers[q.id];
              const isCurrent = idx === activeIndex;
              let btnCls =
                'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300';

              if (sel !== undefined) {
                if (activeConfig.instantFeedback) {
                  btnCls =
                    sel === q.correctIndex
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                      : 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200';
                } else {
                  btnCls =
                    'border-slate-900 bg-slate-900 text-white dark:border-emerald-500 dark:bg-emerald-600';
                }
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`প্রশ্ন ${idx + 1}`}
                  className={`h-10 rounded-lg border text-xs font-mono-num font-semibold transition-colors ${btnCls} ${
                    isCurrent ? 'ring-2 ring-slate-900 dark:ring-slate-100 ring-offset-1 dark:ring-offset-slate-900' : ''
                  }`}
                >
                  {toBengaliDigits(idx + 1)}
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              সঠিক
            </span>
            <span className="inline-flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
              ভুল
            </span>
            <span>বাকি: {toBengaliDigits(examQuestions.length - answeredCount)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
};
