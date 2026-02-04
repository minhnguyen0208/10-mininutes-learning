import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { ChatTurn, ConnectionState, UserProfile, VocabularyLookup, EnglishLesson } from '../types';
import { createBlob, decode, decodeAudioData } from '../utils/audioUtils';
import AudioVisualizer from './AudioVisualizer';
import VocabularyLookupView from './VocabularyLookupView';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Signal, MessageSquare, Headphones, X, Play, RotateCcw, Search, Loader2 } from 'lucide-react';
import { Button } from './ui/Button';
import { Portal } from './ui/Portal';
import { getGeminiKey, lookupVocabulary, saveToLibrary, saveSpeechSession, getSpeechHistory } from '../services/apiService';
import { toast } from 'react-hot-toast';

interface SpeechAgentTabProps {
    user: UserProfile;
    initialContext?: { topic: string; context: string } | null;
}

type Mode = 'conversation' | 'practice';
const TOPICS = ['General', 'Travel', 'Business', 'Food', 'Tongue Twisters'];

export const SpeechAgentTab: React.FC<SpeechAgentTabProps> = ({ user, initialContext }) => {
    const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.DISCONNECTED);
    const connectionStateRef = useRef(connectionState);
    useEffect(() => { connectionStateRef.current = connectionState; }, [connectionState]);
    const [turns, setTurns] = useState<ChatTurn[]>([]);
    const turnsRef = useRef<ChatTurn[]>([]);
    useEffect(() => { turnsRef.current = turns; }, [turns]);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Mode and Topic State
    const [mode, setMode] = useState<Mode>('conversation');
    const [selectedTopic, setSelectedTopic] = useState<string>('General');
    const [showTopics, setShowTopics] = useState(true);

    // Lookup & Memory State
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [searchingWord, setSearchingWord] = useState<string | null>(null);
    const [lookupResult, setLookupResult] = useState<VocabularyLookup | null>(null);
    const [history, setHistory] = useState<any[]>([]);

    // Handle initial context from navigation
    useEffect(() => {
        if (initialContext) {
            setSelectedTopic(initialContext.topic);
            setShowTopics(false); // Hide topic selector if context is provided
            // We'll use this context in getSystemInstruction
        }
    }, [initialContext]);

    // Audio Contexts
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const sessionRef = useRef<any>(null);
    const streamRef = useRef<MediaStream | null>(null);

    // State refs to access inside closures
    const nextStartTimeRef = useRef<number>(0);
    const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    const userAnalyserRef = useRef<AnalyserNode | null>(null);
    const modelAnalyserRef = useRef<AnalyserNode | null>(null);
    const gainNodeRef = useRef<GainNode | null>(null);

    // Transcription accumulators
    const currentInputTransRef = useRef<string>('');
    const currentOutputTransRef = useRef<string>('');
    const activeTurnIdRef = useRef<string | null>(null);

    const [liveUserText, setLiveUserText] = useState('');
    const [liveModelText, setLiveModelText] = useState('');

    const scrollRef = useRef<HTMLDivElement>(null);

    const loadHistory = useCallback(async () => {
        try {
            const data = await getSpeechHistory(user.email);
            setHistory(data);
        } catch (err) {
            console.error('Failed to load speech history:', err);
        }
    }, [user.email]);

    // Fetch history on mount
    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    // Scroll to bottom
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [turns, liveUserText, liveModelText]);

    const stopLesson = useCallback(async () => {
        console.warn('stopLesson called');

        // Only stop if we are actually connected OR if we have turns to summarize
        const currentTurns = turnsRef.current;
        const shouldSave = currentTurns.length > 2;

        if (connectionStateRef.current === ConnectionState.DISCONNECTED && !shouldSave) {
            setTurns([]); // Just clear if nothing to save
            return;
        }

        // Save session if we have turns
        if (shouldSave) {
            toast.promise(
                saveSpeechSession(user.email, selectedTopic, currentTurns.map(t => ({ role: t.role, text: t.text }))),
                {
                    loading: 'Summarizing your session...',
                    success: () => {
                        loadHistory();
                        setTurns([]); // Clear turns after summary
                        return 'Session summarized!';
                    },
                    error: 'Failed to save session summary.'
                }
            );
        } else {
            setTurns([]);
        }

        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current.onaudioprocess = null;
            scriptProcessorRef.current = null;
        }
        if (inputAudioContextRef.current) {
            inputAudioContextRef.current.close().catch(() => { });
            inputAudioContextRef.current = null;
        }
        if (outputAudioContextRef.current) {
            outputAudioContextRef.current.close().catch(() => { });
            outputAudioContextRef.current = null;
        }
        userAnalyserRef.current = null;
        modelAnalyserRef.current = null;
        sessionRef.current = null;
        setConnectionState(ConnectionState.DISCONNECTED);
        // Reset local text
        setLiveUserText('');
        setLiveModelText('');
    }, [user.email, selectedTopic, loadHistory]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            // Internal stop without complex state dependencies
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
            if (scriptProcessorRef.current) scriptProcessorRef.current.disconnect();
        };
    }, []);

    const handleLookup = async (word: string) => {
        const cleanWord = word.replace(/[.,!?;:]/g, '').toLowerCase().trim();
        if (!cleanWord || cleanWord.length < 2) return;

        setSearchingWord(cleanWord);
        setIsSearching(true);
        try {
            const data = await lookupVocabulary(cleanWord);
            setLookupResult(data);
            setSearchQuery('');
        } catch (err) {
            console.error('Lookup failed:', err);
            toast.error('Lookup failed. Please try again.');
        } finally {
            setIsSearching(false);
            setSearchingWord(null);
        }
    };

    const handleSaveLookup = async (word: string, imageData?: string) => {
        if (!lookupResult) return;
        try {
            // Save as a full EnglishLesson structure to avoid empty sections in EnglishView
            const lessonContent: EnglishLesson = {
                topic: lookupResult.word,
                expert_tips: `Focus on the ${lookupResult.part_of_speech} usage of "${lookupResult.word}". Its phonetic pronunciation is [${lookupResult.phonetic}].`,
                dialogue: [], // No dialogue for single word lookup
                flashcards: [
                    {
                        term: lookupResult.word,
                        definition: lookupResult.definition,
                        phonetic: lookupResult.phonetic,
                        example: lookupResult.example,
                        imageUrl: imageData || lookupResult.image_data,
                        synonyms: lookupResult.synonyms
                    }
                ]
            };

            await saveToLibrary(user.email, 'english', `Vocab: ${lookupResult.word}`, lessonContent);
            toast.success('Saved to your library!');
        } catch (err) {
            console.error('Save failed:', err);
            toast.error('Failed to save. Please try again.');
        }
    };

    const getSystemInstruction = (currentMode: Mode, topic: string) => {
        const historyContext = (history && history.length > 0)
            ? `\nRecent Interaction Context:\n${history.map(h => `- Topic: ${h.topic}. Summary: ${h.summary}`).join('\n')}\nUse this history to avoid repetition and provide continuity.`
            : "";

        const lessonContext = initialContext
            ? `\nSpecific Lesson Context: ${initialContext.context}\nFocus on these vocabulary words and grammar points during our conversation.`
            : "";

        if (currentMode === 'practice') {
            return `You are a specialized English Pronunciation Coach for a developer. ${historyContext} ${lessonContext}
            Current Context: The user wants to practice pronunciation related to the topic: "${topic}".

            Your Workflow:
            1. Immediately provide a specific word, phrase, or sentence related to "${topic}" for the user to repeat.
            2. Listen VERY closely to their pronunciation.
            3. Provide immediate, specific feedback.
               - If they make a mistake: Identify the specific sound (phoneme) they missed. Ask them to try that specific word again.
               - If they are correct: Say "Perfect!", explain briefly why it was good (e.g., "Good intonation"), and immediately give them a NEW, slightly harder phrase.

            Style:
            - Do NOT hold a casual conversation. This is a drill session.
            - Be encouraging but strict about clarity and enunciation.
            - Keep responses short. Focus on the drill.`.trim();
        }

        return `You are an expert English Language Tutor named 'Lingua', specializing in teaching software developers. ${historyContext}
        Your Goal: Engage the user in a natural conversation to improve their spoken English.
        Style: Friendly, patient, and encouraging. Use clear, articulate English with a neutral accent.

        CRITICAL INSTRUCTION - ERROR CORRECTION:
        1. Listen carefully to the user's pronunciation and grammar.
        2. If the user makes a mistake (even a small one), gently interrupt or pause to correct them.
        3. Briefly explain the mistake (e.g., "It's pronounced 'schedule', not 'shedule'" or "We say 'I went', not 'I goed'").
        4. Ask the user to repeat the corrected phrase.
        5. Praise them when they get it right, then continue the conversation topic.

        Keep your responses relatively short (2-3 sentences) to maximize the user's speaking time.
        Start by introducing yourself and asking what they would like to talk about today.`.trim();
    };


    const connectToGemini = async () => {
        try {
            setConnectionState(ConnectionState.CONNECTING);
            setErrorMsg(null);

            const apiKey = await getGeminiKey();
            if (!apiKey) throw new Error("Gemini API Key could not be retrieved from the server.");

            const ai = new GoogleGenAI({ apiKey });

            // Setup Audio
            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

            // Get Mic Stream
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            const analyser = inputAudioContextRef.current.createAnalyser();
            analyser.fftSize = 256;
            userAnalyserRef.current = analyser;

            const source = inputAudioContextRef.current.createMediaStreamSource(streamRef.current);
            source.connect(analyser);

            const sessionPromise = ai.live.connect({
                model: 'gemini-2.0-flash-exp',
                callbacks: {
                    onopen: async () => {
                        console.log('Gemini Live WebSocket Opened');
                        setConnectionState(ConnectionState.CONNECTED);

                        // Capture the session object once
                        try {
                            const session = await sessionPromise;
                            sessionRef.current = session;
                            console.log('Gemini Session established');
                        } catch (err) {
                            console.error('Failed to get session from promise', err);
                            return;
                        }

                        if (!inputAudioContextRef.current || !streamRef.current) {
                            console.warn('Audio context or stream missing in onopen');
                            return;
                        }

                        const scriptProcessor = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
                        scriptProcessorRef.current = scriptProcessor;

                        scriptProcessor.onaudioprocess = (e) => {
                            if (connectionStateRef.current !== ConnectionState.CONNECTED) return;

                            const inputData = e.inputBuffer.getChannelData(0);
                            const pcmBlob = createBlob(inputData);

                            sessionPromise.then(session => {
                                try {
                                    session.sendRealtimeInput({ media: pcmBlob });
                                } catch (err) {
                                    console.warn("Speech send error:", err);
                                }
                            }).catch(err => {
                                console.error("Session promise error in playback:", err);
                            });
                        };

                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputAudioContextRef.current.destination);
                        console.log('Audio processing pipeline active');
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        console.log('Gemini Message Received:', Object.keys(message));
                        if ((message as any).serverContent?.error) {
                            console.error("Gemini server error:", (message as any).serverContent.error);
                            setErrorMsg("Server error: " + ((message as any).serverContent.error.message || "Unknown error"));
                            setConnectionState(ConnectionState.ERROR);
                            // Don't auto-stop, let user click to see summary of what happened
                            return;
                        }
                        if (message.serverContent?.outputTranscription) {
                            console.log('Model Trans:', message.serverContent.outputTranscription.text);
                            currentOutputTransRef.current += message.serverContent.outputTranscription.text;
                            setLiveModelText(currentOutputTransRef.current);
                        }
                        if (message.serverContent?.inputTranscription) {
                            console.log('User Trans:', message.serverContent.inputTranscription.text);
                            currentInputTransRef.current += message.serverContent.inputTranscription.text;
                            setLiveUserText(currentInputTransRef.current);
                        }

                        if (message.serverContent?.turnComplete) {
                            console.log('Turn Complete. User:', currentInputTransRef.current, 'Model:', currentOutputTransRef.current);

                            const committedInput = currentInputTransRef.current;
                            const committedOutput = currentOutputTransRef.current;

                            if (committedInput || committedOutput) {
                                setTurns(prev => {
                                    const next = [...prev];
                                    if (committedInput) {
                                        next.push({
                                            id: `user-${Date.now()}-${Math.random()}`,
                                            role: 'user',
                                            text: committedInput,
                                            isComplete: true
                                        });
                                    }
                                    if (committedOutput) {
                                        next.push({
                                            id: `model-${Date.now()}-${Math.random()}`,
                                            role: 'model',
                                            text: committedOutput,
                                            isComplete: true
                                        });
                                    }
                                    return next;
                                });

                                // Clear accumulators
                                currentInputTransRef.current = '';
                                currentOutputTransRef.current = '';
                                setLiveUserText('');
                                setLiveModelText('');
                            }
                            activeTurnIdRef.current = null;
                        }

                        const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                        if (base64Audio && outputAudioContextRef.current) {
                            const ctx = outputAudioContextRef.current;
                            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);

                            const audioBuffer = await decodeAudioData(
                                decode(base64Audio),
                                ctx,
                                24000,
                                1
                            );

                            const source = ctx.createBufferSource();
                            source.buffer = audioBuffer;

                            const gainNode = ctx.createGain();
                            gainNode.gain.value = 1.0;
                            source.connect(gainNode);
                            gainNode.connect(ctx.destination);

                            const modelAnalyser = ctx.createAnalyser();
                            modelAnalyser.fftSize = 64;
                            gainNode.connect(modelAnalyser);
                            modelAnalyserRef.current = modelAnalyser;

                            source.addEventListener('ended', () => {
                                sourcesRef.current.delete(source);
                            });

                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            sourcesRef.current.add(source);
                        }

                        if (message.serverContent?.interrupted) {
                            console.log('Interrupted signal received. committedOutput:', currentOutputTransRef.current);
                            sourcesRef.current.forEach(src => src.stop());
                            sourcesRef.current.clear();
                            nextStartTimeRef.current = 0;

                            const committedOutput = currentOutputTransRef.current;
                            if (committedOutput) {
                                setTurns(prev => [...prev, {
                                    id: `interrupted-model-${Date.now()}-${Math.random()}`,
                                    role: 'model',
                                    text: committedOutput,
                                    isComplete: true
                                }]);
                                currentOutputTransRef.current = '';
                                setLiveModelText('');
                            }
                        }
                    },
                    onclose: (event: any) => {
                        console.log('Gemini Live Connection Closed', event);
                        if (event?.code && event.code !== 1000) {
                            setErrorMsg(`Session closed: ${event.reason || 'Check your quota/key'}`);
                            setConnectionState(ConnectionState.ERROR);
                        } else {
                            setConnectionState(ConnectionState.DISCONNECTED);
                        }
                        sessionRef.current = null;
                    },
                    onerror: (e) => {
                        console.error("Gemini Live Error", e);
                        setConnectionState(ConnectionState.ERROR);
                        setErrorMsg("Connection error: " + (e?.message || "Unknown error"));
                        sessionRef.current = null;
                    }
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
                    },
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                    systemInstruction: getSystemInstruction(mode, selectedTopic)
                }
            });

        } catch (err) {
            console.error("Connect failed:", err);
            setConnectionState(ConnectionState.ERROR);
            const msg = err instanceof Error ? err.message : "Handshake failed";
            setErrorMsg(msg.includes("quota") ? "Gemini API Quota Exceeded. Please check your plan." : msg);
        }
    };

    const isConnected = connectionState === ConnectionState.CONNECTED || connectionState === ConnectionState.CONNECTING;

    return (
        <div className="flex flex-col h-full bg-surface/50 backdrop-blur-xl border border-surfaceHighlight rounded-[2.5rem] overflow-hidden relative shadow-2xl">
            {/* Header */}
            <div className="p-6 border-b border-surfaceHighlight flex items-center justify-between bg-surface/30">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary/10 text-primary rounded-2xl border border-primary/20">
                        <Headphones size={24} />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white">AI English Tutor ({turns.length})</h2>
                        <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${connectionState === ConnectionState.CONNECTED ? 'bg-green-500 animate-pulse' : 'bg-zinc-500'}`} />
                            <span className="text-xs text-muted font-medium uppercase tracking-widest">
                                {connectionState}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 p-1 bg-black/20 rounded-xl border border-white/5">
                        <button
                            onClick={() => !isConnected && setMode('conversation')}
                            disabled={isConnected}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${mode === 'conversation'
                                ? 'bg-primary text-black shadow-lg shadow-primary/20'
                                : 'text-muted hover:text-white'
                                } ${isConnected ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            FREE TALK
                        </button>
                        <button
                            onClick={() => !isConnected && setMode('practice')}
                            disabled={isConnected}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${mode === 'practice'
                                ? 'bg-primary text-black shadow-lg shadow-primary/20'
                                : 'text-muted hover:text-white'
                                } ${isConnected ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            PRACTICE
                        </button>
                    </div>

                    {mode === 'practice' && (
                        <button
                            onClick={() => setShowTopics(!showTopics)}
                            className="p-2 text-muted hover:text-white transition-colors"
                            title={showTopics ? "Hide Topics" : "Show Topics"}
                        >
                            <MessageSquare size={18} className={showTopics ? 'text-primary' : ''} />
                        </button>
                    )}

                    <div className="h-6 w-px bg-white/10 mx-2 hidden md:block" />

                    {/* Search Bar - Responsive */}
                    <div className="relative group flex-1 md:flex-none md:w-auto">
                        <motion.div
                            animate={isSearching ? {
                                borderColor: ['rgba(59,130,246,0.1)', 'rgba(59,130,246,0.5)', 'rgba(59,130,246,0.1)'],
                            } : {}}
                            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                            className={`relative rounded-xl border border-white/5 bg-black/20 overflow-hidden transition-all focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20 w-full md:w-auto`}
                        >
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-primary transition-colors" size={14} />
                            <input
                                type="text"
                                placeholder="Search word..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleLookup(searchQuery)}
                                className="bg-transparent pl-9 pr-10 py-2 text-xs text-white placeholder:text-muted focus:outline-none w-full md:w-40 transition-all"
                            />

                            {/* Scanning Animation */}
                            <AnimatePresence>
                                {isSearching && (
                                    <>
                                        <motion.div
                                            initial={{ left: '-20%' }}
                                            animate={{ left: '120%' }}
                                            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                                            className="absolute top-0 bottom-0 w-[30%] bg-gradient-to-r from-transparent via-primary/10 to-transparent pointer-events-none"
                                        />
                                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                            <div className="relative flex items-center justify-center">
                                                <div className="absolute w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                                                <div className="w-1 h-1 bg-primary rounded-full animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                                            </div>
                                        </div>
                                    </>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    </div>
                </div>

            </div>

            {/* Practice Topics */}
            <AnimatePresence>
                {mode === 'practice' && showTopics && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.4, ease: [0.04, 0.62, 0.23, 0.98] }}
                        className="bg-primary/5 border-b border-surfaceHighlight overflow-hidden"
                    >
                        <div className="px-6 py-4 flex flex-wrap gap-2">
                            {TOPICS.map(topic => (
                                <button
                                    key={topic}
                                    onClick={() => !isConnected && setSelectedTopic(topic)}
                                    disabled={isConnected}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${selectedTopic === topic
                                        ? 'bg-primary border-primary text-black'
                                        : 'bg-surface border-surfaceHighlight text-muted hover:border-white/20 hover:text-white'
                                        } ${isConnected ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                    {topic}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Chat Area */}
            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide bg-gradient-to-b from-transparent to-black/20"
            >
                {turns.length === 0 && connectionState !== ConnectionState.CONNECTED && (
                    <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                        <div className="p-8 bg-primary/5 rounded-full border border-primary/10 mb-2">
                            <Mic size={48} className="text-primary opacity-50" />
                        </div>
                        <h3 className="text-2xl font-black text-white tracking-tight">Ready to speak?</h3>
                        <p className="text-muted max-w-xs mx-auto text-sm leading-relaxed">
                            Tap the button below to start a live session with Lingua. Your personal pronunciation coach.
                        </p>
                    </div>
                )}

                {turns.map((turn) => (
                    <div key={turn.id} className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] rounded-[1.25rem] px-5 py-3 shadow-xl ${turn.role === 'user'
                            ? 'bg-primary text-black rounded-tr-none font-medium'
                            : 'bg-surfaceHighlight/50 border border-white/5 text-white rounded-tl-none font-medium backdrop-blur-md'
                            }`}>
                            <div className="text-sm leading-relaxed overflow-hidden">
                                {turn.text.split(' ').map((word, i) => {
                                    const clean = word.replace(/[.,!?;:]/g, '').toLowerCase().trim();
                                    const isSearchingThis = searchingWord === clean;
                                    return (
                                        <span
                                            key={i}
                                            onClick={() => handleLookup(word)}
                                            className={`cursor-pointer transition-all inline-block mr-1 ${isSearchingThis
                                                ? 'text-primary animate-pulse blur-[0.5px]'
                                                : 'hover:text-primary hover:underline underline-offset-4 decoration-primary/50'}`}
                                        >
                                            {word}
                                        </span>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                ))}

                {/* Live Transcripts */}
                <AnimatePresence>
                    {liveUserText && (
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 0.7, x: 0 }}
                            className="flex justify-end"
                        >
                            <div className="max-w-[85%] bg-primary/80 text-black rounded-[1.25rem] rounded-tr-none px-5 py-3 shadow-inner">
                                <p className="text-sm italic font-bold">{liveUserText}...</p>
                            </div>
                        </motion.div>
                    )}
                    {liveModelText && (
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 0.7, x: 0 }}
                            className="flex justify-start"
                        >
                            <div className="max-w-[85%] bg-white/10 text-white border border-white/5 rounded-[1.25rem] rounded-tl-none px-5 py-3 backdrop-blur-sm">
                                <p className="text-sm italic font-medium">{liveModelText}...</p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Bottom Controls */}
            <div className="p-8 pt-4">
                <div className="bg-surfaceHighlight/30 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">

                    {/* Visualizers */}
                    <div className="flex items-center gap-8">
                        <div className="flex flex-col items-center gap-2">
                            <span className="text-[10px] uppercase font-black text-primary/60 tracking-[0.2em]">You</span>
                            <AudioVisualizer isActive={connectionState === ConnectionState.CONNECTED} analyser={userAnalyserRef.current} color="bg-primary shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
                        </div>
                        <div className="h-10 w-px bg-white/10 hidden md:block" />
                        <div className="flex flex-col items-center gap-2">
                            <span className="text-[10px] uppercase font-black text-purple-500/60 tracking-[0.2em]">Tutor</span>
                            <AudioVisualizer isActive={connectionState === ConnectionState.CONNECTED} analyser={modelAnalyserRef.current} color="bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.5)]" />
                        </div>
                    </div>

                    {/* Action Button */}
                    <div className="w-full md:w-auto">
                        {connectionState === ConnectionState.CONNECTED ? (
                            <Button
                                onClick={stopLesson}
                                variant="outline"
                                className="w-full md:w-auto h-16 px-10 rounded-2xl gap-3 text-xl font-black uppercase tracking-tighter border-red-500/50 text-red-500 hover:bg-red-500/10 shadow-2xl shadow-red-500/10 active:scale-95 animate-pulse"
                            >
                                <MicOff size={24} />
                                END SESSION
                            </Button>
                        ) : connectionState === ConnectionState.CONNECTING ? (
                            <Button
                                disabled
                                className="w-full md:w-auto h-16 px-10 rounded-2xl gap-3 text-xl font-black uppercase tracking-tighter shadow-2xl transition-all opacity-50 grayscale cursor-wait"
                            >
                                <RotateCcw className="animate-spin" size={24} />
                                SYNCING...
                            </Button>
                        ) : turns.length > 0 ? (
                            <div className="flex flex-col sm:flex-row gap-3">
                                <Button
                                    onClick={stopLesson}
                                    variant="outline"
                                    className="w-full md:w-auto h-16 px-10 rounded-2xl gap-3 text-xl font-black uppercase tracking-tighter border-primary/50 text-primary hover:bg-primary/10 shadow-2xl active:scale-95"
                                >
                                    <RotateCcw size={24} />
                                    FINISH & SAVE
                                </Button>
                                <Button
                                    onClick={connectToGemini}
                                    className="w-full md:w-auto h-16 px-10 rounded-2xl gap-3 text-xl font-black uppercase tracking-tighter shadow-2xl active:scale-95"
                                >
                                    <Mic size={24} />
                                    NEW LESSON
                                </Button>
                            </div>
                        ) : (
                            <Button
                                onClick={connectToGemini}
                                className="w-full md:w-auto h-16 px-10 rounded-2xl gap-3 text-xl font-black uppercase tracking-tighter shadow-2xl transition-all active:scale-95 hover:shadow-primary/30"
                            >
                                <Mic size={24} />
                                START LESSON
                            </Button>
                        )}
                    </div>
                </div>

                {errorMsg && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-4 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm font-bold flex items-center justify-center gap-2"
                    >
                        <X size={16} />
                        {errorMsg}
                    </motion.div>
                )}
            </div>

            {/* Lookup Modal */}
            {/* Lookup Modal */}
            <Portal>
                <AnimatePresence>
                    {lookupResult && (
                        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-6 bg-black/60 backdrop-blur-md">
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="absolute inset-0"
                                onClick={() => setLookupResult(null)}
                            />
                            <div className="relative z-10 w-full max-w-sm pointer-events-auto">
                                <VocabularyLookupView
                                    data={lookupResult}
                                    onClose={() => setLookupResult(null)}
                                    onSave={handleSaveLookup}
                                />
                            </div>
                        </div>
                    )}
                </AnimatePresence>
            </Portal>
        </div>
    );
};
