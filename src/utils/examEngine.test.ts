import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BENGALI_OPTION_LABELS,
  buildChapterSummaries,
  buildTopicSummaries,
  calculateExamResult,
  filterQuestions,
  formatTimerClock,
  selectMockQuestions,
  toBengaliDigits,
} from './examEngine';
import { CANONICAL_TAXONOMY, EXAM_SETS, INITIAL_NSI_QUESTIONS } from '../data/nsiQuestionBank';
import { mergeSeedQuestions, validateImportedQuestions } from '../db/questionBankDb';
import { ExamConfig, QuestionItem, UserStudyDatabase } from '../types/questionBank';

const SAMPLE_QUESTIONS: QuestionItem[] = [
  {
    id: 'q1',
    subjectId: 'bangla',
    chapter: 'সন্ধি, সমাস ও প্রকৃতি-প্রত্যয়',
    topic: 'স্বরসন্ধি ও ব্যঞ্জনসন্ধি',
    examSet: 'ফিল্ড অফিসার ২০২১',
    examDate: '০৮.১০.২০২১',
    questionFormat: 'mcq',
    question: "'বারীশ' শব্দের সন্ধি-বিচ্ছেদ কোনটি?",
    options: ['বারী + ঈশ', 'বারি + ঈশ', 'বারী + ইশ', 'বারি + ইশ'],
    correctIndex: 1,
    explanation: 'স্বরসন্ধির নিয়মানুসারে ই + ঈ = ঈ হয়। তাই বারি + ঈশ = বারীশ।',
  },
  {
    id: 'q2',
    subjectId: 'english',
    chapter: 'Preposition & Articles',
    topic: 'Appropriate Preposition',
    examSet: 'ফিল্ড অফিসার ২০২১',
    examDate: '০৮.১০.২০২১',
    questionFormat: 'mcq',
    question: 'Fill in the blank: The poet had acquaintance ...... the renowned writers.',
    options: ['to', 'from', 'by', 'with'],
    correctIndex: 3,
    explanation: 'Acquaintance with someone অর্থ কারও সাথে পরিচিতি।',
  },
  {
    id: 'q3',
    subjectId: 'math',
    chapter: 'শতকরা, সুদকষা ও লাভ-ক্ষতি',
    topic: 'লাভ ও ক্ষতি',
    examSet: 'ফিল্ড অফিসার ২০২১',
    examDate: '০৮.১০.২০২১',
    questionFormat: 'mcq',
    question: 'ক্রয়মূল্য : বিক্রয়মূল্য = ৫ : ৬ হলে, লাভ কত?',
    options: ['৩০%', '২৫%', '২০%', '১৫%', '১০%'],
    correctIndex: 2,
    explanation: 'ক্রয়মূল্য ৫ টাকা ও বিক্রয়মূল্য ৬ টাকা হলে লাভ ১ টাকা। শতকরা লাভ = (১/৫)×১০০ = ২০%।',
  },
  {
    id: 'q4',
    subjectId: 'bangla',
    chapter: 'পদ, কারক, বিভক্তি ও বাক্য',
    topic: 'কারক ও বিভক্তি',
    examSet: 'জুনিয়র ফিল্ড অফিসার ২০২১',
    examDate: '২৪.০৯.২০২১',
    questionFormat: 'mcq',
    question: '“সারা রাত বৃষ্টি হয়েছে”- বাক্যটির কারক চিহ্নিত কর।',
    options: ['অপাদান কারক', 'অধিকরণ কারক', 'কর্তৃকারক', 'করণকারক'],
    correctIndex: 1,
    explanation: 'সময় বা কাল বোঝালে কালাধিকরণ কারক হয়।',
  },
  {
    id: 'q5',
    subjectId: 'bangla',
    chapter: 'সন্ধি, সমাস ও প্রকৃতি-প্রত্যয়',
    topic: 'দ্বন্দ্ব, কর্মধারয় ও তৎপুরুষ সমাস',
    examSet: 'বাংলাদেশ ব্যাংক সহকারী পরিচালক ২০১৮',
    examDate: '০৬.০৭.২০১৮',
    questionFormat: 'written',
    question: 'বঙ্গানুবাদ অনুশীলন লিখিত প্রশ্ন',
    options: [],
    correctIndex: 0,
    modelAnswer: 'মডেল বঙ্গানুবাদ উত্তর।',
    explanation: 'লিখিত প্রশ্নের ব্যাখ্যা।',
  },
];

