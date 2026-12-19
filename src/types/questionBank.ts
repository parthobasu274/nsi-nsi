export type SubjectId =
  | 'bangla'
  | 'english'
  | 'math'
  | 'bangladesh'
  | 'international'
  | 'science_ict';

export type QuestionFormat = 'mcq' | 'written';

export interface SubjectMeta {
  id: SubjectId;
  nameBn: string;
  nameEn: string;
  shortDesc: string;
  accentColor: string;
}

export interface QuestionItem {
  id: string;
  subjectId: SubjectId;
  chapter: string;
  topic: string;
  examSet: string;
  examDate: string;
  pdfPage?: number;
  pdfPageRef?: string;
  questionFormat?: QuestionFormat;
  question: string;
  options: string[]; // 4 or 5 options for MCQ; [] for written
  correctIndex: number; // 0..4 for MCQ; 0 for written
  explanation: string;
  modelAnswer?: string;
  isCustom?: boolean;
}

export type StudyMode = 'reading' | 'quiz';

export interface ExamConfig {
  id: string;
  title: string;
  mode: 'chapter_quiz' | 'exam_set' | 'custom_mock' | 'mistake_retry';
  questionIds: string[];
  durationSeconds: number;
  negativeMarkingPerWrong: number; // e.g., 0.25 or 0
  instantFeedback: boolean; // Show right/wrong + explanation immediately upon selecting
}

export interface ExamAttemptRecord {
  id: string;
  title: string;
  mode: ExamConfig['mode'];
  timestamp: number;
  durationUsedSeconds: number;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  negativeDeduction: number;
  netScore: number;
  accuracyPercent: number;
  answers: Record<string, number>; // questionId -> selectedOptionIndex
  questionIds: string[];
}

export interface QuestionProgress {
  questionId: string;
  attempts: number;
  correctAttempts: number;
  lastSelectedIndex: number | null;
  lastAnsweredAt: number;
  isMastered: boolean;
  inMistakeBank: boolean;
}

export interface ResearchHistoryItem {
  id: string;
  topic: string;
  reportText: string;
  createdAt: number;
}

export interface UserStudyDatabase {
  questions: QuestionItem[];
  bookmarks: string[];
  readQuestionIds: string[];
  progressById: Record<string, QuestionProgress>;
  attempts: ExamAttemptRecord[];
  researchNotes: ResearchHistoryItem[];
}
