import React from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Lightbulb, Code, Target, ChevronLeft, Zap } from 'lucide-react';
import { AlgorithmLesson } from '../types';
import { Button } from './ui/Button';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface AlgorithmLessonViewProps {
    lesson: AlgorithmLesson;
    onBack: () => void;
}

const formatText = (text: string) => {
    return text.split('**').map((part, i) =>
        i % 2 === 1 ? <strong key={i} className="text-white font-bold">{part}</strong> : part
    );
};

export const AlgorithmLessonView: React.FC<AlgorithmLessonViewProps> = ({ lesson, onBack }) => {
    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
            {/* Minimal Header */}
            <div className="flex items-center justify-between mb-2">
                <div>
                    <h2 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
                        <span className="text-primary"><Zap size={28} fill="currentColor" /></span>
                        {lesson.pattern}
                    </h2>
                    <p className="text-muted text-sm mt-1 uppercase tracking-widest font-semibold font-mono">Algorithm Pattern Deep-Dive</p>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Concept Section */}
                    <section className="bg-surface border border-surfaceHighlight rounded-2xl p-5 md:p-8 shadow-xl relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <BookOpen size={120} />
                        </div>
                        <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-lg text-primary">
                                <Target size={20} />
                            </div>
                            Core Concept
                        </h3>
                        <div className="text-zinc-300 leading-relaxed text-[17px] whitespace-pre-wrap font-sans">
                            {formatText(lesson.concept)}
                        </div>
                    </section>

                    {/* Approach Section */}
                    <section className="bg-surface border border-surfaceHighlight rounded-2xl p-5 md:p-8 shadow-xl relative overflow-hidden border-l-4 border-l-purple-500/50">
                        <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                            <div className="p-2 bg-purple-500/10 rounded-lg text-purple-400">
                                <Code size={20} />
                            </div>
                            Strategic Approach
                        </h3>
                        <div className="text-zinc-300 leading-relaxed text-[16px] whitespace-pre-wrap font-sans bg-zinc-900/30 p-6 rounded-xl border border-white/5">
                            {formatText(lesson.approach)}
                        </div>
                    </section>

                    {/* Examples Section */}
                    <section className="space-y-6">
                        <h3 className="text-xl font-bold text-white flex items-center gap-3 ml-2">
                            <Code size={24} className="text-primary" />
                            Model Implementation
                        </h3>
                        <div className="space-y-6">
                            {lesson.examples.map((ex, idx) => (
                                <div key={idx} className="bg-surface border border-surfaceHighlight rounded-2xl overflow-hidden shadow-2xl">
                                    <div className="px-5 py-3 border-b border-surfaceHighlight bg-surfaceHighlight/20 flex justify-between items-center text-xs font-bold text-muted uppercase tracking-wider">
                                        <span>{ex.language} Example</span>
                                        <div className="flex gap-1.5">
                                            <div className="w-2 h-2 rounded-full bg-red-500/30" />
                                            <div className="w-2 h-2 rounded-full bg-yellow-500/30" />
                                            <div className="w-2 h-2 rounded-full bg-green-500/30" />
                                        </div>
                                    </div>
                                    <SyntaxHighlighter
                                        language={ex.language.toLowerCase()}
                                        style={vscDarkPlus}
                                        customStyle={{
                                            margin: 0,
                                            padding: '1.5rem',
                                            fontSize: '14px',
                                            lineHeight: '1.7',
                                            background: '#0b0e14',
                                        }}
                                    >
                                        {ex.code}
                                    </SyntaxHighlighter>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>

                {/* Sidebar */}
                <div className="space-y-8">
                    {/* Complexity Section - Master Class Layout */}
                    <div className="bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-800/50 border border-primary/20 rounded-2xl overflow-hidden shadow-2xl relative">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-16 -mt-16" />
                        <div className="bg-primary/10 px-6 py-4 border-b border-primary/20 flex items-center justify-between relative z-10">
                            <div className="flex items-center gap-2 text-primary">
                                <Zap size={18} fill="currentColor" />
                                <h4 className="text-sm font-bold uppercase tracking-widest">Complexity Analysis</h4>
                            </div>
                        </div>
                        <div className="p-6 relative z-10">
                            <div className="text-zinc-300 text-[15px] leading-relaxed font-sans whitespace-pre-wrap">
                                {formatText(lesson.complexity_analysis)}
                            </div>
                        </div>
                    </div>

                    {/* Expert Tips */}
                    <div className="bg-surface border border-surfaceHighlight rounded-2xl p-6 shadow-xl">
                        <h4 className="text-xs font-bold text-muted uppercase tracking-widest mb-6 flex items-center gap-2">
                            <Lightbulb size={14} className="text-yellow-500" />
                            Instructor Tips
                        </h4>
                        <ul className="space-y-4">
                            {lesson.tips.map((tip, i) => (
                                <li key={i} className="flex gap-3 text-sm text-zinc-400 group">
                                    <span className="text-primary font-bold mt-1 group-hover:scale-125 transition-transform">{i + 1}.</span>
                                    <span className="leading-relaxed group-hover:text-zinc-300 transition-colors">{formatText(tip)}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};