test('calculateExamResult applies 0.25 negative marking and skips non-MCQ written questions', () => {
  const byId = Object.fromEntries(SAMPLE_QUESTIONS.map((q) => [q.id, q]));
  const config: ExamConfig = {
    id: 'exam-1',
    title: 'Test Mock',
    mode: 'custom_mock',
    questionIds: ['q1', 'q2', 'q3', 'q4', 'q5'],
    durationSeconds: 300,
    negativeMarkingPerWrong: 0.25,
    instantFeedback: true,
  };

  // q1 right (1), q2 wrong (0 instead of 3), q3 right (2), q4 skipped, q5 written (ignored)
  const result = calculateExamResult({
    attemptId: 'att-1',
    config,
    questionsById: byId,
    answers: { q1: 1, q2: 0, q3: 2 },
    durationUsedSeconds: 120,
    timestamp: 1700000000000,
  });

  assert.equal(result.attempt.totalQuestions, 4);
  assert.equal(result.attempt.correctCount, 2);
  assert.equal(result.attempt.wrongCount, 1);
  assert.equal(result.attempt.skippedCount, 1);
  assert.equal(result.attempt.negativeDeduction, 0.25);
  assert.equal(result.attempt.netScore, 1.75);
  assert.equal(result.attempt.accuracyPercent, 67);
  assert.deepEqual(result.wrongQuestionIds, ['q2']);
  assert.deepEqual(result.correctQuestionIds, ['q1', 'q3']);
  assert.equal(result.subjectBreakdown.length, 3);
});

test('filterQuestions filters by subject, chapter, topic, format, bookmarks, and search query', () => {
  const bookmarks = new Set(['q1']);
  assert.equal(filterQuestions(SAMPLE_QUESTIONS, { subjectId: 'bangla' }).length, 3);

  const chapterOnly = filterQuestions(SAMPLE_QUESTIONS, {
    subjectId: 'bangla',
    chapter: 'সন্ধি, সমাস ও প্রকৃতি-প্রত্যয়',
  });
  assert.equal(chapterOnly.length, 2);

  const topicOnly = filterQuestions(SAMPLE_QUESTIONS, {
    subjectId: 'bangla',
    chapter: 'সন্ধি, সমাস ও প্রকৃতি-প্রত্যয়',
    topic: 'স্বরসন্ধি ও ব্যঞ্জনসন্ধি',
  });
  assert.equal(topicOnly.length, 1);
  assert.equal(topicOnly[0].id, 'q1');

  const writtenOnly = filterQuestions(SAMPLE_QUESTIONS, { questionFormat: 'written' });
  assert.equal(writtenOnly.length, 1);
  assert.equal(writtenOnly[0].id, 'q5');

  const bookmarked = filterQuestions(SAMPLE_QUESTIONS, {
    onlyBookmarked: true,
    bookmarks,
  });
  assert.equal(bookmarked.length, 1);
  assert.equal(bookmarked[0].id, 'q1');

  const searched = filterQuestions(SAMPLE_QUESTIONS, { searchQuery: 'acquaintance' });
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, 'q2');
});

test('buildChapterSummaries and buildTopicSummaries aggregate counts accurately', () => {
  const progress = {
    q1: {
      questionId: 'q1',
      attempts: 1,
      correctAttempts: 1,
      lastSelectedIndex: 1,
      lastAnsweredAt: 100,
      isMastered: true,
      inMistakeBank: false,
    },
    q4: {
      questionId: 'q4',
      attempts: 1,
      correctAttempts: 0,
      lastSelectedIndex: 0,
      lastAnsweredAt: 200,
      isMastered: false,
      inMistakeBank: true,
    },
  };

  const chapters = buildChapterSummaries(SAMPLE_QUESTIONS, 'bangla', new Set(['q1']), progress);
  assert.equal(chapters.length, 2);
  assert.equal(chapters[0].totalQuestions, 2);
  assert.equal(chapters[0].readCount, 1);
  assert.equal(chapters[0].masteredCount, 1);
  assert.equal(chapters[1].mistakeCount, 1);

  const topics = buildTopicSummaries(
    SAMPLE_QUESTIONS,
    'bangla',
    'সন্ধি, সমাস ও প্রকৃতি-প্রত্যয়',
    new Set(['q1', 'q5']),
    progress
  );
  assert.equal(topics.length, 2);
  assert.equal(topics[0].topic, 'স্বরসন্ধি ও ব্যঞ্জনসন্ধি');
  assert.equal(topics[0].readCount, 1);
});

test('selectMockQuestions filters by chapter/topic and excludes written items', () => {
  const picked = selectMockQuestions({
    allQuestions: SAMPLE_QUESTIONS,
    subjectIds: ['bangla'],
    chapters: ['সন্ধি, সমাস ও প্রকৃতি-প্রত্যয়'],
    count: 5,
    shuffleSeed: 42,
  });
  // q5 is written so only q1 should be eligible
  assert.deepEqual(picked, ['q1']);
});

