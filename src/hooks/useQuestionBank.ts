import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  applyQuestionAnswerToProgress,
  createInitialDatabase,
  loadStudyDatabase,
  saveStudyDatabase,
} from '../db/questionBankDb';
import {
  ExamAttemptRecord,
  QuestionItem,
  ResearchHistoryItem,
  UserStudyDatabase,
} from '../types/questionBank';

export function useQuestionBank() {
  const [db, setDb] = useState<UserStudyDatabase>(createInitialDatabase);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadStudyDatabase().then((loaded) => {
      if (mounted) {
        setDb(loaded);
        setIsReady(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const updateAndPersist = useCallback(
    (updater: (prev: UserStudyDatabase) => UserStudyDatabase) => {
      setDb((prev) => {
        const next = updater(prev);
        void saveStudyDatabase(next);
        return next;
      });
    },
    []
  );

  const questionsById = useMemo(
    () => Object.fromEntries(db.questions.map((q) => [q.id, q])) as Record<string, QuestionItem>,
    [db.questions]
  );

  const bookmarkSet = useMemo(() => new Set(db.bookmarks), [db.bookmarks]);
  const readSet = useMemo(() => new Set(db.readQuestionIds), [db.readQuestionIds]);
  const mistakeSet = useMemo(() => {
    const ids = new Set<string>();
    for (const [qId, prog] of Object.entries(db.progressById)) {
      if (prog.inMistakeBank) ids.add(qId);
    }
    return ids;
  }, [db.progressById]);

  const toggleBookmark = useCallback(
    (questionId: string) => {
      updateAndPersist((prev) => {
        const exists = prev.bookmarks.includes(questionId);
        return {
          ...prev,
          bookmarks: exists
            ? prev.bookmarks.filter((id) => id !== questionId)
            : [questionId, ...prev.bookmarks],
        };
      });
    },
    [updateAndPersist]
  );

  const markRead = useCallback(
    (questionId: string) => {
      updateAndPersist((prev) => {
        if (prev.readQuestionIds.includes(questionId)) return prev;
        return {
          ...prev,
          readQuestionIds: [...prev.readQuestionIds, questionId],
        };
      });
    },
    [updateAndPersist]
  );

  const markChapterRead = useCallback(
    (questionIds: string[]) => {
      updateAndPersist((prev) => {
        const merged = new Set([...prev.readQuestionIds, ...questionIds]);
        return {
          ...prev,
          readQuestionIds: Array.from(merged),
        };
      });
    },
    [updateAndPersist]
  );

  const recordSingleAnswer = useCallback(
    (questionId: string, selectedIndex: number, isCorrect: boolean) => {
      updateAndPersist((prev) => ({
        ...prev,
        readQuestionIds: prev.readQuestionIds.includes(questionId)
          ? prev.readQuestionIds
          : [...prev.readQuestionIds, questionId],
        progressById: applyQuestionAnswerToProgress(
          prev.progressById,
          questionId,
          selectedIndex,
          isCorrect
        ),
      }));
    },
    [updateAndPersist]
  );

  const recordExamAttempt = useCallback(
    (attempt: ExamAttemptRecord) => {
      updateAndPersist((prev) => {
        let nextProgress = { ...prev.progressById };
        const nextRead = new Set(prev.readQuestionIds);
        for (const qId of attempt.questionIds) {
          nextRead.add(qId);
          const selected = attempt.answers[qId];
          const question = prev.questions.find((q) => q.id === qId);
          if (selected !== undefined && question) {
            nextProgress = applyQuestionAnswerToProgress(
              nextProgress,
              qId,
              selected,
              selected === question.correctIndex,
              attempt.timestamp
            );
          }
        }
        return {
          ...prev,
          readQuestionIds: Array.from(nextRead),
          progressById: nextProgress,
          attempts: [attempt, ...prev.attempts].slice(0, 100),
        };
      });
    },
    [updateAndPersist]
  );

  const resolveMistake = useCallback(
    (questionId: string) => {
      updateAndPersist((prev) => {
        const existing = prev.progressById[questionId];
        if (!existing) return prev;
        return {
          ...prev,
          progressById: {
            ...prev.progressById,
            [questionId]: {
              ...existing,
              inMistakeBank: false,
              isMastered: true,
            },
          },
        };
      });
    },
    [updateAndPersist]
  );

  const addQuestions = useCallback(
    (newQuestions: QuestionItem[]) => {
      updateAndPersist((prev) => {
        const map = new Map(prev.questions.map((q) => [q.id, q]));
        for (const q of newQuestions) {
          map.set(q.id, q);
        }
        return {
          ...prev,
          questions: Array.from(map.values()),
        };
      });
    },
    [updateAndPersist]
  );

  const saveResearchNote = useCallback(
    (note: ResearchHistoryItem) => {
      updateAndPersist((prev) => ({
        ...prev,
        researchNotes: [note, ...prev.researchNotes].slice(0, 30),
      }));
    },
    [updateAndPersist]
  );

  const replaceDatabase = useCallback(
    (nextDb: UserStudyDatabase) => {
      updateAndPersist(() => nextDb);
    },
    [updateAndPersist]
  );

  const resetProgressOnly = useCallback(() => {
    updateAndPersist((prev) => ({
      ...prev,
      bookmarks: [],
      readQuestionIds: [],
      progressById: {},
      attempts: [],
    }));
  }, [updateAndPersist]);

  return {
    db,
    isReady,
    questionsById,
    bookmarkSet,
    readSet,
    mistakeSet,
    toggleBookmark,
    markRead,
    markChapterRead,
    recordSingleAnswer,
    recordExamAttempt,
    resolveMistake,
    addQuestions,
    saveResearchNote,
    replaceDatabase,
    resetProgressOnly,
  };
}
