import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, AlertCircle, CheckCircle, Code, Award, Terminal, BookOpen, Loader2, Zap } from 'lucide-react';
import { LeetCodeProblem } from '../types';
import { Button } from './ui/Button';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface LeetCodeViewProps {
    data: LeetCodeProblem;
    onShowLesson: () => void;
    isLessonLoading: boolean;
}

export const LeetCodeView: React.FC<LeetCodeViewProps> = ({ data, onShowLesson, isLessonLoading }) => {
    const [showSolution, setShowSolution] = useState(false);
    const [selectedLang, setSelectedLang] = useState<keyof typeof data.solution.codes>('javascript');

    const languages = [
        { id: 'javascript', label: 'JavaScript' },
        { id: 'python', label: 'Python' },
        { id: 'go', label: 'Go' },
        { id: 'php', label: 'PHP' },
    ];

    const difficultyColor = {
        Easy: 'text-green-500 bg-green-500/10 border-green-500/20',
        Medium: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20',
        Hard: 'text-red-500 bg-red-500/10 border-red-500/20',
    };

    return (
        <div className="space-y-6 pb-10">
            <div className="grid lg:grid-cols-3 gap-6">
                {/* Problem Description */}
                <div className="lg:col-span-2 space-y-6">
                    <section className="bg-surface border border-surfaceHighlight rounded-2xl p-6 shadow-sm overflow-hidden relative">
                        <div className="absolute top-0 left-0 w-1 h-full bg-primary/30" />
                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                            <AlertCircle size={20} className="text-primary" />
                            Problem Description
                        </h3>
                        <div className="text-zinc-300 leading-relaxed mb-6 whitespace-pre-wrap font-sans text-[15px]">
                            {data.description}
                        </div>

                        {data.constraints && data.constraints.length > 0 && (
                            <div className="mb-6 bg-surfaceHighlight/30 rounded-lg p-4 border border-white/5">
                                <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-2">Constraints</h4>
                                <ul className="list-disc list-inside text-sm text-zinc-400 space-y-1">
                                    {data.constraints.map((c, i) => <li key={i}>{c}</li>)}
                                </ul>
                            </div>
                        )}

                        <div className="bg-surfaceHighlight/40 rounded-xl p-5 border border-white/5">
                            <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-3 flex items-center gap-2">
                                <Terminal size={14} /> Examples & Test Cases
                            </h4>
                            <pre className="text-xs text-zinc-400 font-mono whitespace-pre-wrap leading-relaxed">
                                {data.examples}
                            </pre>
                        </div>
                    </section>

                    {/* Solution Section */}
                    <section className="bg-surface border border-surfaceHighlight rounded-2xl overflow-hidden shadow-sm">
                        <div className="p-4 border-b border-surfaceHighlight flex justify-between items-center bg-surfaceHighlight/20">
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                <CheckCircle size={20} className="text-green-500" />
                                Optimal Solution
                            </h3>
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setShowSolution(!showSolution)}
                                className="text-xs h-8 px-4"
                            >
                                {showSolution ? <><EyeOff size={14} /> Hide Solution</> : <><Eye size={14} /> Reveal Solution</>}
                            </Button>
                        </div>

                        <AnimatePresence>
                            {showSolution && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="overflow-hidden"
                                >
                                    <div className="p-6 space-y-6 bg-zinc-900/50">
                                        <div>
                                            <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-2">Step-by-step Logic</h4>
                                            <div className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap border-l-2 border-primary/30 pl-4 py-1">
                                                {data.solution?.explanation}
                                            </div>
                                        </div>

                                        <div className="space-y-6 mb-8">
                                            {/* Selector Row */}
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                <div className="space-y-3">
                                                    <h4 className="text-[10px] font-black text-muted uppercase tracking-[0.2em]">Select Implementation</h4>
                                                    {data.solution?.codes ? (
                                                        <div className="flex flex-wrap sm:flex-nowrap p-1 bg-zinc-900/50 rounded-xl border border-zinc-800/50 w-full sm:w-fit gap-1 sm:gap-0">
                                                            {languages.map((lang) => (
                                                                <button
                                                                    key={lang.id}
                                                                    onClick={() => setSelectedLang(lang.id as any)}
                                                                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${selectedLang === lang.id
                                                                        ? 'bg-zinc-800 text-white shadow-lg'
                                                                        : 'text-muted hover:text-zinc-300'
                                                                        }`}
                                                                >
                                                                    {lang.label}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <div className="text-xs font-bold text-zinc-500 italic">Static Reference Only</div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Premium Integrated Analysis Card */}
                                            <div className="flex flex-col bg-zinc-900/40 border border-white/5 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-sm">
                                                {/* Header/Link Part */}
                                                <button
                                                    onClick={onShowLesson}
                                                    disabled={isLessonLoading}
                                                    className="group flex items-center justify-between px-5 py-3.5 transition-all bg-white/[0.03] hover:bg-white/[0.06] border-b border-white/5 text-left"
                                                >
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 text-primary shadow-lg transition-transform group-hover:scale-105">
                                                            {isLessonLoading ? <Loader2 size={16} className="animate-spin" /> : <BookOpen size={16} />}
                                                        </div>
                                                        <div className="flex flex-col items-start translate-y-[-1px]">
                                                            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-500 group-hover:text-primary/70 transition-colors">Strategic Paradigm</span>
                                                            <h5 className="text-xs font-bold text-zinc-300 group-hover:text-white transition-colors">{data.pattern}</h5>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-primary opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                                                        Deep Dive
                                                        <Zap size={10} fill="currentColor" />
                                                    </div>
                                                </button>

                                                {/* Complexity Part */}
                                                <div className="px-5 py-4 flex items-start gap-4">
                                                    <div className="flex flex-col items-center py-1">
                                                        <div className="p-1.5 rounded-lg bg-zinc-800/80 border border-white/5">
                                                            <Terminal size={14} className="text-primary/50" />
                                                        </div>
                                                        <div className="w-px h-8 bg-gradient-to-b from-primary/20 to-transparent mt-2 flex-1" />
                                                    </div>
                                                    <div className="flex-1 space-y-1.5">
                                                        <span className="text-[9px] uppercase font-black tracking-[0.2em] text-zinc-600">Computation Profile</span>
                                                        <p className="text-[11px] font-mono font-medium text-primary/90 leading-relaxed break-words whitespace-pre-wrap">
                                                            {data.solution?.complexity}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="relative group min-h-[100px]">
                                            <AnimatePresence mode="wait">
                                                <motion.div
                                                    key={selectedLang}
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -10 }}
                                                    transition={{ duration: 0.2 }}
                                                >
                                                    <div className="rounded-xl overflow-hidden border border-zinc-800/50 shadow-inner">
                                                        <SyntaxHighlighter
                                                            language={selectedLang}
                                                            style={vscDarkPlus}
                                                            customStyle={{
                                                                margin: 0,
                                                                padding: '1.25rem',
                                                                fontSize: '13px',
                                                                lineHeight: '1.6',
                                                                background: '#0b0e14',
                                                            }}
                                                        >
                                                            {data.solution?.codes?.[selectedLang] || (data.solution as any)?.code || 'No solution available for this language.'}
                                                        </SyntaxHighlighter>
                                                    </div>
                                                </motion.div>
                                            </AnimatePresence>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                        {!showSolution && (
                            <div className="p-16 flex flex-col items-center justify-center text-center">
                                <div className="w-20 h-20 bg-surfaceHighlight/50 border border-white/5 rounded-3xl flex items-center justify-center mb-5 text-muted/50 group hover:bg-primary/5 transition-colors">
                                    <EyeOff size={36} className="group-hover:text-primary/50 transition-colors" />
                                </div>
                                <h4 className="text-white font-bold mb-2">Sharpen your logic first!</h4>
                                <p className="text-sm text-muted mb-6 max-w-xs">The Senior Google Engineer recommendation is hidden to help you practice independently.</p>
                                <Button onClick={() => setShowSolution(true)} className="px-8">
                                    Reveal Solution
                                </Button>
                            </div>
                        )}
                    </section>
                </div>

                {/* Sidebar Hints / Stats (Mock) */}
                <div className="space-y-6">
                    <div className="bg-surface border border-surfaceHighlight rounded-2xl p-6 shadow-sm">
                        <h4 className="text-xs font-bold text-muted uppercase tracking-widest mb-6">Interview Insights</h4>
                        <div className="space-y-5">
                            <div className="flex justify-between items-center group">
                                <span className="text-sm text-zinc-400 group-hover:text-zinc-300 transition-colors">Acceptance Rate</span>
                                <span className="text-sm font-bold text-white bg-zinc-800 px-2 py-1 rounded">76.4%</span>
                            </div>
                            <div className="space-y-2">
                                <span className="text-sm text-zinc-400">Frequently Asked at:</span>
                                <div className="flex flex-wrap gap-2 pt-1">
                                    {['Google', 'Amazon', 'Meta', 'TikTok'].map(company => (
                                        <span key={company} className="text-[10px] font-bold text-zinc-300 bg-surfaceHighlight px-2.5 py-1 rounded-lg border border-white/5">
                                            {company}
                                        </span>
                                    ))}
                                </div>
                            </div>
                            <div className="pt-2">
                                <span className="text-sm text-zinc-400 block mb-2">Similar Patterns:</span>
                                <div className="text-xs text-primary font-medium flex gap-3">
                                    <span className="hover:underline cursor-pointer">3Sum</span>
                                    <span className="hover:underline cursor-pointer">4Sum</span>
                                    <span className="hover:underline cursor-pointer">Subarray Sum</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-gradient-to-br from-primary/10 to-purple-500/10 border border-primary/20 rounded-2xl p-6">
                        <h4 className="text-xs font-bold text-primary uppercase tracking-widest mb-3 italic">Google Interview Strategy</h4>
                        <p className="text-xs text-zinc-300 leading-relaxed">
                            Senior Engineers look for more than just code. Focus on clarifying requirements, communicating your thought process, and handling edge cases effectively.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};
