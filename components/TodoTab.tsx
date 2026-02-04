import React, { useState, useEffect } from 'react';
import {
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    BookOpen,
    Clock,
    Zap,
    Loader2,
    Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserProfile, DailyLesson } from '../types';
import { getDailyLesson } from '../services/apiService';
import { DailyLessonView } from './DailyLessonView';
import { Button } from './ui/Button';
import { ToastProps } from './ui/Toast';

interface TodoTabProps {
    user: UserProfile;
    onShowToast: (message: string, type?: ToastProps['type']) => void;
    onShowPremium: () => void;
    onStartPractice: (topic: string, context: string) => void;
}

export const TodoTab: React.FC<TodoTabProps> = ({ user, onShowToast, onShowPremium, onStartPractice }) => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
    const [lesson, setLesson] = useState<DailyLesson | null>(null);
    const [loading, setLoading] = useState(false);
    const [view, setView] = useState<'calendar' | 'lesson'>('calendar');

    const daysInMonth = (date: Date) => {
        return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    };

    const firstDayOfMonth = (date: Date) => {
        return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
    };

    const formatShortDate = (date: Date) => {
        return date.toISOString().split('T')[0];
    };

    const handleDateClick = async (day: number) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const newDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
        newDate.setHours(0, 0, 0, 0);

        // Prevent clicking future days
        if (newDate > today) return;

        // Check if locked for normal accounts
        const isPast = newDate < today;
        if (isPast && !user.isPremium && !user.isMaster) {
            onShowPremium();
            return;
        }

        setSelectedDate(newDate);

        const dateStr = formatShortDate(newDate);
        setLoading(true);
        try {
            const data = await getDailyLesson(user.email, dateStr);
            setLesson(data);
            setView('lesson');
        } catch (e: any) {
            if (e.status === 403) {
                onShowToast('Generation limit reached. Upgrade to Premium!', 'error');
                onShowPremium();
            } else {
                onShowToast('Failed to load lesson for this date.', 'error');
            }
        } finally {
            setLoading(false);
        }
    };

    const changeMonth = (offset: number) => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1));
    };

    const renderCalendar = () => {
        const days = [];
        const totalDays = daysInMonth(currentDate);
        const startDay = firstDayOfMonth(currentDate);

        const todayNormalized = new Date();
        todayNormalized.setHours(0, 0, 0, 0);

        // Empty slots for previous month
        for (let i = 0; i < startDay; i++) {
            days.push(<div key={`empty-${i}`} className="h-12 md:h-16" />);
        }

        // Days of current month
        for (let d = 1; d <= totalDays; d++) {
            const dayDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), d);
            dayDate.setHours(0, 0, 0, 0);

            const isToday = dayDate.getTime() === todayNormalized.getTime();
            const isFuture = dayDate.getTime() > todayNormalized.getTime();
            const isPast = dayDate.getTime() < todayNormalized.getTime();
            const isSelected = selectedDate?.getDate() === d && selectedDate?.getMonth() === currentDate.getMonth() && selectedDate?.getFullYear() === currentDate.getFullYear();

            const isLocked = isPast && !user.isPremium && !user.isMaster;

            if (isFuture) {
                days.push(
                    <div
                        key={d}
                        className="h-12 md:h-16 rounded-xl flex flex-col items-center justify-center bg-surfaceHighlight/10 border border-white/5 opacity-40 relative overflow-hidden"
                    >
                        <span className="text-sm font-bold text-zinc-600">{d}</span>
                        <motion.div
                            animate={{ opacity: [0.3, 0.6, 0.3] }}
                            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                            className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent"
                        />
                    </div>
                );
                continue;
            }

            days.push(
                <motion.button
                    key={d}
                    whileHover={!isLocked ? { scale: 1.05 } : {}}
                    whileTap={!isLocked ? { scale: 0.95 } : {}}
                    onClick={() => handleDateClick(d)}
                    className={`h-12 md:h-16 rounded-xl flex flex-col items-center justify-center transition-all relative group overflow-hidden ${isSelected
                        ? 'bg-primary text-black shadow-[0_0_20px_rgba(59,130,246,0.4)]'
                        : isToday
                            ? 'bg-primary/10 text-primary border border-primary/30'
                            : isLocked
                                ? 'bg-surfaceHighlight/10 text-zinc-700 border border-transparent grayscale'
                                : 'bg-surfaceHighlight/30 text-muted hover:bg-surfaceHighlight hover:text-white border border-transparent'
                        }`}
                >
                    <span className={`text-sm font-bold ${isLocked ? 'opacity-40' : ''}`}>{d}</span>
                    {isToday && !isSelected && (
                        <div className="absolute bottom-1.5 w-1 h-1 bg-primary rounded-full" />
                    )}
                    {isLocked && (
                        <Lock size={12} className="absolute top-2 right-2 text-zinc-700 group-hover:text-yellow-500/50 transition-colors" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                </motion.button>
            );
        }

        return days;
    };

    return (
        <div className="space-y-6 pb-20">
            <AnimatePresence mode="wait">
                {view === 'calendar' ? (
                    <motion.div
                        key="calendar"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="space-y-8"
                    >
                        {/* Header */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <div className="p-3 rounded-2xl bg-primary/10 text-primary border border-primary/20">
                                    <CalendarIcon size={28} />
                                </div>
                                <div>
                                    <h2 className="text-3xl font-bold text-white tracking-tight">Focus Todo</h2>
                                    <p className="text-muted text-sm font-medium">Daily vocabulary & context mastery</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 p-1 bg-surfaceHighlight/30 backdrop-blur-md rounded-xl border border-white/5">
                                <button
                                    onClick={() => changeMonth(-1)}
                                    className="p-2 hover:bg-white/5 rounded-lg text-muted hover:text-white transition-colors"
                                >
                                    <ChevronLeft size={20} />
                                </button>
                                <span className="px-4 text-sm font-bold text-white min-w-[140px] text-center">
                                    {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                                </span>
                                <button
                                    onClick={() => changeMonth(1)}
                                    className="p-2 hover:bg-white/5 rounded-lg text-muted hover:text-white transition-colors"
                                >
                                    <ChevronRight size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Calendar Grid */}
                        <div className="bg-surface/50 backdrop-blur-xl border border-surfaceHighlight rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
                            <div className="absolute -top-24 -left-24 w-64 h-64 bg-primary/5 rounded-full blur-[100px]" />
                            <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-purple-500/5 rounded-full blur-[100px]" />

                            <div className="grid grid-cols-7 gap-2 md:gap-4 mb-4">
                                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                                    <div key={day} className="text-center text-[10px] uppercase tracking-widest font-bold text-zinc-500 pb-2">
                                        {day}
                                    </div>
                                ))}
                            </div>
                            <div className="grid grid-cols-7 gap-2 md:gap-4 relative z-10">
                                {renderCalendar()}
                            </div>

                            {loading && (
                                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center rounded-3xl z-20">
                                    <div className="flex flex-col items-center gap-4">
                                        <Loader2 className="text-primary animate-spin" size={40} />
                                        <span className="text-white font-bold tracking-widest text-xs uppercase animate-pulse">Generating your lesson...</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Stats/Info */}
                        <div className="grid md:grid-cols-3 gap-6">
                            <div className="bg-surfaceHighlight/20 border border-white/5 p-6 rounded-2xl space-y-3">
                                <Zap className="text-yellow-500" size={24} />
                                <h4 className="font-bold text-white">Contextual Learning</h4>
                                <p className="text-xs text-muted leading-relaxed">Each day provides 10 vocab terms woven into a professional 3-minute narrative story.</p>
                            </div>
                            <div className="bg-surfaceHighlight/20 border border-white/5 p-6 rounded-2xl space-y-3">
                                <BookOpen className="text-primary" size={24} />
                                <h4 className="font-bold text-white">Daily Retention</h4>
                                <p className="text-xs text-muted leading-relaxed">Revisit any past date in your library to review learned phrases without using AI quota.</p>
                            </div>
                            <div className="bg-surfaceHighlight/20 border border-white/5 p-6 rounded-2xl space-y-3">
                                <Clock className="text-purple-500" size={24} />
                                <h4 className="font-bold text-white">10 Minutes a Day</h4>
                                <p className="text-xs text-muted leading-relaxed">Optimized pacing to ensure you master the terms through audio and visual drilling.</p>
                            </div>
                        </div>
                    </motion.div>
                ) : (
                    <motion.div
                        key="lesson"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                    >
                        {lesson && (
                            <DailyLessonView
                                lesson={lesson}
                                onBack={() => setView('calendar')}
                                onStartPractice={onStartPractice}
                                onShowToast={onShowToast}
                                userEmail={user.email}
                            />
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
