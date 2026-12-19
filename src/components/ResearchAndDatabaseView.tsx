import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  Search,
  Smartphone,
  Upload,
} from 'lucide-react';
import { CANONICAL_TAXONOMY, SUBJECTS } from '../data/nsiQuestionBank';
import { validateImportedQuestions } from '../db/questionBankDb';
import {
  QuestionItem,
  ResearchHistoryItem,
  SubjectId,
  UserStudyDatabase,
} from '../types/questionBank';
import { toBengaliDigits } from '../utils/examEngine';
import { PWAInstallButton } from './PWAInstallButton';

interface ResearchStepItem {
  index: number;
  type: string;
  label: string;
  detail?: string;
}

interface ResearchAndDatabaseViewProps {
  db: UserStudyDatabase;
  onAddQuestions: (items: QuestionItem[]) => void;
  onSaveResearchNote: (note: ResearchHistoryItem) => void;
  onReplaceDatabase: (nextDb: UserStudyDatabase) => void;
  onResetProgress: () => void;
}

const PRESET_TOPICS = [
  'NSI ফিল্ড অফিসার ও জুনিয়র ফিল্ড অফিসার পরীক্ষার সাম্প্রতিক সিলেবাস ও মানবণ্টন',
  'বাংলাদেশের সাম্প্রতিক অর্থনৈতিক সমীক্ষা, মেগা প্রকল্প ও জাতীয় বাজেট তথ্য',
  'সাম্প্রতিক আন্তর্জাতিক সংস্থা, সম্মেলন ও বাংলাদেশ বিষয়ক গুরুত্বপূর্ণ সাধারণ জ্ঞান',
];

