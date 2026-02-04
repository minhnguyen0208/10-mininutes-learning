import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Volume2, Sparkles, Zap } from 'lucide-react';
import { Flashcard } from '../types';
import { generateImage } from '../services/apiService';
import { SpeechService } from '../services/speechService';

interface FlashcardItemProps {
    card: Flashcard;
    idx: number;
    playbackRate?: number;
}

export const FlashcardItem: React.FC<FlashcardItemProps> = ({ card, idx, playbackRate = 0.9 }) => {
    const [image, setImage] = useState<string | null>(card.imageUrl || null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isSpeakingExample, setIsSpeakingExample] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);

    const handlePlayAudio = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsSpeaking(true);
        SpeechService.speak(card.term, () => setIsSpeaking(false), playbackRate);
    };

    const handlePlayExample = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsSpeakingExample(true);
        SpeechService.speak(card.example, () => setIsSpeakingExample(false), playbackRate, undefined, 'male');
    };

    const fetchImage = async () => {
        if (loading) return;
        setLoading(true);
        setError(false);
        try {
            const prompt = `${card.term}: ${card.definition}`;
            const data = await generateImage(prompt);
            if (data) {
                setImage(data);
            } else {
                setError(true);
            }
        } catch (e) {
            console.error('Failed to generate image for', card.term, e);
            setError(true);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let isCancelled = false;
        if (!image && !loading && !error) {
            const timeoutId = setTimeout(() => {
                if (!isCancelled) {
                    fetchImage();
                }
            }, 500 + (idx * 400));
            return () => {
                isCancelled = true;
                clearTimeout(timeoutId);
            };
        }
    }, [card.term, card.definition, image, loading, error, idx]);

    const getPlaceholder = () => {
        const colors = [
            'from-blue-500/20 to-purple-500/20',
            'from-emerald-500/20 to-teal-500/20',
            'from-orange-500/20 to-pink-500/20',
            'from-indigo-500/20 to-blue-500/20'
        ];
        const color = colors[idx % colors.length];

        return (
            <div className={`w-full h-full bg-gradient-to-br ${color} flex flex-col items-center justify-center relative group`}>
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10 mix-blend-overlay" />
                <motion.div
                    initial={{ rotate: 0 }}
                    animate={{ rotate: 360 }}
                    transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                    className="w-32 h-32 border-2 border-white/5 rounded-full absolute -top-10 -right-10 flex items-center justify-center"
                />

                <div className="z-10 flex flex-col items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                        <span className="text-3xl font-black text-white/40">{card.term[0].toUpperCase()}</span>
                    </div>
                </div>

                {error && (
                    <motion.button
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        onClick={(e) => { e.stopPropagation(); fetchImage(); }}
                        className="absolute bottom-4 z-20 bg-surface/80 backdrop-blur-sm border border-white/10 px-4 py-1.5 rounded-full text-[10px] font-bold text-white/50 hover:text-primary hover:border-primary/30 transition-all flex items-center gap-2"
                    >
                        <Zap size={12} />
                        RETRY
                    </motion.button>
                )}
            </div>
        );
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="group bg-surface border border-surfaceHighlight p-5 rounded-3xl hover:border-primary/50 transition-all hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] relative overflow-hidden flex flex-col h-full"
        >
            <div className="absolute -right-4 -top-4 w-20 h-20 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-colors" />

            <div className="relative aspect-[4/3] mb-6 rounded-2xl overflow-hidden bg-[#0d1117] border border-white/5 flex items-center justify-center group/img shadow-inner">
                {loading ? (
                    <div className="flex flex-col items-center gap-4">
                        <div className="relative">
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                                className="w-12 h-12 rounded-full border-t-2 border-r-2 border-primary"
                            />
                        </div>
                        <span className="text-[10px] text-primary font-black uppercase tracking-[0.3em] animate-pulse">Dreaming...</span>
                    </div>
                ) : image ? (
                    <motion.img
                        initial={{ opacity: 0, scale: 1.1 }}
                        animate={{ opacity: 1, scale: 1 }}
                        src={image}
                        alt={card.term}
                        onError={() => {
                            setImage(null);
                            setError(true);
                        }}
                        className="w-full h-full object-cover transition-transform duration-1000 group-hover/img:scale-110"
                    />
                ) : getPlaceholder()}
            </div>

            <div className="flex justify-between items-start mb-4">
                <h4 className="text-xl font-bold text-white group-hover:text-primary transition-colors tracking-tight">{card.term}</h4>
                <div className="flex gap-2">
                    <button
                        onClick={handlePlayAudio}
                        className={`p-2 rounded-xl transition-all ${isSpeaking
                            ? 'bg-primary/30 text-primary shadow-[0_0_15px_rgba(var(--primary-rgb),0.3)]'
                            : 'bg-surfaceHighlight/50 hover:bg-primary/20 text-muted hover:text-primary'
                            }`}
                    >
                        <Volume2 size={18} className={isSpeaking ? "animate-pulse" : ""} />
                    </button>
                </div>
            </div>

            <div className="flex items-center gap-2 mb-4">
                <span className="text-[10px] font-black text-muted uppercase tracking-widest bg-zinc-800/80 px-2 py-0.5 rounded border border-white/5">
                    [{card.phonetic}]
                </span>
                <div className="h-px flex-1 bg-white/5" />
            </div>

            <div className="relative mb-6 cursor-pointer group/def" onClick={() => setIsExpanded(!isExpanded)}>
                <motion.p
                    layout
                    initial={false}
                    animate={{ height: isExpanded ? "auto" : "4.5rem" }}
                    className={`text-sm font-medium text-zinc-300 leading-relaxed italic overflow-hidden transition-colors group-hover/def:text-white ${!isExpanded ? 'line-clamp-3' : ''}`}
                >
                    {card.definition}
                </motion.p>
                {!isExpanded && card.definition.length > 80 && (
                    <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-surface to-transparent pointer-events-none" />
                )}
            </div>

            {card.synonyms && card.synonyms.length > 0 && (
                <div className="mb-6">
                    <div className="flex items-center gap-2 mb-2">
                        <span className="text-[9px] font-black text-primary/40 uppercase tracking-[0.2em]">Synonyms</span>
                        <div className="h-px flex-1 bg-primary/5" />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {card.synonyms.map((syn, sIdx) => (
                            <span key={sIdx} className="text-[10px] font-bold text-zinc-400 bg-white/5 border border-white/5 px-2 py-0.5 rounded-lg hover:text-primary transition-all">
                                {syn}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            <div className="mt-auto bg-surfaceHighlight/30 p-4 rounded-2xl text-xs text-zinc-400 leading-relaxed border border-white/5 group-hover:bg-surfaceHighlight/50 transition-colors relative group/example">
                <div className="flex justify-between items-center mb-2">
                    <span className="px-2 bg-surface text-primary/50 text-[10px] font-black uppercase tracking-widest border border-white/5 rounded-sm">Example</span>
                    <button
                        onClick={handlePlayExample}
                        className={`p-1.5 rounded-lg transition-all ${isSpeakingExample
                            ? 'bg-primary/20 text-primary shadow-[0_0_10px_rgba(var(--primary-rgb),0.3)]'
                            : 'opacity-0 group-hover/example:opacity-100 hover:bg-primary/10 text-muted hover:text-primary'
                            }`}
                        title="Play Example"
                    >
                        <Volume2 size={12} className={isSpeakingExample ? "animate-pulse" : ""} />
                    </button>
                </div>
                <p>"{card.example}"</p>
            </div>
        </motion.div>
    );
};
