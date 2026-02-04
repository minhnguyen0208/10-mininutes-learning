import React, { useState, useRef } from 'react';
import {
    ArrowLeft,
    Play,
    Volume2,
    BookOpen,
    Sparkles,
    Quote,
    AudioLines,
    Pause,
    ChevronRight,
    Search,
    Clock,
    Zap,
    X,
    Maximize2,
    Mic,
    Bookmark,
    Minus,
    Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { DailyLesson, VocabItem, VocabularyLookup } from '../types';
import { SpeechService } from '../services/speechService';
import { getDailyLesson, lookupVocabulary, saveToLibrary } from '../services/apiService';
import { Button } from './ui/Button';
import { ToastProps } from './ui/Toast';
import { Portal } from './ui/Portal';
import VocabularyLookupView from './VocabularyLookupView';
import { Loader2 } from 'lucide-react';

const ScriptModal: React.FC<{
    text: string;
    translationText?: string;
    currentCharIndex: number;
    isOpen: boolean;
    onClose: () => void;
    isPlaying: boolean;
    isPaused: boolean;
    onTogglePlay: () => void;
    onStop: () => void;
    onPlayVocab: (text: string) => void;
    playbackSpeed: number;
    onSpeedChange: (speed: number) => void;
    onPlaySentence: (text: string) => void;
    onSaveVocab: (word: string, definition: string, phonetic?: string, example?: string, image?: string) => Promise<void>;
    hasStartedSession: boolean;
    vocabList: VocabItem[];
}> = ({ text, translationText, currentCharIndex, isOpen, onClose, isPlaying, isPaused, onTogglePlay, onStop, onPlayVocab, playbackSpeed, onSpeedChange, onPlaySentence, onSaveVocab, hasStartedSession, vocabList }) => {
    const scrollRef = React.useRef<HTMLDivElement>(null);
    const activeWordRef = React.useRef<HTMLSpanElement>(null);
    const lastWordIndexRef = React.useRef<number>(-1);
    const [hoveredSentenceIndex, setHoveredSentenceIndex] = useState<number | null>(null);

    // Word-level vocabulary tooltip state
    const [hoveredWord, setHoveredWord] = useState<{ word: string; x: number; y: number; isOpen: boolean; isTarget: boolean; targetData?: VocabItem } | null>(null);
    const [vocabularyData, setVocabularyData] = useState<Record<string, VocabularyLookup>>({});
    const [isLoadingVocab, setIsLoadingVocab] = useState(false);
    const [highlightedWordIndex, setHighlightedWordIndex] = useState<number | null>(null);

    // Group text into sentences and then words
    const sentences = React.useMemo(() => {
        const result: { words: { text: string; start: number; end: number; globalIndex: number }[]; translation?: string }[] = [];
        const sentenceParts = text.match(/[^.!?]+[.!?]+|\s*[^.!?]+$/g) || [text];
        const translationParts = translationText ? (translationText.match(/[^.!?]+[.!?]+|\s*[^.!?]+$/g) || [translationText]) : [];

        let currentPos = 0;
        let globalWordIndex = 0;

        sentenceParts.forEach((s, sIdx) => {
            const words: { text: string; start: number; end: number; globalIndex: number }[] = [];
            const parts = s.split(/(\s+)/);
            parts.forEach(part => {
                if (part.length > 0) {
                    words.push({
                        text: part,
                        start: currentPos,
                        end: currentPos + part.length,
                        globalIndex: globalWordIndex++
                    });
                }
                currentPos += part.length;
            });
            result.push({
                words,
                translation: translationParts[sIdx]?.trim()
            });
        });
        return result;
    }, [text, translationText]);

    // Flatten for easy index finding
    const allWords = React.useMemo(() => sentences.flatMap(s => s.words), [sentences]);

    // Current indices
    const activeWordIndex = React.useMemo(() => {
        // Find the index - improve by being more precise with ranges
        return allWords.findIndex(w => currentCharIndex >= w.start && currentCharIndex < w.end);
    }, [currentCharIndex, allWords]);

    const activeSentenceIndex = React.useMemo(() => {
        return sentences.findIndex(s => s.words.some(w => w.globalIndex === activeWordIndex));
    }, [activeWordIndex, sentences]);

    React.useEffect(() => {
        if (activeWordIndex !== -1 && activeWordIndex !== lastWordIndexRef.current) {
            lastWordIndexRef.current = activeWordIndex;
            if (activeWordRef.current && scrollRef.current) {
                // Determine if we need to scroll (only if not visible or significantly off-center)
                activeWordRef.current.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center'
                });
            }
        }
    }, [activeWordIndex]);

    // Word hover handler - sets state for highlighting only
    const handleWordHover = (index: number | null) => {
        setHighlightedWordIndex(index);
    };

    // Word click handler - opens the tooltip (local or AI)
    const handleWordClick = (e: React.MouseEvent<HTMLSpanElement>, word: string) => {
        e.stopPropagation();
        const cleanWord = word.trim().toLowerCase().replace(/[.,!?;:'"()]/g, '');
        if (!cleanWord || cleanWord.length < 2) return;

        const rect = e.currentTarget.getBoundingClientRect();

        // Find in local vocab list first
        const targetFound = vocabList.find(v => v.term.toLowerCase() === cleanWord);

        setHoveredWord({
            word: cleanWord,
            x: rect.left + rect.width / 2,
            y: rect.top,
            isOpen: true,
            isTarget: !!targetFound,
            targetData: targetFound
        });
    };

    // Manual AI lookup trigger
    const handleManualLookup = async () => {
        if (!hoveredWord || hoveredWord.isTarget || isLoadingVocab) return;

        setIsLoadingVocab(true);
        try {
            const data = await lookupVocabulary(hoveredWord.word);
            setVocabularyData(prev => ({ ...prev, [hoveredWord.word]: data }));
        } catch (err) {
            console.error('Vocab lookup failed:', err);
        } finally {
            setIsLoadingVocab(false);
        }
    };

    const closeTooltip = () => {
        setHoveredWord(null);
    };


    // Helper to get current sentence text
    const activeSentenceText = React.useMemo(() => {
        if (activeSentenceIndex === -1 || !sentences[activeSentenceIndex]) return "";
        return sentences[activeSentenceIndex].words.map(w => w.text).join("");
    }, [activeSentenceIndex, sentences]);

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    // ... Check existing wrapper props ...
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => hoveredWord ? closeTooltip() : onClose()}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-black/95 backdrop-blur-3xl"
                >
                    <motion.div
                        initial={{ scale: 0.95, y: 30 }}
                        animate={{ scale: 1, y: 0 }}
                        exit={{ scale: 0.95, y: 30 }}
                        onClick={(e) => {
                            e.stopPropagation();
                            if (hoveredWord) closeTooltip();
                        }}
                        className="bg-surface border border-surfaceHighlight w-full max-w-4xl h-[85vh] rounded-[2.5rem] overflow-hidden flex flex-col shadow-2xl relative"
                    >
                        {/* Modal Header */}
                        {/* ... existing header code ... */}
                        <div className="p-6 md:p-8 border-b border-surfaceHighlight flex items-center justify-between bg-surfaceHighlight/10">
                            <div className="flex items-center gap-4">
                                <div className={`p-3 bg-primary/20 text-primary rounded-2xl ${isPlaying && !isPaused ? 'animate-pulse' : ''}`}>
                                    <AudioLines size={24} />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-white tracking-tight">Narrative Session</h3>
                                    <p className="text-xs text-secondary font-medium tracking-wide">
                                        {isPlaying ? (isPaused ? 'Session Paused' : 'Speak Narrative') : (hasStartedSession ? 'Session Paused' : 'Ready to Start')}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={onClose}
                                className="p-3 hover:bg-white/5 rounded-2xl text-muted hover:text-white transition-all"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        {/* Tooltip ... */}
                        {/* Body ... */}
                        {/* ... existing body code ... */}
                        <div
                            ref={scrollRef}
                            onClick={(e) => {
                                if (hoveredWord) {
                                    e.stopPropagation();
                                    closeTooltip();
                                }
                            }}
                            onScroll={() => hoveredWord && closeTooltip()}
                            className="flex-1 overflow-y-auto p-10 md:p-14 space-y-8 scroll-smooth"
                        >
                            {/* ... sentences rendering ... */}
                            <div className="text-2xl md:text-3xl leading-[2] text-zinc-600 font-medium transition-colors duration-700">
                                {sentences.map((sentence, sIdx) => {
                                    // ... existing loop ...
                                    const isCurrentSentence = sIdx === activeSentenceIndex;
                                    const isHovered = sIdx === hoveredSentenceIndex;

                                    return (
                                        <div key={sIdx} className="inline relative">
                                            {/* ... */}
                                            <motion.span
                                                onHoverStart={() => setHoveredSentenceIndex(sIdx)}
                                                onHoverEnd={() => setHoveredSentenceIndex(null)}
                                                animate={{
                                                    color: isCurrentSentence ? 'rgb(255 255 255 / 1)' : 'rgb(63 63 70 / 1)',
                                                    backgroundColor: isCurrentSentence || isHovered ? 'rgb(255 255 255 / 0.05)' : 'transparent',
                                                }}
                                                className={`inline-block rounded-xl px-2 py-1 transition-all duration-500 mr-2 cursor-help ${isCurrentSentence ? 'ring-1 ring-white/10' : ''
                                                    }`}
                                            >
                                                {sentence.words.map((wordObj) => {
                                                    const isActive = wordObj.globalIndex === activeWordIndex;
                                                    const isPast = activeWordIndex > wordObj.globalIndex;

                                                    return (
                                                        <span
                                                            key={wordObj.globalIndex}
                                                            ref={isActive ? activeWordRef : null}
                                                            className="relative inline-block cursor-pointer"
                                                            onMouseEnter={() => handleWordHover(wordObj.globalIndex)}
                                                            onClick={(e) => handleWordClick(e, wordObj.text)}
                                                            onMouseLeave={() => handleWordHover(null)}
                                                        >
                                                            {(isActive || (highlightedWordIndex === wordObj.globalIndex)) && (
                                                                <motion.div
                                                                    layoutId={isActive ? "activePill" : "hoverPill"}
                                                                    initial={!isActive ? { opacity: 0 } : undefined}
                                                                    animate={{ opacity: 1 }}
                                                                    transition={{
                                                                        type: "spring",
                                                                        bounce: 0.2,
                                                                        duration: 0.4
                                                                    }}
                                                                    className={`absolute inset-[1px] rounded-lg z-0 ${isActive
                                                                        ? 'bg-primary shadow-[0_0_30px_rgba(59,130,246,0.7)]'
                                                                        : 'bg-primary/40 shadow-[0_0_15px_rgba(59,130,246,0.4)]'
                                                                        }`}
                                                                />
                                                            )}
                                                            <span className={`relative z-10 px-1 transition-colors duration-300 ${isActive ? 'text-white' : isPast ? 'text-white/60' : ''
                                                                }`}>
                                                                {wordObj.text}
                                                            </span>
                                                        </span>
                                                    );
                                                })}
                                            </motion.span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Modal Footer - Controls */}
                        <div className="p-8 md:p-10 border-t border-surfaceHighlight bg-surfaceHighlight/5 flex flex-col md:flex-row items-center justify-center gap-4">
                            {/* Speed Control */}
                            <div className="flex items-center bg-surfaceHighlight/30 rounded-[1.25rem] p-1">
                                <button
                                    onClick={() => {
                                        const speeds = [0.25, 0.4, 0.5, 0.75, 1.0, 1.25, 1.5];
                                        const currentIndex = speeds.indexOf(playbackSpeed);
                                        const prevSpeed = speeds[Math.max(0, currentIndex - 1)];
                                        onSpeedChange(prevSpeed);
                                    }}
                                    className="w-12 h-14 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 rounded-xl transition-all"
                                    disabled={playbackSpeed <= 0.25}
                                >
                                    <Minus size={18} />
                                </button>
                                <div className="w-16 flex flex-col items-center justify-center">
                                    <Zap size={14} className="text-primary mb-1" />
                                    <span className="text-sm font-bold text-white">{playbackSpeed}x</span>
                                </div>
                                <button
                                    onClick={() => {
                                        const speeds = [0.25, 0.4, 0.5, 0.75, 1.0, 1.25, 1.5];
                                        const currentIndex = speeds.indexOf(playbackSpeed);
                                        const nextSpeed = speeds[Math.min(speeds.length - 1, currentIndex + 1)];
                                        onSpeedChange(nextSpeed);
                                    }}
                                    className="w-12 h-14 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 rounded-xl transition-all"
                                    disabled={playbackSpeed >= 1.5}
                                >
                                    <Plus size={18} />
                                </button>
                            </div>

                            <Button
                                onClick={onTogglePlay}
                                className={`gap-4 h-16 px-10 rounded-[1.25rem] shadow-2xl transition-all ${isPaused || !isPlaying ? 'bg-primary text-black' : 'bg-surfaceHighlight text-white'
                                    }`}
                            >
                                {isPlaying && !isPaused ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" />}
                                <span className="font-black text-xl uppercase">
                                    {(isPlaying || hasStartedSession) ? (isPaused || !isPlaying ? 'Resume' : 'Pause') : 'Start Session'}
                                </span>
                            </Button>

                            {/* Shadowing / Replay Control */}
                            <button
                                onClick={() => activeSentenceText && onPlaySentence(activeSentenceText)}
                                disabled={!activeSentenceText}
                                className="h-16 px-6 rounded-[1.25rem] bg-surfaceHighlight/30 text-zinc-400 font-bold hover:text-white hover:bg-surfaceHighlight/50 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                title="Replay current sentence (Shadowing)"
                            >
                                <motion.div
                                    whileTap={{ rotate: -45 }}
                                >
                                    <Clock size={20} />
                                </motion.div>
                                Replay
                            </button>

                            {isPlaying && (
                                <Button
                                    onClick={onStop}
                                    variant="outline"
                                    className="h-16 px-8 rounded-[1.25rem] border-white/10 text-muted hover:text-white hover:bg-white/5"
                                >
                                    Stop
                                </Button>
                            )}
                        </div>
                    </motion.div>
                </motion.div>
            )}

            <Portal>
                <AnimatePresence>
                    {hoveredWord?.isOpen && (
                        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 pointer-events-none">
                            <div className="absolute inset-0 pointer-events-auto" onClick={closeTooltip} />

                            <motion.div
                                initial={{ opacity: 0, scale: 0.9, y: 10 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.9, y: 10 }}
                                className="relative pointer-events-auto shadow-2xl rounded-[1.5rem] bg-surface/95 backdrop-blur-2xl border border-white/10 w-72 overflow-hidden flex flex-col"
                                style={{
                                    position: 'absolute',
                                    left: Math.min(Math.max(hoveredWord.x - 144, 20), window.innerWidth - 308),
                                    top: Math.min(Math.max(hoveredWord.y + 30, 20), window.innerHeight - 350)
                                }}
                            >
                                {/* Compact Tooltip Header */}
                                <div className="p-4 border-b border-white/5 bg-white/5">
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex flex-col">
                                            <h4 className="text-lg font-bold text-white capitalize leading-tight">{hoveredWord.word}</h4>
                                            {hoveredWord.isTarget && (
                                                <span className="text-[9px] text-primary font-black uppercase tracking-widest flex items-center gap-1.5">
                                                    <Sparkles size={8} fill="currentColor" />
                                                    Target Vocab
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex gap-1.5">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onPlayVocab(hoveredWord.word);
                                                }}
                                                className="p-1.5 bg-primary/10 text-primary rounded-lg hover:bg-primary hover:text-black transition-all"
                                            >
                                                <Volume2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Compact Tooltip Body */}
                                <div className="p-4 space-y-3">
                                    {(hoveredWord.isTarget || vocabularyData[hoveredWord.word]) ? (
                                        <>
                                            <div className="space-y-1">
                                                <p className="text-[11px] text-zinc-300 leading-relaxed font-medium">
                                                    {hoveredWord.isTarget
                                                        ? hoveredWord.targetData?.definition
                                                        : vocabularyData[hoveredWord.word]?.definition}
                                                </p>
                                                {!hoveredWord.isTarget && vocabularyData[hoveredWord.word]?.phonetic && (
                                                    <span className="text-[9px] text-zinc-500 font-mono">
                                                        [{vocabularyData[hoveredWord.word].phonetic}]
                                                    </span>
                                                )}
                                            </div>

                                            {(hoveredWord.targetData?.phrase || vocabularyData[hoveredWord.word]?.example) && (
                                                <div className="p-2.5 bg-primary/5 rounded-xl border border-primary/10">
                                                    <p className="text-[10px] text-white/80 italic font-medium">
                                                        "{hoveredWord.isTarget
                                                            ? hoveredWord.targetData?.phrase
                                                            : vocabularyData[hoveredWord.word]?.example}"
                                                    </p>
                                                </div>
                                            )}

                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (hoveredWord.isTarget) {
                                                        onSaveVocab(
                                                            hoveredWord.targetData?.term || "",
                                                            hoveredWord.targetData?.definition || "",
                                                            undefined,
                                                            hoveredWord.targetData?.phrase,
                                                            undefined
                                                        );
                                                    } else {
                                                        const v = vocabularyData[hoveredWord.word];
                                                        onSaveVocab(v.word, v.definition, v.phonetic, v.example, v.image_data);
                                                    }
                                                    closeTooltip();
                                                }}
                                                className="w-full h-8 bg-primary text-black font-black uppercase tracking-tighter rounded-lg flex items-center justify-center gap-1.5 hover:shadow-[0_0_15px_rgba(59,130,246,0.3)] transition-all active:scale-95 text-[9px]"
                                            >
                                                <Bookmark size={12} fill="currentColor" />
                                                Save
                                            </button>
                                        </>
                                    ) : (
                                        <div className="py-2 flex flex-col gap-3">
                                            {isLoadingVocab ? (
                                                <div className="flex items-center justify-center gap-3 py-2 text-zinc-400">
                                                    <Loader2 className="animate-spin text-primary" size={16} />
                                                    <span className="text-[10px] font-bold uppercase tracking-widest">Generating Analysis...</span>
                                                </div>
                                            ) : (
                                                <>
                                                    <p className="text-[10px] text-zinc-500 font-medium leading-relaxed">
                                                        This word is not in the target list. Would you like an AI analysis?
                                                    </p>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleManualLookup();
                                                        }}
                                                        className="w-full h-9 bg-surfaceHighlight hover:bg-white/10 text-white font-bold uppercase tracking-widest rounded-lg flex items-center justify-center gap-2 border border-white/5 transition-all text-[9px]"
                                                    >
                                                        <Sparkles size={12} className="text-primary" />
                                                        Generate Analysis
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>
            </Portal>
        </AnimatePresence>
    );
};

interface DailyLessonViewProps {
    lesson: DailyLesson;
    onBack: () => void;
    onStartPractice: (topic: string, context: string) => void;
    onShowToast: (message: string, type?: ToastProps['type']) => void;
    userEmail: string;
}

export const DailyLessonView: React.FC<DailyLessonViewProps> = ({ lesson, onBack, onStartPractice, onShowToast, userEmail }) => {
    const [selectedVocab, setSelectedVocab] = useState<VocabItem | null>(null);
    const [isPlayingNarrative, setIsPlayingNarrative] = useState(false);
    const [hasStartedSession, setHasStartedSession] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentCharIndex, setCurrentCharIndex] = useState(0);

    // Clean text for speech and highlighting (strip markdown)
    const cleanText = React.useMemo(() => {
        return lesson.narrative_context
            .replace(/\*\*/g, '') // bold
            .replace(/\*/g, '')   // italic
            .split('\n')
            .map(line => line.trim()) // trim each line for speaker detection
            .join('\n')
            .trim();
    }, [lesson.narrative_context]);

    // Cleanup on unmount
    React.useEffect(() => {
        SpeechService.init();
        return () => {
            SpeechService.stop();
        };
    }, []);

    const [playbackSpeed, setPlaybackSpeed] = useState(1.0);

    // ... existing cleanup effect ...

    const handlePlayNarrative = () => {
        if (!hasStartedSession) setHasStartedSession(true);

        if (isPlayingNarrative) {
            if (isPaused) {
                SpeechService.resume();
                setIsPaused(false);
            } else {
                SpeechService.pause();
                setIsPaused(true);
            }
        } else {
            setIsPlayingNarrative(true);
            setIsPaused(false);

            // Resume logic:
            // If session started and we have an index, resume from there.
            // Otherwise start from 0.
            const resumeBaseIndex = hasStartedSession ? currentCharIndex : 0;
            const textToPlay = (resumeBaseIndex > 0 && resumeBaseIndex < cleanText.length)
                ? cleanText.slice(resumeBaseIndex)
                : cleanText;

            SpeechService.speak(
                textToPlay,
                () => {
                    setIsPlayingNarrative(false);
                    setIsPaused(false);
                    setHasStartedSession(false); // Reset on natural finish
                    setCurrentCharIndex(0);
                },
                playbackSpeed,
                (index) => setCurrentCharIndex(resumeBaseIndex + index)
            );
        }
    };

    // Stop audio without resetting state (for switching modes)
    const stopAudioOnly = () => {
        SpeechService.stop();
        setIsPlayingNarrative(false);
        setIsPaused(false);
    };

    const handleStopNarrative = () => {
        stopAudioOnly();
        setHasStartedSession(false);
        setCurrentCharIndex(0);
    };

    const handlePlayVocab = (text: string) => {
        SpeechService.speak(text);
    };

    const handlePlaySentence = (text: string) => {
        // Stop any current narrative without resetting position
        if (!hasStartedSession) setHasStartedSession(true);
        if (isPlayingNarrative) {
            stopAudioOnly();
        }
        // Play the specific sentence at current speed
        SpeechService.speak(text, undefined, playbackSpeed);
    };

    // ... handleStopNarrative ...

    const handleSaveVocab = async (word: string, definition: string, phonetic?: string, example?: string, image?: string) => {
        try {
            // Create a partial lesson structure for the saved item
            // We use the 'english' category for general vocab
            await saveToLibrary(userEmail, 'english', `Vocab: ${word}`, {
                topic: word,
                expert_tips: `Saved from Daily Lesson: ${lesson.topic}`,
                dialogue: [],
                flashcards: [{
                    term: word,
                    definition,
                    phonetic: phonetic || '',
                    example: example || '',
                    imageUrl: image
                }]
            });
            onShowToast(`Saved "${word}" to Library`, 'success');
        } catch (error) {
            console.error("Failed to save vocab:", error);
            onShowToast(`Failed to save "${word}"`, 'error');
        }
    };

    return (
        <div className="space-y-6">
            {/* Script Modal */}
            <ScriptModal
                text={cleanText}
                translationText={lesson.narrative_context_vi}
                currentCharIndex={currentCharIndex}
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                isPlaying={isPlayingNarrative}
                isPaused={isPaused}
                onTogglePlay={handlePlayNarrative}
                onStop={handleStopNarrative}
                onPlayVocab={handlePlayVocab}
                playbackSpeed={playbackSpeed}
                onSpeedChange={setPlaybackSpeed}
                onPlaySentence={handlePlaySentence}
                onSaveVocab={handleSaveVocab}
                hasStartedSession={hasStartedSession}
                vocabList={lesson.vocab_list}
            />

            {/* Header / Navigation */}
            <div className="flex items-center justify-between">
                <button
                    onClick={() => {
                        SpeechService.stop();
                        onBack();
                    }}
                    className="flex items-center gap-2 text-muted hover:text-white transition-colors group"
                >
                    <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
                    Back to Todo
                </button>
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-zinc-500 bg-surfaceHighlight/30 px-3 py-1 rounded-full border border-white/5">
                    <Clock size={12} />
                    {new Date(lesson.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </div>
            </div>

            {/* Topic & Narrative Card */}
            <div className="bg-surface/50 backdrop-blur-xl border border-surfaceHighlight rounded-3xl p-8 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                    <AudioLines size={120} />
                </div>

                <button
                    onClick={() => setIsModalOpen(true)}
                    className="absolute top-6 right-6 p-2 bg-white/5 hover:bg-white/10 text-muted hover:text-white rounded-xl transition-all opacity-0 group-hover:opacity-100 flex items-center gap-2 text-xs font-bold"
                >
                    <Maximize2 size={16} />
                    Full Screen
                </button>

                <div className="relative z-10 space-y-6">
                    <div className="space-y-2">
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">Daily Focus</span>
                        <h2 className="text-3xl font-extrabold text-white leading-tight">{lesson.topic}</h2>
                    </div>

                    <div className="flex flex-col md:flex-row gap-6 md:items-center bg-black/20 rounded-2xl p-6 border border-white/5 cursor-pointer hover:bg-black/30 transition-colors"
                        onClick={() => setIsModalOpen(true)}>
                        <div className="flex-1 space-y-3">
                            <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                <Sparkles size={16} className="text-yellow-500" />
                                Narrative Context
                            </h3>
                            <p className="text-sm text-muted leading-relaxed line-clamp-2">
                                {cleanText}
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <Button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handlePlayNarrative();
                                    if (!isModalOpen && !isPlayingNarrative) setIsModalOpen(true);
                                }}
                                className={`gap-3 h-14 px-8 rounded-xl shadow-xl transition-all ${isPlayingNarrative
                                    ? (isPaused ? 'bg-primary text-black' : 'bg-surfaceHighlight text-white border-white/10')
                                    : 'bg-primary text-black'
                                    }`}
                            >
                                {isPlayingNarrative && !isPaused ? <Pause size={20} /> : <Play size={20} />}
                                <span className="font-bold">
                                    {(isPlayingNarrative || hasStartedSession) ? (isPaused || !isPlayingNarrative ? 'Resume Audio' : 'Pause Audio') : 'Play 3min Script'}
                                </span>
                            </Button>

                            <Button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onStartPractice(lesson.topic, `Today's lesson is about ${lesson.topic}. I've just learned these vocabulary words: ${lesson.vocab_list.map(v => v.term).join(', ')}. And we focused on the grammar: ${lesson.grammar_point?.point}. Let's practice using them in a conversation!`);
                                }}
                                className="gap-3 h-14 px-8 rounded-xl shadow-xl bg-purple-500 hover:bg-purple-600 text-white transition-all"
                            >
                                <Mic size={20} />
                                <span className="font-bold">Practice Speaking</span>
                            </Button>

                            {isPlayingNarrative && (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleStopNarrative();
                                    }}
                                    className="p-4 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl hover:bg-red-500/20 transition-all"
                                >
                                    Stop
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Grammar Section */}
            {lesson.grammar_point && (
                <div className="bg-purple-500/10 border border-purple-500/20 rounded-3xl p-8 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                        <BookOpen size={120} className="text-purple-500" />
                    </div>
                    <div className="relative z-10 space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-500/20 text-purple-400 rounded-lg">
                                <Sparkles size={20} />
                            </div>
                            <h3 className="text-xl font-bold text-white tracking-tight">Grammar Focus: {lesson.grammar_point.point}</h3>
                        </div>
                        <div className="p-5 bg-black/20 rounded-2xl border border-white/5">
                            <p className="text-sm text-zinc-300 leading-relaxed italic">
                                {lesson.grammar_point.explanation}
                            </p>
                        </div>
                        <div className="grid md:grid-cols-2 gap-4 pt-2">
                            {lesson.grammar_point.examples.map((ex, i) => (
                                <div key={i} className="p-4 bg-surfaceHighlight/30 rounded-xl border border-white/5 flex items-start gap-3">
                                    <div className="w-6 h-6 rounded-full bg-purple-500/20 flex items-center justify-center text-[10px] font-bold text-purple-400 mt-0.5">
                                        {i + 1}
                                    </div>
                                    <p className="text-sm text-white font-medium italic">"{ex}"</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <div className="grid lg:grid-cols-2 gap-8">
                {/* Vocab List */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between px-2">
                        <h3 className="font-bold text-white text-lg flex items-center gap-2">
                            <BookOpen size={20} className="text-primary" />
                            Target Vocabulary
                        </h3>
                        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{lesson.vocab_list.length} Terms</span>
                    </div>

                    <div className="space-y-2.5">
                        {lesson.vocab_list.map((vocab, index) => (
                            <motion.div
                                key={vocab.term}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.05 }}
                                onClick={() => setSelectedVocab(vocab)}
                                role="button"
                                tabIndex={0}
                                className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all group cursor-pointer ${selectedVocab?.term === vocab.term
                                    ? 'bg-primary/10 border-primary/30 text-white'
                                    : 'bg-surfaceHighlight/20 border-white/5 text-muted hover:border-white/10 hover:bg-surfaceHighlight/30'
                                    }`}
                            >
                                <div className="flex items-center gap-4">
                                    <span className="text-[10px] font-mono text-zinc-600 group-hover:text-primary transition-colors">0{index + 1}</span>
                                    <span className="font-bold tracking-tight">{vocab.term}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handlePlayVocab(vocab.term);
                                        }}
                                        className="p-1.5 hover:bg-primary/10 rounded-lg text-zinc-500 hover:text-primary transition-colors"
                                    >
                                        <Volume2 size={16} />
                                    </button>
                                    <ChevronRight size={18} className={`transition-transform ${selectedVocab?.term === vocab.term ? 'rotate-90 text-primary' : 'text-zinc-700'}`} />
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>

                {/* Vocab Detail / Drill-down */}
                <div className="lg:sticky lg:top-8 h-fit">
                    <AnimatePresence mode="wait">
                        {selectedVocab ? (
                            <motion.div
                                key={selectedVocab.term}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className="bg-surfaceHighlight/30 border border-white/10 rounded-3xl p-8 space-y-8 shadow-2xl relative overflow-hidden"
                            >
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-purple-500" />

                                <div className="space-y-4">
                                    <div className="flex justify-between items-start">
                                        <h2 className="text-3xl font-black text-white tracking-tighter">{selectedVocab.term}</h2>
                                        <button
                                            onClick={() => handlePlayVocab(selectedVocab.term)}
                                            className="p-3 bg-primary/10 text-primary rounded-xl hover:bg-primary hover:text-black transition-all shadow-lg"
                                        >
                                            <Volume2 size={24} />
                                        </button>
                                    </div>
                                    <div className="p-4 bg-black/20 rounded-2xl border border-white/5">
                                        <p className="text-sm text-zinc-400 font-medium italic leading-relaxed">
                                            {selectedVocab.definition}
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500 flex items-center gap-2">
                                        <Quote size={12} className="text-primary" />
                                        Practical Usage
                                    </h4>
                                    <div className="space-y-4">
                                        <div className="p-5 bg-primary/5 rounded-2xl border-l-4 border-primary space-y-3 relative group">
                                            <p className="text-white text-lg font-bold leading-tight group-hover:text-primary/90 transition-colors">
                                                {selectedVocab.phrase}
                                            </p>
                                            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                                                <p className="text-xs text-zinc-500 italic flex-1">
                                                    "{selectedVocab.phrase_vi}"
                                                </p>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleSaveVocab(selectedVocab.term, selectedVocab.definition, undefined, selectedVocab.phrase, undefined);
                                                    }}
                                                    className="p-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-black transition-colors"
                                                    title="Save to Vocabulary"
                                                >
                                                    <Bookmark size={14} />
                                                </button>
                                            </div>
                                            <button
                                                onClick={() => handlePlayVocab(selectedVocab.phrase)}
                                                className="absolute bottom-4 right-4 p-2 text-zinc-600 hover:text-primary transition-colors"
                                            >
                                                <Volume2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-white/5 flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                                        <Zap size={14} />
                                    </div>
                                    <p className="text-[10px] text-muted font-bold tracking-wider uppercase">Master this term to boost retention</p>
                                </div>
                            </motion.div>
                        ) : (
                            <div className="h-[400px] bg-surfaceHighlight/10 border border-white/5 border-dashed rounded-3xl flex flex-col items-center justify-center text-center p-10 space-y-4">
                                <div className="w-16 h-16 bg-surfaceHighlight/30 rounded-2xl flex items-center justify-center text-zinc-600">
                                    <Search size={32} />
                                </div>
                                <div className="space-y-2">
                                    <h4 className="font-bold text-white tracking-tight">Select a term to start</h4>
                                    <p className="text-xs text-muted max-w-[200px]">Click any of the 10 vocabulary words to see definitions and phrases.</p>
                                </div>
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};
