import React, { useState, useEffect } from 'react';
import { Save, RefreshCw, MessageSquare, Sparkles, BookOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserProfile, EnglishLesson } from '../types';
import { generateContent, saveToLibrary } from '../services/apiService';
import { Button } from './ui/Button';
import { CardSkeleton } from './ui/Skeleton';
import { EnglishView } from './EnglishView';
import { ToastProps } from './ui/Toast';

interface EnglishTabProps {
  user: UserProfile;
  onShowPremium: () => void;
  onUpdateUser: () => void;
  onShowToast: (message: string, type?: ToastProps['type']) => void;
}

export const EnglishTab: React.FC<EnglishTabProps> = ({ user, onShowPremium, onUpdateUser, onShowToast }) => {
  const [data, setData] = useState<EnglishLesson | null>(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const fetchData = async (isRefresh = false) => {
    setLoading(true);
    setSaved(false);
    try {
      const result = await generateContent(user.email, 'english', isRefresh);
      setData(result);
      if (isRefresh) {
        onShowToast('New lesson generated successfully!', 'success');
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

  const handleSave = async () => {
    if (data) {
      setLoading(true);
      try {
        await saveToLibrary(user.email, 'english', data.topic, data);
        setSaved(true);
        onUpdateUser();
        onShowToast('Lesson saved to library!', 'success');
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

  if (loading && !data) {
    return <div className="space-y-6"><CardSkeleton /><CardSkeleton /></div>;
  }

  if (!data && !loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6">
        <div className="w-20 h-20 bg-surfaceHighlight rounded-3xl flex items-center justify-center text-primary/50">
          <Sparkles size={40} />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-white">Ready to start?</h3>
          <p className="text-muted max-w-xs mx-auto">Generate your first AI-powered English lesson customized for your level.</p>
        </div>
        <Button onClick={() => fetchData(true)} className="gap-2">
          <RefreshCw size={18} />
          Generate Lesson
        </Button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">{data.topic}</h2>
          <p className="text-muted italic">IT English Coach: Guided Technical Practice</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => fetchData(true)} title="New Lesson" disabled={loading}>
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

      <AnimatePresence mode="wait">
        {data && (
          <motion.div
            key={JSON.stringify(data.flashcards[0].term)} // Use content-specific key for re-animation
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            <EnglishView data={data} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
