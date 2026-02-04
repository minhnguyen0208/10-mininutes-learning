import { UserProfile, EnglishLesson, LeetCodeProblem, SavedItem, DailyLesson, AlgorithmLesson, VocabularyLookup } from '../types';

const API_BASE = '/api';

const mapUser = (data: any): UserProfile => ({
    email: data.email,
    level: data.level,
    stack: data.stack,
    isPremium: Boolean(data.is_premium),
    isMaster: Boolean(data.is_master),
    savedCount: data.saved_count || 0,
});

export const onboardUser = async (email: string, level: string, stack: string): Promise<UserProfile> => {
    const response = await fetch(`${API_BASE}/user/onboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, level, stack }),
    });
    if (!response.ok) throw new Error('Failed to onboard user');
    const data = await response.json();
    return mapUser(data);
};

export const generateContent = async (email: string, type: 'english' | 'leetcode', refresh = false): Promise<any> => {
    const response = await fetch(`${API_BASE}/content/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, type, refresh }),
    });

    if (response.status === 403) {
        const error = await response.json();
        const e = new Error(error.message || 'Generation limit reached');
        (e as any).status = 403;
        throw e;
    }

    if (!response.ok) {
        const e = new Error('Failed to generate content');
        (e as any).status = response.status;
        throw e;
    }
    return response.json();
};

export const generateImage = async (prompt: string): Promise<string> => {
    const response = await fetch(`${API_BASE}/content/generate-image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
    });
    if (!response.ok) throw new Error('Failed to generate image');
    const data = await response.json();
    return data.image_data;
};

export const saveToLibrary = async (email: string, type: string, title: string, content: any): Promise<SavedItem> => {
    const response = await fetch(`${API_BASE}/user/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, type, title, content }),
    });
    if (response.status === 403) {
        const error = await response.json();
        const e = new Error(error.message || 'Limit reached');
        (e as any).status = 403;
        throw e;
    }
    if (!response.ok) {
        const e = new Error('Failed to save to library');
        (e as any).status = response.status;
        throw e;
    }
    return response.json();
};

export const getLibrary = async (email: string): Promise<SavedItem[]> => {
    const response = await fetch(`${API_BASE}/user/library?email=${encodeURIComponent(email)}`);
    if (!response.ok) throw new Error('Failed to fetch library');
    return response.json();
};

export const upgradePremium = async (email: string): Promise<UserProfile> => {
    const response = await fetch(`${API_BASE}/user/upgrade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
    });
    if (!response.ok) throw new Error('Failed to upgrade');
    const data = await response.json();
    return mapUser(data);
};

export const getPatternLesson = async (pattern: string): Promise<AlgorithmLesson> => {
    const response = await fetch(`${API_BASE}/content/pattern-lesson?pattern=${encodeURIComponent(pattern)}`);
    if (!response.ok) throw new Error('Failed to fetch pattern lesson');
    return response.json();
};

export const getDailyLesson = async (email: string, date: string): Promise<DailyLesson> => {
    const response = await fetch(`${API_BASE}/daily-lesson?email=${encodeURIComponent(email)}&date=${encodeURIComponent(date)}`);
    if (!response.ok) throw new Error('Failed to fetch daily lesson');
    return response.json();
};

export const getGeminiKey = async (): Promise<string> => {
    const response = await fetch(`${API_BASE}/config/gemini`);
    if (!response.ok) throw new Error('Failed to fetch Gemini key');
    const data = await response.json();
    return data.key;
};

export const lookupVocabulary = async (word: string): Promise<VocabularyLookup> => {
    const response = await fetch(`${API_BASE}/content/lookup?word=${encodeURIComponent(word)}`);
    if (!response.ok) throw new Error('Failed to lookup vocabulary');
    return response.json();
};

export const saveSpeechSession = async (email: string, topic: string, turns: any[]): Promise<any> => {
    const response = await fetch(`${API_BASE}/speech/save-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, topic, turns }),
    });
    if (!response.ok) throw new Error('Failed to save speech session');
    return response.json();
};

export const getSpeechHistory = async (email: string): Promise<any[]> => {
    const response = await fetch(`${API_BASE}/speech/history?email=${encodeURIComponent(email)}`);
    if (!response.ok) throw new Error('Failed to fetch speech history');
    return response.json();
};