test('mergeSeedQuestions refreshes seed structure while keeping user progress and custom items', () => {
  const staleSeed: QuestionItem = {
    ...INITIAL_NSI_QUESTIONS[0],
    chapter: 'পুরোনো অধ্যায়',
    topic: 'পুরোনো টপিক',
  };
  const customItem: QuestionItem = {
    id: 'custom-999',
    subjectId: 'bangla',
    chapter: 'বাংলা সাহিত্য',
    topic: 'রবীন্দ্রনাথ ও নজরুল',
    examSet: 'ব্যক্তিগত প্রশ্ন সংযোজন',
    examDate: '০১.০১.২০২৬',
    questionFormat: 'mcq',
    question: 'নিজস্ব প্রশ্ন',
    options: ['ক', 'খ', 'গ', 'ঘ'],
    correctIndex: 0,
    explanation: 'ব্যাখ্যা',
    isCustom: true,
  };
  const stored: UserStudyDatabase = {
    questions: [staleSeed, customItem],
    bookmarks: [INITIAL_NSI_QUESTIONS[0].id],
    readQuestionIds: [INITIAL_NSI_QUESTIONS[0].id],
    progressById: {},
    attempts: [],
    researchNotes: [],
  };

  const merged = mergeSeedQuestions(stored);
  assert.equal(merged.questions.length, INITIAL_NSI_QUESTIONS.length + 1);
  assert.equal(merged.questions[0].topic, INITIAL_NSI_QUESTIONS[0].topic);
  assert.ok(merged.questions.some((q) => q.id === 'custom-999'));
  assert.deepEqual(merged.bookmarks, [INITIAL_NSI_QUESTIONS[0].id]);
});

test('validateImportedQuestions accepts 5-option MCQs and written model answers', () => {
  const imported = validateImportedQuestions([
    {
      subjectId: 'math',
      chapter: 'সংখ্যা, ল.সা.গু–গ.সা.গু ও বিভাজ্যতা',
      topic: 'ল.সা.গু ও গ.সা.গু',
      question: 'Sample 5-option?',
      options: ['A', 'B', 'C', 'D', 'E'],
      correctIndex: 4,
    },
    {
      subjectId: 'english',
      chapter: 'Vocabulary, Idioms & Translation',
      topic: 'Proverbs & Translation',
      questionFormat: 'written',
      question: 'Translate paragraph',
      modelAnswer: 'Sample translation',
    },
  ]);

  assert.equal(imported.length, 2);
  assert.equal(imported[0].options.length, 5);
  assert.equal(imported[0].correctIndex, 4);
  assert.equal(imported[1].questionFormat, 'written');
  assert.equal(imported[1].modelAnswer, 'Sample translation');
});

test('INITIAL_NSI_QUESTIONS covers all 177 PDF pages, 28 sets, and canonical Subject->Chapter->Topic taxonomy', () => {
  assert.equal(EXAM_SETS.length, 28);
  assert.equal(INITIAL_NSI_QUESTIONS.length, 2454);
  assert.equal(BENGALI_OPTION_LABELS.length, 5);

  const ids = new Set<string>();
  const pages = new Set<number>();

  for (const q of INITIAL_NSI_QUESTIONS) {
    assert.ok(!ids.has(q.id), `Duplicate ID found: ${q.id}`);
    ids.add(q.id);

    if (typeof q.pdfPage === 'number') {
      pages.add(q.pdfPage);
    }

    const validTopics = CANONICAL_TAXONOMY[q.subjectId]?.[q.chapter];
    assert.ok(validTopics, `Invalid chapter '${q.chapter}' for subject '${q.subjectId}' on ${q.id}`);
    assert.ok(
      validTopics.includes(q.topic),
      `Invalid topic '${q.topic}' under chapter '${q.chapter}' on ${q.id}`
    );

    if (q.questionFormat === 'written') {
      assert.ok(q.modelAnswer && q.modelAnswer.trim().length > 0, `Missing modelAnswer on ${q.id}`);
    } else {
      assert.ok(
        q.options.length >= 4 && q.options.length <= 5,
        `Invalid option count (${q.options.length}) on ${q.id}`
      );
      assert.ok(
        q.correctIndex >= 0 && q.correctIndex < q.options.length,
        `Out of range correctIndex on ${q.id}`
      );
    }
  }

  for (let p = 1; p <= 177; p++) {
    assert.ok(pages.has(p), `Missing PDF page ${p}`);
  }
});

test('formatTimerClock and toBengaliDigits format properly', () => {
  assert.equal(formatTimerClock(65), '01:05');
  assert.equal(formatTimerClock(0), '00:00');
  assert.equal(toBengaliDigits('12.50'), '১২.৫০');
});