export const ResearchAndDatabaseView: React.FC<ResearchAndDatabaseViewProps> = ({
  db,
  onAddQuestions,
  onSaveResearchNote,
  onReplaceDatabase,
  onResetProgress,
}) => {
  const [subTab, setSubTab] = useState<'research' | 'database'>('database');

  // Deep Research state
  const [researchTopic, setResearchTopic] = useState('');
  const [isResearching, setIsResearching] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);
  const [researchTimeline, setResearchTimeline] = useState<ResearchStepItem[]>([]);
  const [researchReport, setResearchReport] = useState<string>('');
  const [activeInteractionId, setActiveInteractionId] = useState<string | null>(null);
  const pollRef = useRef<number | null>(null);

  // PDF Preview state
  const [showPdfEmbed, setShowPdfEmbed] = useState(false);

  // Add custom question form state
  const defaultChapters = Object.keys(CANONICAL_TAXONOMY.bangla);
  const [newSubject, setNewSubject] = useState<SubjectId>('bangla');
  const [newChapter, setNewChapter] = useState(defaultChapters[0] || '');
  const [newTopic, setNewTopic] = useState(
    CANONICAL_TAXONOMY.bangla[defaultChapters[0]]?.[0] || ''
  );
  const [newQuestionText, setNewQuestionText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [newCorrectIdx, setNewCorrectIdx] = useState<0 | 1 | 2 | 3>(0);
  const [newExplanation, setNewExplanation] = useState('');
  const [formNotice, setFormNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const subjectChapters = Object.keys(CANONICAL_TAXONOMY[newSubject] || {});
  const chapterTopics = CANONICAL_TAXONOMY[newSubject]?.[newChapter] || [];

  useEffect(() => {
    return () => {
      if (pollRef.current) {
        window.clearInterval(pollRef.current);
      }
    };
  }, []);

  const stopPolling = () => {
    if (pollRef.current) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  const startDeepResearch = async (topicInput?: string) => {
    const query = (topicInput ?? researchTopic).trim();
    if (!query) {
      setResearchError('অনুগ্রহ করে গবেষণার জন্য একটি বিষয় লিখুন।');
      return;
    }
    if (topicInput) setResearchTopic(topicInput);

    stopPolling();
    setIsResearching(true);
    setResearchError(null);
    setResearchTimeline([]);
    setResearchReport('');
    setActiveInteractionId(null);

    try {
      const resp = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: query }),
      });
      const data = (await resp.json()) as {
        interactionId?: string;
        error?: string;
      };

      if (!resp.ok || !data.interactionId) {
        setResearchError(data.error || 'ডিপ রিসার্চ শুরু করা যায়নি।');
        setIsResearching(false);
        return;
      }

      const id = data.interactionId;
      setActiveInteractionId(id);

      const pollOnce = async () => {
        try {
          const pollResp = await fetch(`/api/research/${encodeURIComponent(id)}`);
          const pollData = (await pollResp.json()) as {
            status?: string;
            error?: string | null;
            timeline?: ResearchStepItem[];
            reportText?: string;
          };

          if (!pollResp.ok) {
            stopPolling();
            setResearchError(pollData.error || 'স্ট্যাটাস যাচাই করতে সমস্যা হয়েছে।');
            setIsResearching(false);
            return;
          }

          if (Array.isArray(pollData.timeline)) {
            setResearchTimeline(pollData.timeline);
          }
          if (pollData.reportText) {
            setResearchReport(pollData.reportText);
          }

          if (pollData.status === 'completed') {
            stopPolling();
            setIsResearching(false);
            if (pollData.reportText) {
              onSaveResearchNote({
                id,
                topic: query,
                reportText: pollData.reportText,
                createdAt: Date.now(),
              });
            }
          } else if (pollData.status === 'failed') {
            stopPolling();
            setResearchError(pollData.error || 'গবেষণা প্রক্রিয়াটি ব্যর্থ হয়েছে।');
            setIsResearching(false);
          }
        } catch (err) {
          stopPolling();
          setResearchError(err instanceof Error ? err.message : 'নেটওয়ার্ক ত্রুটি।');
          setIsResearching(false);
        }
      };

      await pollOnce();
      pollRef.current = window.setInterval(pollOnce, 4000);
    } catch (err) {
      setResearchError(err instanceof Error ? err.message : 'সার্ভারের সাথে সংযোগ করা যায়নি।');
      setIsResearching(false);
    }
  };

  const handleAddCustomQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !newQuestionText.trim() ||
      !optA.trim() ||
      !optB.trim() ||
      !optC.trim() ||
      !optD.trim()
    ) {
      setFormNotice({ type: 'err', text: 'প্রশ্ন এবং চারটি অপশনই পূরণ করুন।' });
      return;
    }

    const resolvedChapter = newChapter.trim() || subjectChapters[0] || 'সাধারণ অনুশীলন';
    const resolvedTopic = newTopic.trim() || chapterTopics[0] || resolvedChapter;

    const item: QuestionItem = {
      id: `custom-${Date.now()}`,
      subjectId: newSubject,
      chapter: resolvedChapter,
      topic: resolvedTopic,
      examSet: 'ব্যক্তিগত প্রশ্ন সংযোজন',
      examDate: new Date().toLocaleDateString('bn-BD'),
      questionFormat: 'mcq',
      question: newQuestionText.trim(),
      options: [optA.trim(), optB.trim(), optC.trim(), optD.trim()],
      correctIndex: newCorrectIdx,
      explanation:
        newExplanation.trim() || 'ব্যবহারকারী কর্তৃক সংযোজিত সঠিক উত্তর ও ব্যাখ্যা।',
      isCustom: true,
    };

    onAddQuestions([item]);
    setNewQuestionText('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setNewExplanation('');
    setFormNotice({ type: 'ok', text: 'নতুন প্রশ্নটি সফলভাবে আপনার লোকাল ডেটাবেসে সংরক্ষিত হয়েছে!' });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nsi-prepdesk-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      if (Array.isArray(parsed)) {
        const items = validateImportedQuestions(parsed);
        onAddQuestions(items);
        setFormNotice({
          type: 'ok',
          text: `${toBengaliDigits(items.length)}টি প্রশ্ন ডেটাবেসে যুক্ত হয়েছে।`,
        });
      } else if (
        parsed &&
        typeof parsed === 'object' &&
        Array.isArray((parsed as UserStudyDatabase).questions)
      ) {
        onReplaceDatabase(parsed as UserStudyDatabase);
        setFormNotice({
          type: 'ok',
          text: 'সম্পূর্ণ ব্যাকআপ ডেটাবেস সফলভাবে রিস্টোর হয়েছে।',
        });
      } else {
        throw new Error('ফাইলটি বৈধ ব্যাকআপ বা প্রশ্নের তালিকা নয়।');
      }
    } catch (err) {
      setFormNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'ইমপোর্ট ব্যর্থ হয়েছে।',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            মূল PDF, লোকাল ডেটাবেস ও ডিপ রিসার্চ
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            অফলাইনে প্রশ্ন সংরক্ষণ, ফোনে অ্যাপ ইনস্টল এবং সিলেবাস/সাম্প্রতিক বিষয়ে গভীর গবেষণা
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('database')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold min-h-[40px] whitespace-nowrap transition-colors ${
              subTab === 'database'
                ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Database className="w-4 h-4" aria-hidden="true" />
            <span>PDF ও ডেটাবেস</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('research')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold min-h-[40px] whitespace-nowrap transition-colors ${
              subTab === 'research'
                ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>ডিপ রিসার্চ</span>
          </button>
        </div>
      </section>

      {subTab === 'research' ? (
        <div className="space-y-6">
          {/* Deep Research Search Panel */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              স্বয়ংক্রিয় ডিপ ওয়েব রিসার্চ (চাকরি প্রস্তুতি ও সাম্প্রতিক তথ্য)
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              যেকোনো টপিক, সাম্প্রতিক সাধারণ জ্ঞান, বা সিলেবাস অংশ লিখে তথ্যসূত্রসহ বিস্তারিত নোট তৈরি করুন।
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void startDeepResearch();
              }}
              className="mt-4 flex flex-col sm:flex-row gap-3"
            >
              <label htmlFor="deep-research-input" className="sr-only">
                গবেষণার বিষয় লিখুন
              </label>
              <input
                id="deep-research-input"
                type="text"
                value={researchTopic}
                onChange={(e) => setResearchTopic(e.target.value)}
                placeholder="যেমন: বাংলাদেশের ২০২৫-২৬ বাজেট ও মেগা প্রকল্পগুলোর তথ্য..."
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 min-h-[44px]"
              />
              <button
                type="submit"
                disabled={isResearching}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 min-h-[44px] whitespace-nowrap"
              >
                {isResearching ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>গবেষণা চলছে...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" aria-hidden="true" />
                    <span>রিসার্চ শুরু করুন</span>
                  </>
                )}
              </button>
            </form>

            {/* Quick Preset Topics */}
            <div className="mt-3 flex flex-wrap gap-2">
              {PRESET_TOPICS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={isResearching}
                  onClick={() => void startDeepResearch(preset)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                >
                  {preset}
                </button>
              ))}
            </div>

            {researchError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 p-3.5 text-sm text-rose-800 dark:text-rose-200"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{researchError}</span>
              </div>
            )}

            {/* Live Steps Proof of Work */}
            {(isResearching || researchTimeline.length > 0) && (
              <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    গবেষণার অগ্রগতি {activeInteractionId ? `· ${activeInteractionId.slice(0, 10)}` : ''}
                  </span>
                  {isResearching && (
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        লাইভ স্টেপ আপডেট হচ্ছে
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          stopPolling();
                          setIsResearching(false);
                        }}
                        className="rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        থামান
                      </button>
                    </div>
                  )}
                </div>
                <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  {researchTimeline.map((step) => (
                    <li key={step.index} className="flex items-start gap-2">
                      <span className="font-mono-num font-semibold text-slate-400">
                        {toBengaliDigits(step.index)}.
                      </span>
                      <div>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {step.label}
                        </span>
                        {step.detail && (
                          <p className="mt-0.5 text-slate-500 dark:text-slate-400">{step.detail}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Report Output */}
            {researchReport && (
              <div className="mt-5 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-white dark:bg-slate-900 p-5">
                <h3 className="text-sm font-bold text-emerald-800 dark:text-emerald-400 mb-3">
                  তথ্যসূত্রসহ গবেষণার ফলাফল
                </h3>
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {researchReport}
                </div>
              </div>
            )}
          </section>

          {/* Saved Research Notes */}
          {db.researchNotes.length > 0 && (
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-4">
                সংরক্ষিত রিসার্চ নোটসমূহ ({toBengaliDigits(db.researchNotes.length)})
              </h2>
              <div className="space-y-4">
                {db.researchNotes.map((note) => (
                  <article
                    key={note.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 p-4"
                  >
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {note.topic}
                    </h3>
                    <p className="mt-2 whitespace-pre-wrap text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {note.reportText}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Original PDF Bank + Mobile Offline PWA Card */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    মূল NSI প্রশ্ন ব্যাংক PDF (১৭৭ পৃষ্ঠা)
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    আপনার আপলোড করা সম্পূর্ণ পিডিএফ ফাইলটি এখানে সংরক্ষিত আছে। প্রয়োজনে সরাসরি খুলুন বা প্রিভিউ দেখুন।
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowPdfEmbed((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-700 min-h-[42px]"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  <span>{showPdfEmbed ? 'PDF প্রিভিউ বন্ধ করুন' : 'PDF প্রিভিউ খুলুন'}</span>
                </button>
                <a
                  href="/assets/aistudio/851605638-NSI-Question-Bank_254d32a7.pdf"
                  download="NSI-Question-Bank.pdf"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
                >
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  <span>PDF ডাউনলোড করুন</span>
                </a>
              </div>

              {showPdfEmbed && (
                <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
                  <iframe
                    src="/assets/aistudio/851605638-NSI-Question-Bank_254d32a7.pdf"
                    title="NSI Question Bank PDF Viewer"
                    className="h-[480px] w-full bg-slate-100 dark:bg-slate-950"
                  />
                </div>
              )}
            </section>

            {/* Local Phone & Offline Database Backup */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-start gap-3">
                  <Smartphone className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      ফোনে অফলাইন ব্যবহার ও লোকাল ডেটাবেস ব্যাকআপ
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      আপনার সকল প্রশ্ন, বুকমার্ক, ভুল উত্তর ব্যাংক এবং মক টেস্টের ইতিহাস ফোনের নিজস্ব IndexedDB ডেটাবেসে সংরক্ষিত থাকে।
                    </p>
                  </div>
                </div>

                <ul className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc list-inside">
                  <li>অ্যান্ড্রয়েড বা iOS ব্রাউজার থেকে “Add to Home Screen / অ্যাপ ইনস্টল” করলে নেট ছাড়াই চলবে।</li>
                  <li>প্রজেক্ট ডাউনলোড করে ফোনে (Termux বা লোকাল Node সার্ভারে) <code className="font-mono-num">npm install && npm run build && npm run preview</code> দিয়েও চালাতে পারবেন।</li>
                </ul>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2.5">
                <PWAInstallButton variant="compact" />
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[40px]"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>JSON ব্যাকআপ ডাউনলোড</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[40px]"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>JSON ইমপোর্ট</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={onResetProgress}
                  className="rounded-lg px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 min-h-[40px]"
                >
                  প্রগ্রেস রিসেট
                </button>
              </div>
            </section>
          </div>

          {/* Add Custom Question Form */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              ডেটাবেসে নতুন প্রশ্ন ও ব্যাখ্যা যুক্ত করুন
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              পিডিএফ-এর অন্যান্য পৃষ্ঠা বা আপনার নিজের নোট থেকে নতুন MCQ সরাসরি ডেটাবেসে যোগ করুন
            </p>

            {formNotice && (
              <div
                role="status"
                className={`mt-4 flex items-center gap-2 rounded-lg border p-3 text-xs font-medium ${
                  formNotice.type === 'ok'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                }`}
              >
                {formNotice.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{formNotice.text}</span>
              </div>
            )}

            <form onSubmit={handleAddCustomQuestion} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="custom-subject" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    বিষয়
                  </label>
                  <select
                    id="custom-subject"
                    value={newSubject}
                    onChange={(e) => {
                      const nextSub = e.target.value as SubjectId;
                      const chaps = Object.keys(CANONICAL_TAXONOMY[nextSub] || {});
                      const firstChap = chaps[0] || '';
                      const firstTopic = CANONICAL_TAXONOMY[nextSub]?.[firstChap]?.[0] || '';
                      setNewSubject(nextSub);
                      setNewChapter(firstChap);
                      setNewTopic(firstTopic);
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm min-h-[42px]"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nameBn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="custom-chapter" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    অধ্যায়
                  </label>
                  <select
                    id="custom-chapter"
                    value={newChapter}
                    onChange={(e) => {
                      const nextChap = e.target.value;
                      setNewChapter(nextChap);
                      setNewTopic(CANONICAL_TAXONOMY[newSubject]?.[nextChap]?.[0] || '');
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm min-h-[42px]"
                  >
                    {subjectChapters.map((chap) => (
                      <option key={chap} value={chap}>
                        {chap}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="custom-topic" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    টপিক
                  </label>
                  <select
                    id="custom-topic"
                    value={newTopic}
                    onChange={(e) => setNewTopic(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm min-h-[42px]"
                  >
                    {chapterTopics.map((tp) => (
                      <option key={tp} value={tp}>
                        {tp}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="custom-question" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  প্রশ্ন
                </label>
                <input
                  id="custom-question"
                  type="text"
                  value={newQuestionText}
                  onChange={(e) => setNewQuestionText(e.target.value)}
                  placeholder="এখানে প্রশ্নটি লিখুন..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm min-h-[42px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="custom-opt-a" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    অপশন ক
                  </label>
                  <input
                    id="custom-opt-a"
                    type="text"
                    value={optA}
                    onChange={(e) => setOptA(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm min-h-[40px]"
                  />
                </div>
                <div>
                  <label htmlFor="custom-opt-b" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    অপশন খ
                  </label>
                  <input
                    id="custom-opt-b"
                    type="text"
                    value={optB}
                    onChange={(e) => setOptB(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm min-h-[40px]"
                  />
                </div>
                <div>
                  <label htmlFor="custom-opt-c" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    অপশন গ
                  </label>
                  <input
                    id="custom-opt-c"
                    type="text"
                    value={optC}
                    onChange={(e) => setOptC(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm min-h-[40px]"
                  />
                </div>
                <div>
                  <label htmlFor="custom-opt-d" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    অপশন ঘ
                  </label>
                  <input
                    id="custom-opt-d"
                    type="text"
                    value={optD}
                    onChange={(e) => setOptD(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm min-h-[40px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="custom-correct" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    সঠিক উত্তর
                  </label>
                  <select
                    id="custom-correct"
                    value={newCorrectIdx}
                    onChange={(e) => setNewCorrectIdx(Number(e.target.value) as 0 | 1 | 2 | 3)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm min-h-[42px]"
                  >
                    <option value={0}>ক</option>
                    <option value={1}>খ</option>
                    <option value={2}>গ</option>
                    <option value={3}>ঘ</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="custom-explanation" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    বিস্তারিত ব্যাখ্যা
                  </label>
                  <input
                    id="custom-explanation"
                    type="text"
                    value={newExplanation}
                    onChange={(e) => setNewExplanation(e.target.value)}
                    placeholder="কেন এই উত্তরটি সঠিক তার সংক্ষিপ্ত ব্যাখ্যা লিখুন..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm min-h-[42px]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 min-h-[44px]"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>ডেটাবেসে সংরক্ষণ করুন</span>
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};
