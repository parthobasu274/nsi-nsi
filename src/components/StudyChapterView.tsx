import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCheck,
  ClipboardCheck,
  Eye,
  EyeOff,
  Search,
} from 'lucide-react';
import { SUBJECT_BY_ID, SUBJECTS } from '../data/nsiQuestionBank';
import {
  QuestionFormat,
  QuestionItem,
  QuestionProgress,
  SubjectId,
} from '../types/questionBank';
import {
  buildChapterSummaries,
  buildTopicSummaries,
  filterQuestions,
  isMcqQuestion,
  toBengaliDigits,
} from '../utils/examEngine';
import { QuestionCard } from './QuestionCard';

const PAGE_SIZE = 40;

interface StudyChapterViewProps {
  questions: QuestionItem[];
  selectedSubject: SubjectId;
  onSelectSubject: (subjectId: SubjectId) => void;
  readSet: Set<string>;
  bookmarkSet: Set<string>;
  progressById: Record<string, QuestionProgress>;
  onToggleBookmark: (id: string) => void;
  onMarkRead: (id: string) => void;
  onMarkChapterRead: (ids: string[]) => void;
  onStartChapterExam: (title: string, questionIds: string[]) => void;
}

export const StudyChapterView: React.FC<StudyChapterViewProps> = ({
  questions,
  selectedSubject,
  onSelectSubject,
  readSet,
  bookmarkSet,
  progressById,
  onToggleBookmark,
  onMarkRead,
  onMarkChapterRead,
  onStartChapterExam,
}) => {
  const [selectedChapter, setSelectedChapter] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [formatFilter, setFormatFilter] = useState<QuestionFormat | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [practiceHideAnswers, setPracticeHideAnswers] = useState(false);
  const [selfTestAnswers, setSelfTestAnswers] = useState<Record<string, number>>({});
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);

  const chapterSummaries = useMemo(
    () => buildChapterSummaries(questions, selectedSubject, readSet, progressById),
    [questions, selectedSubject, readSet, progressById]
  );

  const effectiveChapter = useMemo(() => {
    if (selectedChapter === 'all') return 'all';
    const exists = chapterSummaries.some((c) => c.chapter === selectedChapter);
    return exists ? selectedChapter : 'all';
  }, [chapterSummaries, selectedChapter]);

  const topicSummaries = useMemo(() => {
    if (effectiveChapter === 'all') return [];
    return buildTopicSummaries(
      questions,
      selectedSubject,
      effectiveChapter,
      readSet,
      progressById
    );
  }, [questions, selectedSubject, effectiveChapter, readSet, progressById]);

  const effectiveTopic = useMemo(() => {
    if (effectiveChapter === 'all' || selectedTopic === 'all') return 'all';
    const exists = topicSummaries.some((t) => t.topic === selectedTopic);
    return exists ? selectedTopic : 'all';
  }, [effectiveChapter, topicSummaries, selectedTopic]);

  const scopeQuestionsWithoutFormat = useMemo(
    () =>
      filterQuestions(questions, {
        subjectId: searchQuery.trim() ? 'all' : selectedSubject,
        chapter: searchQuery.trim() ? 'all' : effectiveChapter,
        topic: searchQuery.trim() ? 'all' : effectiveTopic,
        searchQuery,
      }),
    [questions, selectedSubject, effectiveChapter, effectiveTopic, searchQuery]
  );

  const writtenCountInScope = useMemo(
    () => scopeQuestionsWithoutFormat.filter((q) => q.questionFormat === 'written').length,
    [scopeQuestionsWithoutFormat]
  );

  const effectiveFormat: QuestionFormat | 'all' =
    writtenCountInScope === 0 && formatFilter === 'written' ? 'all' : formatFilter;

  const displayedQuestions = useMemo(
    () =>
      filterQuestions(scopeQuestionsWithoutFormat, {
        questionFormat: effectiveFormat,
      }),
    [scopeQuestionsWithoutFormat, effectiveFormat]
  );

  const mcqQuestionsInView = useMemo(
    () => displayedQuestions.filter(isMcqQuestion),
    [displayedQuestions]
  );

  const visibleQuestions = useMemo(
    () => displayedQuestions.slice(0, visibleLimit),
    [displayedQuestions, visibleLimit]
  );

  const handleSubjectChange = (subId: SubjectId) => {
    onSelectSubject(subId);
    setSelectedChapter('all');
    setSelectedTopic('all');
    setFormatFilter('all');
    setSelfTestAnswers({});
    setVisibleLimit(PAGE_SIZE);
  };

  const handleChapterChange = (chap: string) => {
    setSelectedChapter(chap);
    setSelectedTopic('all');
    setSelfTestAnswers({});
    setVisibleLimit(PAGE_SIZE);
  };

  const handleTopicChange = (topic: string) => {
    setSelectedTopic(topic);
    setSelfTestAnswers({});
    setVisibleLimit(PAGE_SIZE);
  };

  const currentSubjectMeta = SUBJECT_BY_ID[selectedSubject];

  const activeScopeTitle = searchQuery.trim()
    ? `সার্চ ফলাফল: ${toBengaliDigits(displayedQuestions.length)}টি প্রশ্ন`
    : effectiveTopic !== 'all'
    ? `${effectiveChapter} · ${effectiveTopic} (${toBengaliDigits(displayedQuestions.length)}টি প্রশ্ন)`
    : effectiveChapter !== 'all'
    ? `${effectiveChapter} (${toBengaliDigits(displayedQuestions.length)}টি প্রশ্ন)`
    : `${currentSubjectMeta.nameBn} — সব অধ্যায় (${toBengaliDigits(displayedQuestions.length)}টি প্রশ্ন)`;

  const quizTitle =
    effectiveTopic !== 'all'
      ? `${effectiveTopic} — টপিক পরীক্ষা`
      : effectiveChapter !== 'all'
      ? `${effectiveChapter} — অধ্যায় পরীক্ষা`
      : `${currentSubjectMeta.nameBn} অনুশীলন পরীক্ষা`;

  return (
    <div className="space-y-6">
      {/* Subject Selector + Search */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              বিষয়, অধ্যায় ও টপিকভিত্তিক রিডিং মোড
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              বিষয় → অধ্যায় → টপিক বেছে নিয়ে ব্যাখ্যাসহ পড়ুন, অথবা নির্বাচিত অংশের ওপর সরাসরি পরীক্ষা দিন
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <label htmlFor="question-search-input" className="sr-only">
              প্রশ্ন, অধ্যায় বা টপিক খুঁজুন
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="question-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleLimit(PAGE_SIZE);
              }}
              placeholder="প্রশ্ন, শব্দ, অধ্যায় বা টপিক খুঁজুন..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none min-h-[42px]"
            />
          </div>
        </div>

        {/* Subject Tabs */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="বিষয় নির্বাচন">
          {SUBJECTS.map((sub) => {
            const active = sub.id === selectedSubject && !searchQuery.trim();
            return (
              <button
                key={sub.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSearchQuery('');
                  handleSubjectChange(sub.id);
                }}
                className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                  active
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {sub.nameBn}
              </button>
            );
          })}
        </div>

        {/* Chapter Filter Buttons */}
        {!searchQuery.trim() && (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {currentSubjectMeta.nameBn}-এর অধ্যায়সমূহ
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                মোট {toBengaliDigits(chapterSummaries.length)}টি অধ্যায়
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleChapterChange('all')}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                  effectiveChapter === 'all'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                সব অধ্যায় ({toBengaliDigits(questions.filter((q) => q.subjectId === selectedSubject).length)})
              </button>
              {chapterSummaries.map((chap) => {
                const isSelected = effectiveChapter === chap.chapter;
                return (
                  <button
                    key={chap.chapter}
                    type="button"
                    onClick={() => handleChapterChange(chap.chapter)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {chap.chapter} ({toBengaliDigits(chap.readCount)}/{toBengaliDigits(chap.totalQuestions)})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Topic Drill-down Buttons when a chapter is selected */}
        {!searchQuery.trim() && effectiveChapter !== 'all' && topicSummaries.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {effectiveChapter}-এর টপিকসমূহ
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                {toBengaliDigits(topicSummaries.length)}টি টপিক
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleTopicChange('all')}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                  effectiveTopic === 'all'
                    ? 'border-slate-900 dark:border-emerald-500 bg-slate-900 dark:bg-emerald-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                সব টপিক
              </button>
              {topicSummaries.map((topicItem) => {
                const isSelected = effectiveTopic === topicItem.topic;
                return (
                  <button
                    key={topicItem.topic}
                    type="button"
                    onClick={() => handleTopicChange(topicItem.topic)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                      isSelected
                        ? 'border-slate-900 dark:border-emerald-500 bg-slate-900 dark:bg-emerald-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {topicItem.topic} ({toBengaliDigits(topicItem.readCount)}/{toBengaliDigits(topicItem.totalQuestions)})
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Reading Toolbar & Chapter/Topic Exam Trigger */}
      <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3.5">
        <div className="flex flex-wrap items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
          <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{activeScopeTitle}</span>

          {writtenCountInScope > 0 && (
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 ml-1">
              {(
                [
                  { id: 'all', label: 'সব' },
                  { id: 'mcq', label: 'MCQ' },
                  { id: 'written', label: `লিখিত (${toBengaliDigits(writtenCountInScope)})` },
                ] as const
              ).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => {
                    setFormatFilter(fmt.id);
                    setVisibleLimit(PAGE_SIZE);
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    effectiveFormat === fmt.id
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPracticeHideAnswers((v) => !v);
              setSelfTestAnswers({});
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[40px] whitespace-nowrap"
          >
            {practiceHideAnswers ? (
              <>
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>সব উত্তর ও ব্যাখ্যা দেখান</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>উত্তর লুকিয়ে অনুশীলন করুন</span>
              </>
            )}
          </button>

          {displayedQuestions.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => onMarkChapterRead(displayedQuestions.map((q) => q.id))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[40px] whitespace-nowrap"
              >
                <CheckCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>পঠিত চিহ্নিত করুন</span>
              </button>

              {mcqQuestionsInView.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onStartChapterExam(
                      quizTitle,
                      mcqQuestionsInView.map((q) => q.id)
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 min-h-[40px] whitespace-nowrap"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {effectiveTopic !== 'all' ? 'এই টপিকের পরীক্ষা দিন' : 'এই অধ্যায়ের পরীক্ষা দিন'}
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* Questions List */}
      {displayedQuestions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            আপনার অনুসন্ধানের সাথে মিলে এমন কোনো প্রশ্ন পাওয়া যায়নি।
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setFormatFilter('all');
            }}
            className="mt-3 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            সার্চ রিসেট করুন
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleQuestions.map((q, idx) => (
            <QuestionCard
              key={q.id}
              question={q}
              indexNumber={idx + 1}
              isBookmarked={bookmarkSet.has(q.id)}
              isRead={readSet.has(q.id)}
              onToggleBookmark={onToggleBookmark}
              onMarkRead={onMarkRead}
              hideAnswer={practiceHideAnswers}
              selectedOption={practiceHideAnswers ? selfTestAnswers[q.id] ?? null : null}
              onSelectOption={
                practiceHideAnswers
                  ? (optIdx) => {
                      setSelfTestAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                      onMarkRead(q.id);
                    }
                  : undefined
              }
              showExplanation={true}
            />
          ))}

          {visibleQuestions.length < displayedQuestions.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[44px]"
              >
                আরও {toBengaliDigits(Math.min(PAGE_SIZE, displayedQuestions.length - visibleQuestions.length))}টি প্রশ্ন দেখুন (বাকি {toBengaliDigits(displayedQuestions.length - visibleQuestions.length)}টি)
              </button>
            </div>
          )}

          {/* Bottom Chapter/Topic Quiz CTA */}
          {mcqQuestionsInView.length > 0 && (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {effectiveTopic !== 'all' ? 'টপিক পড়া শেষ? নিজেকে যাচাই করুন' : 'অধ্যায় পড়া শেষ? নিজেকে যাচাই করুন'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                  এই {toBengaliDigits(mcqQuestionsInView.length)}টি MCQ প্রশ্নের ওপর তাৎক্ষণিক ব্যাখ্যাসহ পরীক্ষা দিন।
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onStartChapterExam(
                    quizTitle,
                    mcqQuestionsInView.map((q) => q.id)
                  )
                }
                className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 min-h-[44px] whitespace-nowrap shrink-0"
              >
                {effectiveTopic !== 'all' ? 'টপিক পরীক্ষা শুরু করুন' : 'অধ্যায় পরীক্ষা শুরু করুন'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
