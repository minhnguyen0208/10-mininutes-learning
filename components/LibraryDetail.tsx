import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Code, Calendar, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { SavedItem, EnglishLesson, LeetCodeProblem, AlgorithmLesson } from '../types';
import { Button } from './ui/Button';
import { EnglishView } from './EnglishView';
import { LeetCodeView } from './LeetCodeView';
import { AlgorithmLessonView } from './AlgorithmLessonView';
import { getPatternLesson } from '../services/apiService';
import { ToastProps } from './ui/Toast';

interface LibraryDetailProps {
    item: SavedItem;
    onBack: () => void;
    onShowToast: (message: string, type?: ToastProps['type']) => void;
}

export const LibraryDetail: React.FC<LibraryDetailProps> = ({ item, onBack, onShowToast }) => {
    const [view, setView] = useState<'detail' | 'lesson'>('detail');
    const [lesson, setLesson] = useState<AlgorithmLesson | null>(null);
    const [fetchingLesson, setFetchingLesson] = useState(false);

    const handleShowLesson = async () => {
        const content = item.content as LeetCodeProblem;
        if (!content.pattern) return;

        // If lesson already loaded for this pattern, just switch view
        if (lesson && lesson.pattern === content.pattern) {
            setView('lesson');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        setFetchingLesson(true);
        try {
            const result = await getPatternLesson(content.pattern);
            setLesson(result);
            setView('lesson');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (e) {
            onShowToast('Failed to load pattern lesson. Please try again.', 'error');
        } finally {
            setFetchingLesson(false);
        }
    };

    const handleBack = () => {
        if (view === 'lesson') {
            setView('detail');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
            onBack();
        }
    };

    return (
        <div className="space-y-6">
            <button
                onClick={handleBack}
                className="flex items-center gap-2 text-muted hover:text-white transition-colors mb-4 group"
            >
                <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
                {view === 'lesson' ? 'Back to Challenge' : 'Back to Library'}
            </button>

            <AnimatePresence mode="wait">
                {view === 'detail' ? (
                    <motion.div
                        key="detail"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="space-y-6"
                    >
                        <div className="flex justify-between items-start border-b border-surfaceHighlight pb-6">
                            <div className="flex gap-4">
                                <div className={`p-3 rounded-xl ${item.type === 'english' ? 'bg-purple-500/10 text-purple-500' : 'bg-green-500/10 text-green-500'}`}>
                                    {item.type === 'english' ? <BookOpen size={24} /> : <Code size={24} />}
                                </div>
                                <div>
                                    <h2 className="text-2xl font-bold text-white mb-2">{item.title}</h2>
                                    <div className="flex items-center gap-4 text-xs text-muted font-medium">
                                        <span className="flex items-center gap-1.5 uppercase tracking-wider">
                                            {item.type === 'english' ? 'Technical English' : 'LeetCode Challenge'}
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <Calendar size={14} />
                                            {new Date(item.createdAt || (item as any).created_at).toLocaleDateString()}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="pt-4">
                            {item.type === 'english' ? (
                                <EnglishView data={item.content as EnglishLesson} />
                            ) : (
                                <LeetCodeView
                                    data={item.content as LeetCodeProblem}
                                    onShowLesson={handleShowLesson}
                                    isLessonLoading={fetchingLesson}
                                />
                            )}
                        </div>
                    </motion.div>
                ) : (
                    <motion.div
                        key="lesson"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                    >
                        {lesson && (
                            <AlgorithmLessonView
                                lesson={lesson}
                                onBack={() => {
                                    setView('detail');
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                            />
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
