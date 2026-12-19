import {
  ExamAttemptRecord,
  ExamConfig,
  QuestionFormat,
  QuestionItem,
  QuestionProgress,
  SubjectId,
} from '../types/questionBank';

export const BENGALI_OPTION_LABELS = ['ক', 'খ', 'গ', 'ঘ', 'ঙ'] as const;

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export function toBengaliDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function isMcqQuestion(question: QuestionItem): boolean {
  return (question.questionFormat ?? 'mcq') !== 'written' && question.options.length >= 2;
}

export interface QuestionFilterOptions {
  subjectId?: SubjectId | 'all';
  chapter?: string | 'all';
  topic?: string | 'all';
  examSet?: string | 'all';
  questionFormat?: QuestionFormat | 'all';
  searchQuery?: string;
  onlyBookmarked?: boolean;
  onlyMistakes?: boolean;
  bookmarks?: Set<string>;
  mistakes?: Set<string>;
}

export function filterQuestions(
  questions: QuestionItem[],
  filters: QuestionFilterOptions
): QuestionItem[] {
  const query = (filters.searchQuery || '').trim().toLowerCase();

  return questions.filter((q) => {
    if (filters.subjectId && filters.subjectId !== 'all' && q.subjectId !== filters.subjectId) {
      return false;
    }
    if (filters.chapter && filters.chapter !== 'all' && q.chapter !== filters.chapter) {
      return false;
    }
    if (filters.topic && filters.topic !== 'all' && q.topic !== filters.topic) {
      return false;
    }
    if (filters.examSet && filters.examSet !== 'all' && q.examSet !== filters.examSet) {
      return false;
    }
    if (filters.questionFormat && filters.questionFormat !== 'all') {
      const qFmt: QuestionFormat = q.questionFormat === 'written' ? 'written' : 'mcq';
      if (qFmt !== filters.questionFormat) {
        return false;
      }
    }
    if (filters.onlyBookmarked && filters.bookmarks && !filters.bookmarks.has(q.id)) {
      return false;
    }
    if (filters.onlyMistakes && filters.mistakes && !filters.mistakes.has(q.id)) {
      return false;
    }
    if (query) {
      const haystack = [
        q.question,
        q.chapter,
        q.topic || '',
        q.examSet,
        q.explanation,
        q.modelAnswer || '',
        ...q.options,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export interface ChapterSummary {
  chapter: string;
  subjectId: SubjectId;
  totalQuestions: number;
  readCount: number;
  masteredCount: number;
  mistakeCount: number;
}

export function buildChapterSummaries(
  questions: QuestionItem[],
  subjectId: SubjectId,
  readIds: Set<string>,
  progressById: Record<string, QuestionProgress>
): ChapterSummary[] {
  const map = new Map<string, ChapterSummary>();

  for (const q of questions) {
    if (q.subjectId !== subjectId) continue;
    let entry = map.get(q.chapter);
    if (!entry) {
      entry = {
        chapter: q.chapter,
        subjectId,
        totalQuestions: 0,
        readCount: 0,
        masteredCount: 0,
        mistakeCount: 0,
      };
      map.set(q.chapter, entry);
    }
    entry.totalQuestions += 1;
    if (readIds.has(q.id)) entry.readCount += 1;
    const prog = progressById[q.id];
    if (prog?.isMastered) entry.masteredCount += 1;
    if (prog?.inMistakeBank) entry.mistakeCount += 1;
  }

  return Array.from(map.values());
}

export interface TopicSummary {
  topic: string;
  chapter: string;
  subjectId: SubjectId;
  totalQuestions: number;
  readCount: number;
  masteredCount: number;
  mistakeCount: number;
}

export function buildTopicSummaries(
  questions: QuestionItem[],
  subjectId: SubjectId,
  chapter: string,
  readIds: Set<string>,
  progressById: Record<string, QuestionProgress>
): TopicSummary[] {
  const map = new Map<string, TopicSummary>();

  for (const q of questions) {
    if (q.subjectId !== subjectId) continue;
    if (chapter !== 'all' && q.chapter !== chapter) continue;
    const topicName = q.topic || q.chapter;
    let entry = map.get(topicName);
    if (!entry) {
      entry = {
        topic: topicName,
        chapter: q.chapter,
        subjectId,
        totalQuestions: 0,
        readCount: 0,
        masteredCount: 0,
        mistakeCount: 0,
      };
      map.set(topicName, entry);
    }
    entry.totalQuestions += 1;
    if (readIds.has(q.id)) entry.readCount += 1;
    const prog = progressById[q.id];
    if (prog?.isMastered) entry.masteredCount += 1;
    if (prog?.inMistakeBank) entry.mistakeCount += 1;
  }

  return Array.from(map.values());
}

export interface SubjectBreakdownItem {
  subjectId: SubjectId;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracyPercent: number;
}

export interface CalculatedExamSummary {
  attempt: ExamAttemptRecord;
  subjectBreakdown: SubjectBreakdownItem[];
  wrongQuestionIds: string[];
  correctQuestionIds: string[];
}

export function calculateExamResult(params: {
  attemptId: string;
  config: ExamConfig;
  questionsById: Record<string, QuestionItem>;
  answers: Record<string, number>;
  durationUsedSeconds: number;
  timestamp?: number;
}): CalculatedExamSummary {
  const { config, questionsById, answers, durationUsedSeconds } = params;
  const timestamp = params.timestamp ?? Date.now();

  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;
  const wrongQuestionIds: string[] = [];
  const correctQuestionIds: string[] = [];

  const breakdownMap = new Map<SubjectId, SubjectBreakdownItem>();

  for (const qId of config.questionIds) {
    const question = questionsById[qId];
    if (!question || !isMcqQuestion(question)) continue;

    let sub = breakdownMap.get(question.subjectId);
    if (!sub) {
      sub = {
        subjectId: question.subjectId,
        total: 0,
        correct: 0,
        wrong: 0,
        skipped: 0,
        accuracyPercent: 0,
      };
      breakdownMap.set(question.subjectId, sub);
    }
    sub.total += 1;

    const selected = answers[qId];
    if (selected === undefined || selected === null) {
      skippedCount += 1;
      sub.skipped += 1;
    } else if (selected === question.correctIndex) {
      correctCount += 1;
      sub.correct += 1;
      correctQuestionIds.push(qId);
    } else {
      wrongCount += 1;
      sub.wrong += 1;
      wrongQuestionIds.push(qId);
    }
  }

  const totalQuestions = correctCount + wrongCount + skippedCount;
  const negativeDeduction = Number((wrongCount * config.negativeMarkingPerWrong).toFixed(2));
  const netScore = Number((correctCount - negativeDeduction).toFixed(2));
  const answeredCount = correctCount + wrongCount;
  const accuracyPercent =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  const subjectBreakdown = Array.from(breakdownMap.values()).map((item) => {
    const subAnswered = item.correct + item.wrong;
    return {
      ...item,
      accuracyPercent: subAnswered > 0 ? Math.round((item.correct / subAnswered) * 100) : 0,
    };
  });

  const attempt: ExamAttemptRecord = {
    id: params.attemptId,
    title: config.title,
    mode: config.mode,
    timestamp,
    durationUsedSeconds,
    totalQuestions,
    correctCount,
    wrongCount,
    skippedCount,
    negativeDeduction,
    netScore,
    accuracyPercent,
    answers: { ...answers },
    questionIds: [...config.questionIds],
  };

  return {
    attempt,
    subjectBreakdown,
    wrongQuestionIds,
    correctQuestionIds,
  };
}

export function selectMockQuestions(params: {
  allQuestions: QuestionItem[];
  subjectIds: SubjectId[];
  chapters?: string[];
  topics?: string[];
  count: number;
  shuffleSeed?: number;
}): string[] {
  const allowedSubjects = new Set(params.subjectIds);
  const allowedChapters =
    params.chapters && params.chapters.length > 0 ? new Set(params.chapters) : null;
  const allowedTopics =
    params.topics && params.topics.length > 0 ? new Set(params.topics) : null;

  const pool = params.allQuestions.filter((q) => {
    if (!isMcqQuestion(q)) return false;
    if (!allowedSubjects.has(q.subjectId)) return false;
    if (allowedChapters && !allowedChapters.has(q.chapter)) return false;
    if (allowedTopics && !allowedTopics.has(q.topic || q.chapter)) return false;
    return true;
  });

  // Deterministic Fisher-Yates when shuffleSeed is given, else Math.random
  let seed = params.shuffleSeed;
  const nextRand = () => {
    if (seed === undefined) return Math.random();
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy.slice(0, Math.min(params.count, copy.length)).map((q) => q.id);
}
