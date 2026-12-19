import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { EXAM_SETS, SUBJECT_BY_ID, SUBJECTS } from '../data/nsiQuestionBank';
import { ExamAttemptRecord, QuestionItem, QuestionProgress, SubjectId } from '../types/questionBank';
import { isMcqQuestion, toBengaliDigits } from '../utils/examEngine';
import { PWAInstallButton } from './PWAInstallButton';

interface DashboardViewProps {
  questions: QuestionItem[];
  readSet: Set<string>;
  mistakeCount: number;
  bookmarkCount: number;
  attempts: ExamAttemptRecord[];
  progressById: Record<string, QuestionProgress>;
  isDark: boolean;
  onToggleTheme: () => void;
  onStartStudySubject: (subjectId: SubjectId) => void;
  onStartExamSetMock: (examSet: string) => void;
  onOpenMockBuilder: () => void;
  onOpenMistakes: () => void;
  onOpenResearch: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  questions,
  readSet,
  mistakeCount,
  bookmarkCount,
  attempts,
  progressById,
  isDark,
  onToggleTheme,
  onStartStudySubject,
  onStartExamSetMock,
  onOpenMockBuilder,
  onOpenMistakes,
  onOpenResearch,
}) => {
  const [showAllSets, setShowAllSets] = useState(false);

  const masteredCount = Object.values(progressById).filter((p) => p.isMastered).length;
  const avgAccuracy =
    attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.accuracyPercent, 0) / attempts.length)
      : 0;

  const visibleExamSets = showAllSets ? EXAM_SETS : EXAM_SETS.slice(0, 7);

  return (
    <div className="space-y-8">
      {/* Hero Workspace Banner */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              এনএসআই (NSI) ও সরকারি চাকরি প্রস্তুতি · ১৭৭ পৃষ্ঠার সম্পূর্ণ অফলাইন প্রশ্ন ব্যাংক
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
              অধ্যায় ও টপিকভিত্তিক রিডিং মোড, ব্যাখ্যাসহ মক টেস্ট ও ভুল সংশোধন এক জায়গায়
            </h1>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
              মূল পিডিএফ-এর সকল ১৭৭ পৃষ্ঠা থেকে সংকলিত {toBengaliDigits(EXAM_SETS.length)}টি প্রশ্নপত্র সেটের {toBengaliDigits(questions.length)}টি প্রশ্ন (MCQ ও লিখিত সমাধানসহ) অধ্যায় ও টপিক অনুযায়ী সাজানো হয়েছে। প্রতিটি প্রশ্নের সাথে রয়েছে বিস্তারিত বাংলা ব্যাখ্যা ও নেগেটিভ মার্কিংসহ (-০.২৫) বাস্তব মক টেস্ট।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenMockBuilder}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 min-h-[44px] whitespace-nowrap"
            >
              <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
              <span>মক টেস্ট শুরু করুন</span>
            </button>
            <button
              type="button"
              onClick={() => onStartStudySubject('bangla')}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-200 transition-colors hover:bg-slate-50 dark:hover:bg-slate-700 min-h-[44px] whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>বিষয়ভিত্তিক পড়া</span>
            </button>
            <PWAInstallButton variant="full" />
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'লাইট থিম চালু করুন' : 'ডার্ক থিম চালু করুন'}
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 min-h-[44px] min-w-[44px]"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section aria-label="প্রস্তুতি পরিসংখ্যান" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">মোট প্রশ্ন ব্যাংক</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
            {toBengaliDigits(questions.length)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            পঠিত: {toBengaliDigits(readSet.size)}টি · আয়ত্ত: {toBengaliDigits(masteredCount)}টি
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">সম্পন্ন মক পরীক্ষা</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
            {toBengaliDigits(attempts.length)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            গড় নির্ভুলতা: {toBengaliDigits(avgAccuracy)}%
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenMistakes}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 text-left transition-colors hover:border-slate-300 dark:hover:border-slate-700"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">ভুল উত্তর ব্যাংক</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono-num text-rose-700 dark:text-rose-400">
            {toBengaliDigits(mistakeCount)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            ট্যাপ করে পুনরায় অনুশীলন করুন
          </p>
        </button>

        <button
          type="button"
          onClick={onOpenMistakes}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 text-left transition-colors hover:border-slate-300 dark:hover:border-slate-700"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">বুকমার্ক করা প্রশ্ন</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono-num text-amber-700 dark:text-amber-400">
            {toBengaliDigits(bookmarkCount)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            গুরুত্বপূর্ণ ও কঠিন প্রশ্নসমূহ
          </p>
        </button>
      </section>

      {/* Subject-wise Study Launchpad */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              বিষয়ভিত্তিক অধ্যয়ন, অধ্যায় ও টপিক নির্বাচন
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              বিষয় সিলেক্ট করে অধ্যায় ও টপিক অনুযায়ী রিডিং মোডে পড়ুন অথবা পরীক্ষা দিন
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SUBJECTS.map((subject) => {
            const subQuestions = questions.filter((q) => q.subjectId === subject.id);
            const subRead = subQuestions.filter((q) => readSet.has(q.id)).length;
            const chapters = new Set(subQuestions.map((q) => q.chapter)).size;
            const topics = new Set(subQuestions.map((q) => q.topic || q.chapter)).size;
            const pct = subQuestions.length > 0 ? Math.round((subRead / subQuestions.length) * 100) : 0;

            return (
              <button
                key={subject.id}
                type="button"
                onClick={() => onStartStudySubject(subject.id)}
                className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-left transition-colors hover:border-emerald-500 dark:hover:border-emerald-500"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {toBengaliDigits(chapters)} অধ্যায় · {toBengaliDigits(topics)} টপিক · {toBengaliDigits(subQuestions.length)}টি প্রশ্ন
                    </p>
                    <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                      {subject.nameBn}
                    </h3>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 transition-colors shrink-0 mt-1" aria-hidden="true" />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {subject.shortDesc}
                </p>
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                    <span>পঠিত অগ্রগতি</span>
                    <span className="font-mono-num">{toBengaliDigits(pct)}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Previous Exam Sets + Recent Attempts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                বিগত প্রশ্নপত্রের সেটসমূহ ({toBengaliDigits(EXAM_SETS.length)}টি)
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                মূল পিডিএফ থেকে নেওয়া প্রকৃত পরীক্ষার সেটগুলোর উপর সরাসরি মক টেস্ট দিন
              </p>
            </div>
            {EXAM_SETS.length > 7 && (
              <button
                type="button"
                onClick={() => setShowAllSets((v) => !v)}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
              >
                {showAllSets ? 'সংক্ষিপ্ত দেখুন' : `সব ${toBengaliDigits(EXAM_SETS.length)}টি দেখুন`}
              </button>
            )}
          </div>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {visibleExamSets.map((setTitle) => {
              const allInSet = questions.filter((q) => q.examSet === setTitle);
              const mcqCount = allInSet.filter(isMcqQuestion).length;
              const sampleDate = allInSet[0]?.examDate || '';
              return (
                <div key={setTitle} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {setTitle}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      তারিখ: {sampleDate} · {toBengaliDigits(allInSet.length)}টি প্রশ্ন
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={mcqCount === 0}
                    onClick={() => onStartExamSetMock(setTitle)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 min-h-[40px]"
                  >
                    পরীক্ষা দিন
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              সাম্প্রতিক পরীক্ষার ফলাফল ও বিশ্লেষণ
            </h2>
            {attempts.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  আপনি এখনো কোনো মক টেস্ট বা অধ্যায় পরীক্ষা দেননি।
                </p>
                <button
                  type="button"
                  onClick={onOpenMockBuilder}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>প্রথম মক টেস্ট শুরু করুন</span>
                </button>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {attempts.slice(0, 4).map((att) => (
                  <div key={att.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {att.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        সঠিক: {toBengaliDigits(att.correctCount)} · ভুল: {toBengaliDigits(att.wrongCount)} · স্কিপড: {toBengaliDigits(att.skippedCount)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold font-mono-num text-emerald-700 dark:text-emerald-400">
                        {toBengaliDigits(att.netScore)} / {toBengaliDigits(att.totalQuestions)}
                      </p>
                      <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                        নির্ভুলতা {toBengaliDigits(att.accuracyPercent)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {SUBJECT_BY_ID.bangladesh.nameBn} বা সাম্প্রতিক তথ্যের গভীর প্রস্তুতি দরকার?
            </span>
            <button
              type="button"
              onClick={onOpenResearch}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
            >
              ডিপ রিসার্চ খুলুন
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
