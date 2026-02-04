export type DevLevel = 'Junior' | 'Mid-Level' | 'Senior';
export type TechStack = 'Frontend' | 'Backend' | 'Fullstack';

export interface UserProfile {
  email: string;
  level: DevLevel;
  stack: TechStack;
  isPremium: boolean;
  isMaster: boolean;
  savedCount: number;
}

export interface DialogueLine {
  role: 'Interviewer' | 'Candidate';
  text: string;
  vi_sub: string;
}

export interface Flashcard {
  term: string;
  phonetic: string;
  definition: string;
  example: string;
  imageUrl?: string;
  synonyms?: string[];
}

export interface EnglishLesson {
  topic: string;
  dialogue: DialogueLine[];
  flashcards: Flashcard[];
  expert_tips: string;
}

export interface LeetCodeProblem {
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  pattern: string;
  description: string;
  examples: string;
  constraints?: string[];
  solution: {
    explanation: string;
    codes: {
      php: string;
      go: string;
      python: string;
      javascript: string;
    };
    complexity: string;
  };
  lesson?: AlgorithmLesson;
}

export interface AlgorithmLesson {
  pattern: string;
  concept: string;
  approach: string;
  examples: {
    language: string;
    code: string;
  }[];
  complexity_analysis: string;
  tips: string[];
}

export interface VocabItem {
  term: string;
  definition: string;
  phrase: string;
  phrase_vi: string;
}

export interface DailyLesson {
  id?: number;
  date: string;
  topic: string;
  vocab_list: VocabItem[];
  grammar_point?: {
    point: string;
    explanation: string;
    examples: string[];
  };
  narrative_context: string;
  narrative_context_vi?: string;
}

export interface SavedItem {
  id: string;
  type: 'english' | 'leetcode';
  title: string;
  content: EnglishLesson | LeetCodeProblem;
  createdAt: string;
}

export const MAX_FREE_SAVES = 3;

export interface ChatTurn {
  role: 'user' | 'model';
  text: string;
  id: string;
  isComplete: boolean;
}

export enum ConnectionState {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  ERROR = 'ERROR',
}

export interface VocabularyLookup {
  word: string;
  phonetic: string;
  part_of_speech: string;
  definition: string;
  example: string;
  synonyms: string[];
  image_data?: string;
}