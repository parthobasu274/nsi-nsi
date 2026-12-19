import { QuestionItem, SubjectId, SubjectMeta } from '../types/questionBank';

import set01 from './sets/set_01_fo_2021.json' with { type: 'json' };
import set02 from './sets/set_02_jfo_2021.json' with { type: 'json' };
import set03 from './sets/set_03_wc_2021.json' with { type: 'json' };
import set04 from './sets/set_04_wo_2021.json' with { type: 'json' };
import set05 from './sets/set_05_mod_ad_2018.json' with { type: 'json' };
import set06 from './sets/set_06_mod_dad_2018.json' with { type: 'json' };
import set07 from './sets/set_07_pmo_oa_2017.json' with { type: 'json' };
import set08 from './sets/set_08_nsi_ad_2017.json' with { type: 'json' };
import set09 from './sets/set_09_pmo_fo_2017.json' with { type: 'json' };
import set10 from './sets/set_10_pmo_steno_2017.json' with { type: 'json' };
import set11 from './sets/set_11_mod_dad_2016.json' with { type: 'json' };
import set12 from './sets/set_12_mod_cso_ad_2016.json' with { type: 'json' };
import set13 from './sets/set_13_nsi_ad_2015_dig.json' with { type: 'json' };
import set14 from './sets/set_14_pmo_2013.json' with { type: 'json' };
import set15 from './sets/set_15_pmo_ad_2013_written.json' with { type: 'json' };
import set16 from './sets/set_16_bmd_2007.json' with { type: 'json' };
import set17 from './sets/set_17_mod_ao_po_2006.json' with { type: 'json' };
import set18 from './sets/set_18_mod_cipher_2005.json' with { type: 'json' };
import set19 from './sets/set_19_sob_survey_2005.json' with { type: 'json' };
import set20 from './sets/set_20_pmo_po_2004.json' with { type: 'json' };
import set21 from './sets/set_21_pmo_ao_2004.json' with { type: 'json' };
import set22 from './sets/set_22_mod_cipher_2003.json' with { type: 'json' };
import set23 from './sets/set_23_nsi_ad_2018_rp.json' with { type: 'json' };
import set24 from './sets/set_24_bb_ad_2018.json' with { type: 'json' };
import set25 from './sets/set_25_nsi_ad_2017_rp.json' with { type: 'json' };
import set26 from './sets/set_26_nsi_ad_2015_rp.json' with { type: 'json' };
import set27 from './sets/set_27_nsi_ad_2015_set2_rp.json' with { type: 'json' };
import set28 from './sets/set_28_bb_ad_2016.json' with { type: 'json' };

export const SUBJECTS: SubjectMeta[] = [
  {
    id: 'bangla',
    nameBn: 'বাংলা',
    nameEn: 'Bangla Grammar & Literature',
    shortDesc: 'ধ্বনি-বানান, সন্ধি-সমাস, কারক, বাগধারা ও বাংলা সাহিত্য',
    accentColor: '#059669',
  },
  {
    id: 'english',
    nameBn: 'ইংরেজি',
    nameEn: 'English Grammar & Vocabulary',
    shortDesc: 'Parts of Speech, Tense, Voice, Correction, Vocabulary ও Literature',
    accentColor: '#0284C7',
  },
  {
    id: 'math',
    nameBn: 'গণিত',
    nameEn: 'Mathematics & Analytical',
    shortDesc: 'সংখ্যা, শতকরা, লাভ-ক্ষতি, বীজগণিত, জ্যামিতি ও মানসিক দক্ষতা',
    accentColor: '#D97706',
  },
  {
    id: 'bangladesh',
    nameBn: 'বাংলাদেশ বিষয়াবলি',
    nameEn: 'Bangladesh Affairs',
    shortDesc: 'মুক্তিযুদ্ধ, সংবিধান, ভূগোল, নদ-নদী ও অর্থনীতি',
    accentColor: '#0D9488',
  },
  {
    id: 'international',
    nameBn: 'আন্তর্জাতিক বিষয়াবলি',
    nameEn: 'International Affairs',
    shortDesc: 'বিশ্ব ভূগোল, আন্তর্জাতিক সংস্থা, চুক্তি ও সাম্প্রতিক ক্রীড়া',
    accentColor: '#4F46E5',
  },
  {
    id: 'science_ict',
    nameBn: 'বিজ্ঞান ও আইসিটি',
    nameEn: 'Science & ICT',
    shortDesc: 'ভৌত-জীববিজ্ঞান, কম্পিউটার হার্ডওয়্যার, নেটওয়ার্ক ও সাইবার নিরাপত্তা',
    accentColor: '#7C3AED',
  },
];

