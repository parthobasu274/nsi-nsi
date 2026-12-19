import { INITIAL_NSI_QUESTIONS } from '../data/nsiQuestionBank';
import {
  ExamAttemptRecord,
  QuestionFormat,
  QuestionItem,
  QuestionProgress,
  ResearchHistoryItem,
  UserStudyDatabase,
} from '../types/questionBank';

const DB_NAME = 'nsi_prepdesk_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'primary_v1';
const LS_FALLBACK_KEY = 'nsi_prepdesk_fallback_v1';

export function createInitialDatabase(): UserStudyDatabase {
  return {
    questions: [...INITIAL_NSI_QUESTIONS],
    bookmarks: [],
    readQuestionIds: [],
    progressById: {},
    attempts: [],
    researchNotes: [],
  };
}

export function mergeSeedQuestions(stored: UserStudyDatabase): UserStudyDatabase {
  const seedById = new Map<string, QuestionItem>();
  for (const seed of INITIAL_NSI_QUESTIONS) {
    seedById.set(seed.id, seed);
  }

  // Always refresh non-custom bundled seed records (chapters, topics, pdfPage, options, explanations)
  // while preserving user-added custom questions and all progress/bookmarks/attempts/notes.
  const mergedQuestions: QuestionItem[] = [...INITIAL_NSI_QUESTIONS];
  const seenIds = new Set(seedById.keys());

  for (const q of stored.questions || []) {
    if (!q || !q.id) continue;
    if (seenIds.has(q.id)) continue;
    seenIds.add(q.id);
    if (q.isCustom) {
      mergedQuestions.push({
        ...q,
        topic: q.topic || q.chapter,
        questionFormat: q.questionFormat === 'written' ? 'written' : 'mcq',
        options: Array.isArray(q.options) ? q.options : [],
      });
    }
  }

  return {
    questions: mergedQuestions,
    bookmarks: Array.isArray(stored.bookmarks) ? stored.bookmarks : [],
    readQuestionIds: Array.isArray(stored.readQuestionIds) ? stored.readQuestionIds : [],
    progressById:
      stored.progressById && typeof stored.progressById === 'object' ? stored.progressById : {},
    attempts: Array.isArray(stored.attempts) ? stored.attempts : [],
    researchNotes: Array.isArray(stored.researchNotes) ? stored.researchNotes : [],
  };
}

function openIndexedDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

export async function loadStudyDatabase(): Promise<UserStudyDatabase> {
  try {
    const db = await openIndexedDb();
    const loaded = await new Promise<UserStudyDatabase | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as UserStudyDatabase | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (loaded) {
      const merged = mergeSeedQuestions(loaded);
      if ((loaded.questions?.length ?? 0) !== merged.questions.length) {
        void saveStudyDatabase(merged);
      }
      return merged;
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      return mergeSeedQuestions(JSON.parse(raw) as UserStudyDatabase);
    }
  } catch {
    // Ignore storage parse error
  }

  const fresh = createInitialDatabase();
  await saveStudyDatabase(fresh);
  return fresh;
}

export async function saveStudyDatabase(data: UserStudyDatabase): Promise<void> {
  try {
    const db = await openIndexedDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Fall back to localStorage below if IndexedDB unavailable
  }

  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(data));
  } catch {
    // Ignore localStorage quota exceeded when large bank is stored in IndexedDB
  }
}

export function applyQuestionAnswerToProgress(
  prev: Record<string, QuestionProgress>,
  questionId: string,
  selectedIndex: number,
  isCorrect: boolean,
  now = Date.now()
): Record<string, QuestionProgress> {
  const existing = prev[questionId];
  const attempts = (existing?.attempts ?? 0) + 1;
  const correctAttempts = (existing?.correctAttempts ?? 0) + (isCorrect ? 1 : 0);
  return {
    ...prev,
    [questionId]: {
      questionId,
      attempts,
      correctAttempts,
      lastSelectedIndex: selectedIndex,
      lastAnsweredAt: now,
      isMastered: isCorrect,
      inMistakeBank: !isCorrect,
    },
  };
}

