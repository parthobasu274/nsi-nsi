import React, { useMemo, useState } from 'react';
import { BookmarkCheck, CheckCircle2, RotateCcw } from 'lucide-react';
import { QuestionItem } from '../types/questionBank';
import { isMcqQuestion, toBengaliDigits } from '../utils/examEngine';
import { QuestionCard } from './QuestionCard';

interface MistakesBookmarksViewProps {
  questions: QuestionItem[];
  bookmarkSet: Set<string>;
  mistakeSet: Set<string>;
  onToggleBookmark: (id: string) => void;
  onResolveMistake: (id: string) => void;
  onStartRetryQuiz: (title: string, questionIds: string[]) => void;
}

export const MistakesBookmarksView: React.FC<MistakesBookmarksViewProps> = ({
  questions,
  bookmarkSet,
  mistakeSet,
  onToggleBookmark,
  onResolveMistake,
  onStartRetryQuiz,
}) => {
  const [subTab, setSubTab] = useState<'mistakes' | 'bookmarks'>('mistakes');

  const mistakeQuestions = useMemo(
    () => questions.filter((q) => mistakeSet.has(q.id)),
    [questions, mistakeSet]
  );

  const bookmarkedQuestions = useMemo(
    () => questions.filter((q) => bookmarkSet.has(q.id)),
    [questions, bookmarkSet]
  );

  const activeList = subTab === 'mistakes' ? mistakeQuestions : bookmarkedQuestions;
  const retryMcqIds = useMemo(
    () => activeList.filter(isMcqQuestion).map((q) => q.id),
    [activeList]
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            ভুল উত্তর ব্যাংক ও বুকমার্ক রিভিশন
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            পরীক্ষায় ভুল করা প্রশ্নগুলো স্বয়ংক্রিয়ভাবে এখানে জমা হয় যাতে দুর্বল অধ্যায়গুলো ঝালিয়ে নিতে পারেন
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('mistakes')}
            className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold min-h-[40px] whitespace-nowrap transition-colors ${
              subTab === 'mistakes'
                ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            ভুল উত্তর ({toBengaliDigits(mistakeQuestions.length)})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('bookmarks')}
            className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold min-h-[40px] whitespace-nowrap transition-colors ${
              subTab === 'bookmarks'
                ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            বুকমার্ক ({toBengaliDigits(bookmarkedQuestions.length)})
          </button>
        </div>
      </section>

      {activeList.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
          <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
            মোট {toBengaliDigits(activeList.length)}টি প্রশ্ন রিভিশনের জন্য প্রস্তুত
          </span>
          {retryMcqIds.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onStartRetryQuiz(
                  subTab === 'mistakes' ? 'ভুল উত্তর রিভিশন টেস্ট' : 'বুকমার্ক রিভিশন টেস্ট',
                  retryMcqIds
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 min-h-[40px] whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>এগুলোর ওপর পরীক্ষা দিন</span>
            </button>
          )}
        </div>
      )}

      {activeList.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center">
          <BookmarkCheck className="w-8 h-8 text-slate-400 mx-auto mb-2" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {subTab === 'mistakes'
              ? 'আপনার ভুল উত্তর ব্যাংকে কোনো প্রশ্ন বাকি নেই।'
              : 'এখনও কোনো প্রশ্ন বুকমার্ক করা হয়নি।'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {subTab === 'mistakes'
              ? 'মক টেস্ট বা অধ্যায় পরীক্ষায় কোনো প্রশ্ন ভুল হলে তা স্বয়ংক্রিয়ভাবে এখানে যোগ হবে।'
              : 'পড়ার সময় গুরুত্বপূর্ণ প্রশ্নগুলোর ডানপাশে বুকমার্ক আইকনে ট্যাপ করে সংরক্ষণ করুন।'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((q, idx) => (
            <div key={q.id} className="space-y-2">
              <QuestionCard
                question={q}
                indexNumber={idx + 1}
                isBookmarked={bookmarkSet.has(q.id)}
                onToggleBookmark={onToggleBookmark}
                hideAnswer={false}
                showExplanation={true}
              />
              {subTab === 'mistakes' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onResolveMistake(q.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 min-h-[36px]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>আয়ত্ত হয়েছে (ভুল ব্যাংক থেকে সরান)</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