export const SUBJECT_BY_ID: Record<SubjectId, SubjectMeta> = Object.fromEntries(
  SUBJECTS.map((s) => [s.id, s])
) as Record<SubjectId, SubjectMeta>;

export const CANONICAL_TAXONOMY: Record<SubjectId, Record<string, string[]>> = {
  bangla: {
    'ধ্বনি, বর্ণ ও বানান': [
      'ধ্বনি ও বর্ণমালা',
      'যুক্তব্যঞ্জন ও ধ্বনি পরিবর্তন',
      'শুদ্ধ বানান ও প্রমিত রূপ',
      'ণ-ত্ব ও ষ-ত্ব বিধান',
      'উপসর্গ ও অনুসর্গ',
      'শব্দভান্ডার ও দেশি-বিদেশি শব্দ',
    ],
    'সন্ধি, সমাস ও প্রকৃতি-প্রত্যয়': [
      'স্বরসন্ধি ও ব্যঞ্জনসন্ধি',
      'বিসর্গ ও নিপাতনে সিদ্ধ সন্ধি',
      'দ্বন্দ্ব, কর্মধারয় ও তৎপুরুষ সমাস',
      'বহুব্রীহি, দ্বিগু ও অব্যয়ীভাব সমাস',
      'প্রকৃতি-প্রত্যয় ও দ্বিরুক্ত শব্দ',
    ],
    'পদ, কারক, বিভক্তি ও বাক্য': [
      'পদ প্রকরণ ও ক্রিয়ার কাল',
      'কারক ও বিভক্তি',
      'বাক্য ও বাচ্য পরিবর্তন',
      'বচন, লিঙ্গ ও নির্দেশক',
    ],
    'বাগধারা, এককথায় প্রকাশ ও সমার্থক-বিপরীত': [
      'বাগধারা ও প্রবাদ-প্রবচন',
      'বাক্য সংকোচন (এককথায় প্রকাশ)',
      'সমার্থক ও ভিন্নার্থক শব্দ',
      'বিপরীতার্থক শব্দ',
      'পারিভাষিক শব্দ ও বঙ্গানুবাদ',
    ],
    'বাংলা সাহিত্য': [
      'প্রাচীন ও মধ্যযুগ',
      'রবীন্দ্রনাথ ও নজরুল',
      'কবি-সাহিত্যিকদের ছদ্মনাম ও উপাধি',
      'মুক্তিযুদ্ধ ও আধুনিক উপন্যাস-নাটক',
      'সাহিত্যকর্ম, পত্র-পত্রিকা ও উক্তি',
    ],
  },
  english: {
    'Parts of Speech & Determiners': [
      'Noun & Gender/Number',
      'Pronoun & Determiner',
      'Adjective & Adverb',
      'Verb, Gerund & Participle',
      'Conjunction & Interjection',
    ],
    'Tense, Voice & Narration': [
      'Tense & Sequence of Tense',
      'Right Form of Verbs & Conditionals',
      'Voice Change (Active/Passive)',
      'Narration (Direct/Indirect)',
    ],
    'Preposition & Articles': [
      'Appropriate Preposition',
      'Articles (A, An, The & Zero)',
    ],
    'Sentence Structure, Correction & Transformation': [
      'Subject-Verb Agreement',
      'Sentence Correction & Usage',
      'Clause & Transformation (Simple/Complex/Compound)',
      'Tag Question & Degree',
    ],
    'Vocabulary, Idioms & Translation': [
      'Synonyms',
      'Antonyms',
      'Spelling Correction',
      'Idioms, Phrases & Phrasal Verbs',
      'One-Word Substitution & Analogy',
      'Proverbs & Translation',
    ],
    'English Literature': [
      'Literary Periods & Authors',
      'Quotes, Plays & Poems',
    ],
  },
  math: {
    'সংখ্যা, ল.সা.গু–গ.সা.গু ও বিভাজ্যতা': [
      'সংখ্যা পদ্ধতি ও মৌলিক সংখ্যা',
      'ল.সা.গু ও গ.সা.গু',
      'ভগ্নাংশ ও দশমিক',
      'গড় ও অনুপাত-সমানুপাত',
    ],
    'শতকরা, সুদকষা ও লাভ-ক্ষতি': [
      'শতকরা (Percentage)',
      'লাভ ও ক্ষতি',
      'সরল ও চক্রবৃদ্ধি মুনাফা',
    ],
    'ঐকিক নিয়ম, সময়-কাজ ও গতিবেগ': [
      'ঐকিক নিয়ম ও সময়-কাজ',
      'নল ও চৌবাচ্চা',
      'নৌকা-স্রোত ও ট্রেন-গতিবেগ',
      'পিতা-পুত্র ও বয়স',
    ],
    'বীজগণিত ও সূচক-লগারিদম': [
      'মান নির্ণয় ও উৎপাদক',
      'সূচক ও লগারিদম',
      'সমীকরণ ও অসমতা',
      'ধারা, সেট ও বিন্যাস-সমাবেশ',
    ],
    'জ্যামিতি ও পরিমিতি': [
      'রেখা, কোণ ও ত্রিভুজ',
      'চতুর্ভুজ, বহুভুজ ও বৃত্ত',
      'পরিমিতি (ক্ষেত্রফল ও আয়তন)',
      'ত্রিকোণমিতি ও স্থানাঙ্ক',
    ],
    'মানসিক দক্ষতা ও বিশ্লেষণমূলক যুক্তি': [
      'ধারা ও সংখ্যা বুদ্ধিমত্তা',
      'ঘড়ি, ক্যালেন্ডার ও দিক নির্ণয়',
      'রক্তের সম্পর্ক ও যুক্তি',
    ],
  },
  bangladesh: {
    'প্রাচীন বাংলা, ভাষা আন্দোলন ও মুক্তিযুদ্ধ': [
      'প্রাচীন ও মধ্যযুগের বাংলা',
      'ব্রিটিশ ও পাকিস্তান আমল',
      'ভাষা আন্দোলন ও ঐতিহাসিক দিবস',
      'মহান মুক্তিযুদ্ধ, সেক্টর ও খেতাব',
      'স্বাধীনতার স্বীকৃতি ও বঙ্গবন্ধু',
    ],
    'বাংলাদেশের সংবিধান ও শাসনব্যবস্থা': [
      'সংবিধানের অনুচ্ছেদ ও সংশোধনী',
      'জাতীয় সংসদ ও নির্বাচন',
      'প্রশাসনিক কাঠামো, জেলা ও বিভাগ',
      'নিরাপত্তা, এনএসআই ও প্রতিরক্ষা',
    ],
    'বাংলাদেশের ভূগোল, নদ-নদী ও সম্পদ': [
      'অবস্থান, সীমানা ও পাহাড়-দ্বীপ',
      'নদ-নদী, বাঁধ ও সেতু',
      'কৃষি, বনজ ও খনিজ সম্পদ',
      'জনসংখ্যা, উপজাতি ও প্রত্নতত্ত্ব',
    ],
    'অর্থনীতি, ব্যাংকিং ও মেগা প্রকল্প': [
      'জাতীয় বাজেট, মুদ্রা ও ব্যাংকিং',
      'মেগা প্রকল্প ও যোগাযোগ',
      'শিল্প, বাণিজ্য ও রপ্তানি',
      'জাতীয় পুরস্কার, সংস্কৃতি ও ক্রীড়া',
    ],
  },
  international: {
    'বিশ্ব ভূগোল, প্রণালি ও রাজধানী-মুদ্রা': [
      'মহাদেশ, দেশ, রাজধানী ও মুদ্রা',
      'প্রণালি, সীমারেখা, সাগর ও নদী',
      'পর্বত, মরুভূমি ও ভৌগোলিক উপনাম',
    ],
    'আন্তর্জাতিক সংস্থা ও জোট': [
      'জাতিসংঘ ও এর অঙ্গসংগঠন',
      'বিশ্বব্যাংক, আইএমএফ ও অর্থনৈতিক সংস্থা',
      'সার্ক, আসিয়ান, ওআইসি ও আঞ্চলিক জোট',
      'ন্যাটো, কমনওয়েলথ ও অন্যান্য সংস্থা',
    ],
    'বিশ্ব ইতিহাস, রাজনীতি ও চুক্তি': [
      'বিশ্বযুদ্ধ ও বিপ্লব',
      'আন্তর্জাতিক চুক্তি ও সনদ',
      'বিখ্যাত ব্যক্তিত্ব, পুরস্কার ও নোবেল',
      'বিশ্ব ইতিহাস, রাজনীতি ও চুক্তি',
    ],
    'বৈশ্বিক অর্থনীতি, সাম্প্রতিক ও খেলাধুলা': [
      'বিশ্ব বাণিজ্য ও পরিবেশ সম্মেলন',
      'আন্তর্জাতিক ক্রীড়া ও অলিম্পিক',
      'গুরুত্বপূর্ণ দিবস, বই ও সংবাদ সংস্থা',
    ],
  },
  science_ict: {
    'পদার্থ ও রসায়ন বিজ্ঞান': [
      'বল, গতি, শব্দ, আলো ও বিদ্যুৎ',
      'মৌল, ধাতু-অধাতু, এসিড ও রাসায়নিক সংকেত',
      'পরিমাপের একক ও বৈজ্ঞানিক যন্ত্রপাতি',
    ],
    'জীববিজ্ঞান, মানবদেহ ও পুষ্টি': [
      'কোষ, উদ্ভিদ ও প্রাণিজগৎ',
      'মানবদেহ, রক্ত ও অঙ্গপ্রত্যঙ্গ',
      'রোগব্যাধি, ভিটামিন ও পুষ্টি',
    ],
    'ভূগোল, মহাকাশ ও পরিবেশ বিজ্ঞান': [
      'সৌরজগৎ, গ্রহ ও মহাকাশ',
      'বায়ুমণ্ডল, আবহাওয়া ও জলবায়ু',
      'শক্তি, নবায়নযোগ্য উৎস ও পরিবেশ',
    ],
    'কম্পিউটার হার্ডওয়্যার ও সফটওয়্যার': [
      'কম্পিউটারের ইতিহাস ও প্রজন্ম',
      'ইনপুট-আউটপুট ও মেমোরি (RAM/ROM)',
      'অপারেটিং সিস্টেম, শর্টকাট ও MS Office',
      'প্রোগ্রামিং ভাষা ও সংখ্যা পদ্ধতি',
    ],
    'ইন্টারনেট, নেটওয়ার্কিং ও সাইবার নিরাপত্তা': [
      'নেটওয়ার্ক টপোলজি, প্রোটোকল ও ডিভাইস',
      'ইন্টারনেট, ইমেইল ও ওয়েব প্রযুক্তি',
      'সাইবার নিরাপত্তা, ভাইরাস ও ডেটাবেস',
    ],
  },
};

