import React, { useState, useEffect } from 'react';
import { Save, RefreshCw, Code, Award, BookOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserProfile, LeetCodeProblem, AlgorithmLesson } from '../types';
import { generateContent, saveToLibrary, getPatternLesson } from '../services/apiService';
import { Button } from './ui/Button';
import { CardSkeleton } from './ui/Skeleton';
import { LeetCodeView } from './LeetCodeView';
import { AlgorithmLessonView } from './AlgorithmLessonView';
import { ToastProps } from './ui/Toast';

interface LeetCodeTabProps {
    user: UserProfile;
    onShowPremium: () => void;
    onUpdateUser: () => void;
    onShowToast: (message: string, type?: ToastProps['type']) => void;
}

export const LeetCodeTab: React.FC<LeetCodeTabProps> = ({ user, onShowPremium, onUpdateUser, onShowToast }) => {
    const [data, setData] = useState<LeetCodeProblem | null>(null);
    const [loading, setLoading] = useState(false);
    const [saved, setSaved] = useState(false);
    const [view, setView] = useState<'problem' | 'lesson'>('problem');
    const [lesson, setLesson] = useState<AlgorithmLesson | null>(null);
    const [fetchingLesson, setFetchingLesson] = useState(false);

    const fetchData = async (isRefresh = false) => {
        setLoading(true);
        setSaved(false);
        try {
            const result = await generateContent(user.email, 'leetcode', isRefresh);
            setData(result);
            if (isRefresh) {
                onShowToast('New LeetCode problem generated!', 'success');
            }
        } catch (e: any) {
            console.error(e);
            if (e.status === 403) {
                onShowToast(e.message, 'error');
                onShowPremium();
            } else {
                onShowToast('Failed to generate content. Please try again.', 'error');
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!data) fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleShowLesson = async () => {
        if (!data?.pattern) return;

        // If lesson already loaded for this pattern, just switch view
        if (lesson && lesson.pattern === data.pattern) {
            setView('lesson');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        setFetchingLesson(true);
        try {
            const result = await getPatternLesson(data.pattern);
            setLesson(result);
            setView('lesson');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (e) {
            onShowToast('Failed to load pattern lesson. Please try again.', 'error');
        } finally {
            setFetchingLesson(false);
        }
    };

    const handleSave = async () => {
        if (data) {
            setLoading(true);
            try {
                await saveToLibrary(user.email, 'leetcode', data.title, data);
                setSaved(true);
                onUpdateUser();
                onShowToast('Problem saved to library!', 'success');
            } catch (e: any) {
                if (e.status === 403) {
                    onShowToast(e.message, 'error');
                    onShowPremium();
                } else {
                    onShowToast(e.message || 'Failed to save to library', 'error');
                }
            } finally {
                setLoading(false);
            }
        }
    };

    if (loading && !data) return <div className="space-y-6"><CardSkeleton /><CardSkeleton /></div>;

    if (!data && !loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6">
                <div className="w-20 h-20 bg-surfaceHighlight rounded-3xl flex items-center justify-center text-primary/50">
                    <Award size={40} />
                </div>
                <div className="space-y-2">
                    <h3 className="text-xl font-bold text-white">Ready for a challenge?</h3>
                    <p className="text-muted max-w-xs mx-auto">Get a Senior-level LeetCode problem tailored to your tech stack and experience level.</p>
                </div>
                <Button onClick={() => fetchData(true)} className="gap-2">
                    <RefreshCw size={18} />
                    Generate Problem
                </Button>
            </div>
        );
    }

    if (!data) return null;

    const difficultyColor = {
        Easy: 'text-green-500 bg-green-500/10 border-green-500/20',
        Medium: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20',
        Hard: 'text-red-500 bg-red-500/10 border-red-500/20',
    };

    return (
        <div className="space-y-6 pb-20">
            {/* Header */}
            <div className="flex justify-between items-start">
                <div className="space-y-3">
                    <div className="flex items-center gap-3">
                        <div className="bg-zinc-800 p-2 rounded-lg">
                            < Award className="text-primary" size={24} />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-white leading-tight">{data.title}</h2>
                            <div className="flex items-center gap-3 mt-1">
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold border ${difficultyColor[data.difficulty as keyof typeof difficultyColor] || difficultyColor.Medium}`}>
                                    {data.difficulty}
                                </span>
                                <span className="text-xs text-muted font-medium flex items-center gap-1">
                                    <Code size={12} />
                                    {data.pattern}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => fetchData(true)} disabled={loading}>
                        <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                    </Button>
                    <Button
                        variant={saved ? "ghost" : "primary"}
                        onClick={handleSave}
                        disabled={saved || loading}
                        className={saved ? "text-green-500" : ""}
                    >
                        <Save size={18} />
                        {saved ? "Saved" : "Save"}
                    </Button>
                </div>
            </div>

            {/* Premium Tabs Selector */}
            {data && (
                <div className="flex p-1 bg-zinc-900/50 backdrop-blur-md border border-surfaceHighlight/30 rounded-xl w-full md:w-fit mb-2 overflow-x-auto no-scrollbar">
                    <button
                        onClick={() => setView('problem')}
                        className={`px-6 py-2 text-sm font-bold transition-all rounded-lg flex items-center gap-2 ${view === 'problem'
                            ? 'bg-primary text-black shadow-[0_0_20px_rgba(59,130,246,0.3)]'
                            : 'text-muted hover:text-white hover:bg-white/5'
                            }`}
                    >
                        <Code size={16} />
                        Daily Challenge
                    </button>
                    <button
                        onClick={handleShowLesson}
                        disabled={fetchingLesson}
                        className={`px-6 py-2 text-sm font-bold transition-all rounded-lg flex items-center gap-2 ${view === 'lesson'
                            ? 'bg-primary text-black shadow-[0_0_20px_rgba(59,130,246,0.3)]'
                            : 'text-muted hover:text-white hover:bg-white/5 disabled:opacity-50 font-bold'
                            }`}
                    >
                        {fetchingLesson ? (
                            <RefreshCw size={16} className="animate-spin" />
                        ) : (
                            <BookOpen size={16} />
                        )}
                        Algorithm Tutorial
                    </button>
                </div>
            )}

            <AnimatePresence mode="wait">
                {view === 'problem' && data && (
                    <motion.div
                        key="problem"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.4 }}
                    >
                        <LeetCodeView
                            data={data}
                            onShowLesson={handleShowLesson}
                            isLessonLoading={fetchingLesson}
                        />
                    </motion.div>
                )}

                {view === 'lesson' && lesson && (
                    <motion.div
                        key="lesson"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.4 }}
                    >
                        <AlgorithmLessonView
                            lesson={lesson}
                            onBack={() => {
                                setView('problem');
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                        />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
