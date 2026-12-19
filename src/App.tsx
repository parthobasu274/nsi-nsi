/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { MistakesBookmarksView } from './components/MistakesBookmarksView';
import { MockTestRunner } from './components/MockTestRunner';
import { AppTab, Navbar } from './components/Navbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ResearchAndDatabaseView } from './components/ResearchAndDatabaseView';
import { StudyChapterView } from './components/StudyChapterView';
import { useQuestionBank } from './hooks/useQuestionBank';
import { ExamConfig, SubjectId } from './types/questionBank';
import { isMcqQuestion, selectMockQuestions, toBengaliDigits } from './utils/examEngine';
import { SUBJECTS } from './data/nsiQuestionBank';

export default function App() {
  const {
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
  } = useQuestionBank();

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('bangla');
  const [activeExamConfig, setActiveExamConfig] = useState<ExamConfig | null>(null);
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('nsi_theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('nsi_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('nsi_theme', 'light');
    }
  }, [isDark]);

  // Support ?tab=study / ?autostart=1 for fast navigation
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab') as AppTab | null;
    if (tabParam && ['dashboard', 'study', 'mock', 'mistakes', 'database'].includes(tabParam)) {
      setActiveTab(tabParam);
    } else if (params.get('autostart') === '1') {
      setActiveTab('study');
    }
  }, []);

  const launchExam = (config: ExamConfig) => {
    setActiveExamConfig(config);
    setActiveTab('mock');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickMock = () => {
    const picked = selectMockQuestions({
      allQuestions: db.questions,
      subjectIds: SUBJECTS.map((s) => s.id),
      count: 20,
    });
    launchExam({
      id: `quick-${Date.now()}`,
      title: `তাৎক্ষণিক মক টেস্ট (${toBengaliDigits(picked.length)} প্রশ্ন)`,
      mode: 'custom_mock',
      questionIds: picked,
      durationSeconds: 20 * 60,
      negativeMarkingPerWrong: 0.25,
      instantFeedback: true,
    });
  };

  const handleStartExamSetMock = (examSet: string) => {
    const ids = db.questions
      .filter((q) => q.examSet === examSet && isMcqQuestion(q))
      .map((q) => q.id);
    if (ids.length === 0) return;
    launchExam({
      id: `set-${Date.now()}`,
      title: examSet,
      mode: 'exam_set',
      questionIds: ids,
      durationSeconds: Math.max(15, ids.length) * 60,
      negativeMarkingPerWrong: 0.25,
      instantFeedback: true,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onQuickMock={handleQuickMock}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-20 md:pb-10">
        {!isReady ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
            লোকাল প্রশ্ন ব্যাংক লোড হচ্ছে...
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardView
                questions={db.questions}
                readSet={readSet}
                mistakeCount={mistakeSet.size}
                bookmarkCount={bookmarkSet.size}
                attempts={db.attempts}
                progressById={db.progressById}
                isDark={isDark}
                onToggleTheme={() => setIsDark((d) => !d)}
                onStartStudySubject={(subId) => {
                  setSelectedSubject(subId);
                  setActiveTab('study');
                }}
                onStartExamSetMock={handleStartExamSetMock}
                onOpenMockBuilder={() => {
                  setActiveExamConfig(null);
                  setActiveTab('mock');
                }}
                onOpenMistakes={() => setActiveTab('mistakes')}
                onOpenResearch={() => setActiveTab('database')}
              />
            )}

            {activeTab === 'study' && (
              <StudyChapterView
                questions={db.questions}
                selectedSubject={selectedSubject}
                onSelectSubject={setSelectedSubject}
                readSet={readSet}
                bookmarkSet={bookmarkSet}
                progressById={db.progressById}
                onToggleBookmark={toggleBookmark}
                onMarkRead={markRead}
                onMarkChapterRead={markChapterRead}
                onStartChapterExam={(title, ids) =>
                  launchExam({
                    id: `chap-${Date.now()}`,
                    title,
                    mode: 'chapter_quiz',
                    questionIds: ids,
                    durationSeconds: Math.max(5, ids.length) * 60,
                    negativeMarkingPerWrong: 0.25,
                    instantFeedback: true,
                  })
                }
              />
            )}

            {activeTab === 'mock' && (
              <MockTestRunner
                questions={db.questions}
                questionsById={questionsById}
                activeConfig={activeExamConfig}
                bookmarkSet={bookmarkSet}
                onStartExam={launchExam}
                onExitExam={() => setActiveExamConfig(null)}
                onCompleteExam={recordExamAttempt}
                onRecordSingleAnswer={recordSingleAnswer}
                onToggleBookmark={toggleBookmark}
              />
            )}

            {activeTab === 'mistakes' && (
              <MistakesBookmarksView
                questions={db.questions}
                bookmarkSet={bookmarkSet}
                mistakeSet={mistakeSet}
                onToggleBookmark={toggleBookmark}
                onResolveMistake={resolveMistake}
                onStartRetryQuiz={(title, ids) =>
                  launchExam({
                    id: `retry-${Date.now()}`,
                    title,
                    mode: 'mistake_retry',
                    questionIds: ids,
                    durationSeconds: ids.length * 60,
                    negativeMarkingPerWrong: 0,
                    instantFeedback: true,
                  })
                }
              />
            )}

            {activeTab === 'database' && (
              <ResearchAndDatabaseView
                db={db}
                onAddQuestions={addQuestions}
                onSaveResearchNote={saveResearchNote}
                onReplaceDatabase={replaceDatabase}
                onResetProgress={resetProgressOnly}
              />
            )}
          </>
        )}
      </main>

      <footer className="hidden md:block border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-4 px-6 text-center text-xs text-slate-500 dark:text-slate-400">
        NSI PrepDesk · অফলাইন প্রশ্ন ব্যাংক ও মক টেস্ট · সকল উত্তর ও অগ্রগতি আপনার ডিভাইসে সংরক্ষিত থাকে
      </footer>

      <OfflineIndicator />
    </div>
  );
}