type RawSeedItem = Omit<QuestionItem, 'questionFormat'> & {
  questionFormat?: string;
};

const ALL_RAW_SETS: RawSeedItem[] = [
  ...(set01 as RawSeedItem[]),
  ...(set02 as RawSeedItem[]),
  ...(set03 as RawSeedItem[]),
  ...(set04 as RawSeedItem[]),
  ...(set05 as RawSeedItem[]),
  ...(set06 as RawSeedItem[]),
  ...(set07 as RawSeedItem[]),
  ...(set08 as RawSeedItem[]),
  ...(set09 as RawSeedItem[]),
  ...(set10 as RawSeedItem[]),
  ...(set11 as RawSeedItem[]),
  ...(set12 as RawSeedItem[]),
  ...(set13 as RawSeedItem[]),
  ...(set14 as RawSeedItem[]),
  ...(set15 as RawSeedItem[]),
  ...(set16 as RawSeedItem[]),
  ...(set17 as RawSeedItem[]),
  ...(set18 as RawSeedItem[]),
  ...(set19 as RawSeedItem[]),
  ...(set20 as RawSeedItem[]),
  ...(set21 as RawSeedItem[]),
  ...(set22 as RawSeedItem[]),
  ...(set23 as RawSeedItem[]),
  ...(set24 as RawSeedItem[]),
  ...(set25 as RawSeedItem[]),
  ...(set26 as RawSeedItem[]),
  ...(set27 as RawSeedItem[]),
  ...(set28 as RawSeedItem[]),
];

export const INITIAL_NSI_QUESTIONS: QuestionItem[] = ALL_RAW_SETS.map((item) => ({
  ...item,
  topic: item.topic || item.chapter,
  questionFormat: item.questionFormat === 'written' ? 'written' : 'mcq',
  options: Array.isArray(item.options) ? item.options : [],
}));

export const EXAM_SETS = Array.from(new Set(INITIAL_NSI_QUESTIONS.map((q) => q.examSet)));
