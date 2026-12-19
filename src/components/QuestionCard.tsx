import React, { useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  PenLine,
  XCircle,
} from 'lucide-react';
import { SUBJECT_BY_ID } from '../data/nsiQuestionBank';
import { QuestionItem } from '../types/questionBank';
import { BENGALI_OPTION_LABELS, toBengaliDigits } from '../utils/examEngine';

interface QuestionCardProps {
  question: QuestionItem;
  indexNumber: number;
  isBookmarked: boolean;
  isRead?: boolean;
  onToggleBookmark: (id: string) => void;
  onMarkRead?: (id: string) => void;
  hideAnswer?: boolean;
  selectedOption?: number | null;
  onSelectOption?: (optionIdx: number) => void;
  showExplanation?: boolean;
  compactMode?: boolean;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  indexNumber,
  isBookmarked,
  isRead,
  onToggleBookmark,
  onMarkRead,
  hideAnswer = false,
  selectedOption = null,
  onSelectOption,
  showExplanation = true,
}) => {
  const [writtenRevealed, setWrittenRevealed] = useState(false);

  const subjectMeta = SUBJECT_BY_ID[question.subjectId];
  const isWritten = question.questionFormat === 'written';
  const hasSelected = selectedOption !== null && selectedOption !== undefined;
  const isRevealed = isWritten ? !hideAnswer || writtenRevealed : !hideAnswer || hasSelected;
  const isUserCorrect = hasSelected && selectedOption === question.correctIndex;
  const correctLabel = BENGALI_OPTION_LABELS[question.correctIndex] ?? String(question.correctIndex + 1);

  return (
    <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6">
      {/* Unboxed zero-pill metadata line */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {subjectMeta?.nameBn}
          </span>
          <span aria-hidden="true">·</span>
          <span>{question.chapter}</span>
          {question.topic && question.topic !== question.chapter && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                {question.topic}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{question.examSet}</span>
          {isWritten && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-amber-700 dark:text-amber-400">লিখিত</span>
            </>
          )}
          {question.pdfPageRef && (
            <>
              <span aria-hidden="true">·</span>
              <span>{question.pdfPageRef}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onMarkRead && (
            <button
              type="button"
              onClick={() => onMarkRead(question.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors min-h-[36px] whitespace-nowrap ${
                isRead
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {isRead ? (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isRead ? 'পঠিত' : 'পড়া চিহ্নিত করুন'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleBookmark(question.id)}
            aria-label={isBookmarked ? `বুকমার্ক সরান: প্রশ্ন ${indexNumber}` : `বুকমার্ক করুন: প্রশ্ন ${indexNumber}`}
            aria-pressed={isBookmarked}
            className={`inline-flex items-center justify-center rounded-lg p-2 transition-colors min-h-[40px] min-w-[40px] ${
              isBookmarked
                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark
              className="w-4 h-4"
              fill={isBookmarked ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Question text */}
      <h3 className="mt-3 whitespace-pre-line text-base sm:text-lg font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
        <span className="font-mono-num mr-2 text-emerald-700 dark:text-emerald-400">
          {toBengaliDigits(indexNumber)}.
        </span>
        {question.question}
      </h3>

      {/* Written Model Answer OR MCQ Options */}
      {isWritten ? (
        <div className="mt-4">
          {!isRevealed ? (
            <button
              type="button"
              onClick={() => {
                setWrittenRevealed(true);
                onMarkRead?.(question.id);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-xs sm:text-sm font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/70 min-h-[42px]"
            >
              <PenLine className="w-4 h-4" aria-hidden="true" />
              <span>নমুনা উত্তর ও সমাধান দেখুন</span>
            </button>
          ) : (
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/25 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>মডেল উত্তর ও লিখিত সমাধান</span>
                </span>
                {hideAnswer && (
                  <button
                    type="button"
                    onClick={() => setWrittenRevealed(false)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    লুকান
                  </button>
                )}
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {question.modelAnswer || question.explanation}
              </p>
              {question.explanation &&
                question.modelAnswer &&
                question.explanation.trim() !== question.modelAnswer.trim() && (
                  <p className="pt-2 border-t border-emerald-200/70 dark:border-emerald-900/60 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {question.explanation}
                  </p>
                )}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Options (supports 4 or 5 options) */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {question.options.map((opt, idx) => {
              const isCorrect = idx === question.correctIndex;
              const isChosen = hasSelected && selectedOption === idx;
              const optLabel = BENGALI_OPTION_LABELS[idx] ?? String(idx + 1);

              let optionStyle =
                'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700';

              if (isRevealed) {
                if (isCorrect) {
                  optionStyle =
                    'border-emerald-500 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 font-medium';
                } else if (isChosen && !isCorrect) {
                  optionStyle =
                    'border-rose-500 dark:border-rose-600 bg-rose-50 dark:bg-rose-950/50 text-rose-950 dark:text-rose-100';
                }
              }

              const Tag = onSelectOption ? 'button' : 'div';

              return (
                <Tag
                  key={idx}
                  {...(onSelectOption
                    ? {
                        type: 'button' as const,
                        onClick: () => onSelectOption(idx),
                        disabled: hasSelected,
                      }
                    : {})}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm sm:text-[15px] transition-colors min-h-[44px] ${optionStyle} ${
                    onSelectOption && !hasSelected ? 'cursor-pointer' : ''
                  }`}
                >
                  <span className="flex items-start gap-2.5">
                    <span className="font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                      {optLabel}.
                    </span>
                    <span>{opt}</span>
                  </span>

                  {isRevealed && isCorrect && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>সঠিক</span>
                    </span>
                  )}
                  {isRevealed && isChosen && !isCorrect && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-400 shrink-0">
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>ভুল</span>
                    </span>
                  )}
                </Tag>
              );
            })}
          </div>

          {/* Feedback status & Detailed Explanation */}
          {isRevealed && showExplanation && (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                {hasSelected ? (
                  isUserCorrect ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>অভিনন্দন! আপনার উত্তরটি সঠিক হয়েছে।</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>
                        ভুল উত্তর — সঠিক উত্তর: {correctLabel}.{' '}
                        {question.options[question.correctIndex]}
                      </span>
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                    <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>
                      সঠিক উত্তর ({correctLabel}) ও বিস্তারিত ব্যাখ্যা
                    </span>
                  </span>
                )}
              </div>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {question.explanation}
              </p>
            </div>
          )}
        </>
      )}
    </article>
  );
};
