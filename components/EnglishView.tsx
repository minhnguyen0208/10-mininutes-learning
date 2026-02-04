import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Volume2, MessageCircle, Lightbulb, ImageIcon, Loader2, Sparkles, Zap, Rabbit, Turtle, Play } from 'lucide-react';
import { EnglishLesson, Flashcard } from '../types';
import { generateImage } from '../services/apiService';
import { SpeechService } from '../services/speechService';

interface EnglishViewProps {
    data: EnglishLesson;
}

import { FlashcardItem } from './FlashcardItem';

export const EnglishView: React.FC<EnglishViewProps> = ({ data }) => {
    const [playbackRate, setPlaybackRate] = useState(0.9);

    const speedOptions = [
        { label: 'Slow', value: 0.6, icon: Turtle },
        { label: 'Normal', value: 0.9, icon: Play },
        { label: 'Fast', value: 1.2, icon: Rabbit },
    ];

    return (
        <div className="space-y-12 pb-20">
            {/* Audio Speed Controller */}
            <div className="flex justify-center -mb-6 relative z-20">
                <div className="bg-zinc-900/80 backdrop-blur-xl border border-white/10 p-1.5 rounded-full flex gap-1 shadow-2xl">
                    {speedOptions.map((opt) => {
                        const Icon = opt.icon;
                        const isActive = playbackRate === opt.value;
                        return (
                            <button
                                key={opt.value}
                                onClick={() => setPlaybackRate(opt.value)}
                                className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${isActive
                                    ? 'bg-primary text-black shadow-lg shadow-primary/20'
                                    : 'text-muted hover:text-white hover:bg-white/5'
                                    }`}
                            >
                                <Icon size={12} />
                                <span>{opt.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Expert Tips */}
            {data.expert_tips && (
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-r from-primary/20 to-purple-500/10 border border-primary/20 rounded-2xl p-5 md:p-6 flex flex-col sm:flex-row gap-4 items-start shadow-lg relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 p-2 opacity-10">
                        <Lightbulb size={120} />
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0 border border-primary/30">
                        <Zap className="text-primary" size={24} />
                    </div>
                    <div className="relative z-10">
                        <h4 className="text-xs font-black text-primary mb-2 uppercase tracking-[0.2em] flex items-center gap-2">
                            Expert Strategy
                            <span className="w-1 h-1 bg-primary rounded-full" />
                            AI Advisor
                        </h4>
                        <p className="text-white font-medium leading-relaxed">{data.expert_tips}</p>
                    </div>
                </motion.div>
            )}

            {/* Dialogue Section */}
            {data.dialogue && data.dialogue.length > 0 && (
                <section className="bg-surface rounded-[2rem] md:rounded-[2.5rem] p-5 md:p-8 border border-surfaceHighlight shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 blur-[100px] rounded-full -mr-32 -mt-32" />
                    <h3 className="text-2xl font-black text-white mb-10 flex items-center gap-4">
                        <div className="w-2 h-8 bg-primary rounded-full shadow-[0_0_15px_rgba(var(--primary-rgb),0.5)]" />
                        Technical Immersion
                    </h3>
                    <div className="space-y-8 relative">
                        {data.dialogue?.map((line, idx) => (
                            <motion.div
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.1 }}
                                key={idx}
                                className={`flex gap-3 md:gap-6 ${line.role === 'Candidate' ? 'flex-row-reverse' : ''}`}
                            >
                                <div className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center shrink-0 font-black border-2 shadow-xl cursor-pointer hover:scale-105 transition-transform ${line.role === 'Interviewer'
                                    ? 'bg-zinc-800 border-zinc-700 text-zinc-400'
                                    : 'bg-primary/20 border-primary/40 text-primary'
                                    }`}
                                    onClick={() => SpeechService.speak(line.text, undefined, playbackRate, undefined, undefined, line.role)}
                                    title="Play audio"
                                >
                                    {line.role[0]}
                                    <Volume2 size={10} className="mt-1 opacity-50" />
                                </div>
                                <div className={`p-4 md:p-6 rounded-2xl md:rounded-3xl max-w-[90%] md:max-w-[80%] shadow-lg border relative ${line.role === 'Candidate'
                                    ? 'bg-primary/10 text-white rounded-tr-none border-primary/20'
                                    : 'bg-surfaceHighlight text-zinc-200 rounded-tl-none border-white/5'
                                    }`}>
                                    <p className="text-[10px] font-black mb-3 opacity-40 uppercase tracking-[0.3em] flex items-center gap-2">
                                        {line.role}
                                        <span className="w-1 h-1 bg-current rounded-full" />
                                    </p>
                                    <p className="text-lg leading-relaxed mb-4 font-medium">{line.text}</p>
                                    <div className="pt-4 border-t border-white/5 flex items-start gap-2">
                                        <span className="text-[10px] font-black text-muted/50 mt-1 uppercase">VN</span>
                                        <p className="text-sm text-muted italic">{line.vi_sub}</p>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </section>
            )}

            {/* Flashcards Section */}
            {data.flashcards && data.flashcards.length > 0 && (
                <section>
                    <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
                        <div>
                            <h3 className="text-2xl font-black text-white flex items-center gap-4 mb-2">
                                <Sparkles className="text-purple-500" />
                                Visual Arsenal
                            </h3>
                            <p className="text-sm text-muted font-medium">Core terminology captured in high-fidelity cards.</p>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8">
                        {data.flashcards?.map((card, idx) => (
                            <FlashcardItem key={idx} card={card} idx={idx} playbackRate={playbackRate} />
                        ))}
                    </div>

                    <div className="mt-12 p-6 bg-surfaceHighlight/20 rounded-2xl border border-white/5 flex flex-col items-center text-center gap-4">
                        <div className="flex -space-x-3">
                            {['Banana', 'Imagen', 'Pro'].map((m) => (
                                <div key={m} className="w-8 h-8 rounded-full bg-zinc-800 border-2 border-surface flex items-center justify-center text-[8px] font-black text-white/30 uppercase">{m[0]}</div>
                            ))}
                        </div>
                        <div>
                            <p className="text-xs font-bold text-white/40 uppercase tracking-widest mb-1">Regional Feature Sync</p>
                            <p className="text-[10px] text-muted max-w-sm">Some AI visual models are currently in Early Access. Enable **Experimental Imagery** in your Google AI Studio project settings to unlock 1:1 image generation.</p>
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
};