export function validateImportedQuestions(input: unknown): QuestionItem[] {
  if (!Array.isArray(input)) {
    throw new Error('JSON ফাইলটি অবশ্যই প্রশ্নের একটি তালিকা (Array) হতে হবে।');
  }
  const validSubjects = new Set([
    'bangla',
    'english',
    'math',
    'bangladesh',
    'international',
    'science_ict',
  ]);
  const parsed: QuestionItem[] = [];
  for (let i = 0; i < input.length; i++) {
    const item = input[i] as Partial<QuestionItem>;
    if (!item || typeof item.question !== 'string' || !item.question.trim()) {
      throw new Error(`প্রশ্ন #${i + 1}-এর প্রশ্ন টেক্সট সঠিক নয়।`);
    }

    const format: QuestionFormat = item.questionFormat === 'written' ? 'written' : 'mcq';

    if (format === 'written') {
      if (typeof item.modelAnswer !== 'string' || !item.modelAnswer.trim()) {
        throw new Error(`লিখিত প্রশ্ন #${i + 1}-এ modelAnswer থাকতে হবে।`);
      }
      const chapter =
        typeof item.chapter === 'string' && item.chapter.trim()
          ? item.chapter.trim()
          : 'সাধারণ অনুশীলন';
      const topic =
        typeof item.topic === 'string' && item.topic.trim() ? item.topic.trim() : chapter;
      parsed.push({
        id: typeof item.id === 'string' && item.id ? item.id : `custom-${Date.now()}-${i}`,
        subjectId: validSubjects.has(item.subjectId as string)
          ? (item.subjectId as QuestionItem['subjectId'])
          : 'bangladesh',
        chapter,
        topic,
        examSet:
          typeof item.examSet === 'string' && item.examSet ? item.examSet : 'কাস্টম প্রশ্ন ব্যাংক',
        examDate: typeof item.examDate === 'string' && item.examDate ? item.examDate : 'সংযোজিত',
        pdfPage: typeof item.pdfPage === 'number' ? item.pdfPage : undefined,
        pdfPageRef: typeof item.pdfPageRef === 'string' ? item.pdfPageRef : undefined,
        questionFormat: 'written',
        question: item.question.trim(),
        options: [],
        correctIndex: 0,
        modelAnswer: item.modelAnswer.trim(),
        explanation:
          typeof item.explanation === 'string' && item.explanation
            ? item.explanation
            : item.modelAnswer.trim(),
        isCustom: true,
      });
      continue;
    }

    if (
      !Array.isArray(item.options) ||
      item.options.length < 4 ||
      item.options.length > 5 ||
      typeof item.correctIndex !== 'number' ||
      item.correctIndex < 0 ||
      item.correctIndex >= item.options.length
    ) {
      throw new Error(`প্রশ্ন #${i + 1}-এর অপশন বা সঠিক উত্তরের ফরম্যাট সঠিক নয়।`);
    }

    const chapter =
      typeof item.chapter === 'string' && item.chapter.trim()
        ? item.chapter.trim()
        : 'সাধারণ অনুশীলন';
    const topic =
      typeof item.topic === 'string' && item.topic.trim() ? item.topic.trim() : chapter;

    parsed.push({
      id: typeof item.id === 'string' && item.id ? item.id : `custom-${Date.now()}-${i}`,
      subjectId: validSubjects.has(item.subjectId as string)
        ? (item.subjectId as QuestionItem['subjectId'])
        : 'bangladesh',
      chapter,
      topic,
      examSet:
        typeof item.examSet === 'string' && item.examSet ? item.examSet : 'কাস্টম প্রশ্ন ব্যাংক',
      examDate: typeof item.examDate === 'string' && item.examDate ? item.examDate : 'সংযোজিত',
      pdfPage: typeof item.pdfPage === 'number' ? item.pdfPage : undefined,
      pdfPageRef: typeof item.pdfPageRef === 'string' ? item.pdfPageRef : undefined,
      questionFormat: 'mcq',
      question: item.question.trim(),
      options: item.options.map((opt) => String(opt)),
      correctIndex: item.correctIndex,
      explanation:
        typeof item.explanation === 'string' && item.explanation
          ? item.explanation
          : 'সঠিক উত্তরটি নির্বাচন করা হয়েছে।',
      isCustom: true,
    });
  }
  return parsed;
}

export function buildAttemptSummaryExport(attempts: ExamAttemptRecord[], researchNotes: ResearchHistoryItem[]) {
  return {
    exportedAt: new Date().toISOString(),
    attemptsCount: attempts.length,
    researchNotesCount: researchNotes.length,
  };
}
