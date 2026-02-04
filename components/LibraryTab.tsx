import React, { useEffect, useState, useCallback } from 'react';
import { SavedItem, UserProfile, EnglishLesson, Flashcard, VocabularyLookup } from '../types';
import { getLibrary, lookupVocabulary, saveToLibrary } from '../services/apiService';
import { Code, BookOpen, Clock, LayoutGrid, List, Search, Sparkles, Loader2 } from 'lucide-react';
import { FlashcardItem } from './FlashcardItem';
import { Portal } from './ui/Portal';
import VocabularyLookupView from './VocabularyLookupView';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-hot-toast';

interface LibraryTabProps {
  user: UserProfile;
  onSelectItem: (item: SavedItem) => void;
}

export const LibraryTab: React.FC<LibraryTabProps> = ({ user, onSelectItem }) => {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'vocab' | 'list'>('vocab');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchingGlobal, setIsSearchingGlobal] = useState(false);
  const [lookupResult, setLookupResult] = useState<VocabularyLookup | null>(null);

  const [displayCount, setDisplayCount] = useState(9);

  const fetchLibrary = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await getLibrary(user.email);
      setItems(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [user.email]);

  useEffect(() => {
    fetchLibrary();
  }, [fetchLibrary]);

  const allFlashcards = items.reduce<{ card: Flashcard; lessonTitle: string }[]>((acc, item: SavedItem) => {
    if (item.type === 'english') {
      const content = item.content as EnglishLesson;
      if (content.flashcards) {
        content.flashcards.forEach((card: Flashcard) => {
          // Avoid exact duplicates by term
          if (!acc.some((a: { card: Flashcard }) => a.card.term === card.term)) {
            acc.push({ card, lessonTitle: item.title });
          }
        });
      }
    }
    return acc;
  }, []);

  const filteredFlashcards = allFlashcards.filter((entry: { card: Flashcard; lessonTitle: string }) => {
    const query = searchQuery.toLowerCase().trim();

    // If no search query, only show flashcards that were saved individually (Vocab: ...)
    // If searching, search across all available flashcards (including those from full lessons)
    if (!query) {
      return entry.lessonTitle.startsWith('Vocab: ');
    }

    return (
      entry.card.term.toLowerCase().includes(query) ||
      entry.card.definition.toLowerCase().includes(query) ||
      (entry.card.synonyms && entry.card.synonyms.some((s: string) => s.toLowerCase().includes(query)))
    );
  });

  const handleGlobalLookup = async () => {
    const query = searchQuery.trim();
    if (!query) return;

    setIsSearchingGlobal(true);
    try {
      const data = await lookupVocabulary(query);
      setLookupResult(data);
    } catch (err) {
      console.error('Global lookup failed:', err);
      toast.error('Search failed. Please try again.');
    } finally {
      setIsSearchingGlobal(false);
    }
  };

  const handleSaveLookup = async (word: string, imageData?: string) => {
    if (!lookupResult) return;
    try {
      const lessonContent: EnglishLesson = {
        topic: lookupResult.word,
        expert_tips: `Focus on the ${lookupResult.part_of_speech} usage of "${lookupResult.word}". Its phonetic pronunciation is [${lookupResult.phonetic}].`,
        dialogue: [],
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
      toast.success(`"${lookupResult.word}" added to library!`);
      setLookupResult(null);
      setSearchQuery('');
      fetchLibrary(true); // Silent refresh
    } catch (err) {
      console.error('Save failed:', err);
      toast.error('Failed to save to library.');
    }
  };

  const visibleFlashcards = filteredFlashcards.slice(0, displayCount);
  const hasMore = filteredFlashcards.length > displayCount;

  if (loading) {
    return <div className="text-center py-20 text-muted animate-pulse font-medium">Crunching your data...</div>;
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-20 bg-surface rounded-[2.5rem] border border-surfaceHighlight p-12">
        <div className="w-24 h-24 bg-primary/5 rounded-3xl mx-auto flex items-center justify-center mb-8 text-primary/30 border border-primary/10 shadow-inner">
          <BookOpen size={40} />
        </div>
        <h3 className="text-2xl font-black text-white mb-3">Your Library is Waiting</h3>
        <p className="text-muted max-w-sm mx-auto font-medium">Save vocabulary, dialogues, and LeetCode challenges to build your personal knowledge base.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Tab Switcher & Search Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="bg-zinc-900/80 backdrop-blur-xl border border-white/5 p-1.5 rounded-2xl flex gap-1 shadow-2xl">
          <button
            onClick={() => setActiveTab('vocab')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'vocab'
              ? 'bg-primary text-black shadow-lg shadow-primary/20 scale-105'
              : 'text-muted hover:text-white hover:bg-white/5'
              }`}
          >
            <LayoutGrid size={16} />
            <span>Vocabulary</span>
          </button>
          <button
            onClick={() => setActiveTab('list')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'list'
              ? 'bg-primary text-black shadow-lg shadow-primary/20 scale-105'
              : 'text-muted hover:text-white hover:bg-white/5'
              }`}
          >
            <List size={16} />
            <span>Practice Items</span>
          </button>
        </div>

        {activeTab === 'vocab' && (
          <div className="relative w-full md:w-80 group">
            <div className={`absolute inset-y-0 left-4 flex items-center pointer-events-none ${isSearchingGlobal ? 'text-primary' : 'text-zinc-500 group-focus-within:text-primary'} transition-colors`}>
              {isSearchingGlobal ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
            </div>
            <input
              type="text"
              placeholder="Search vocabulary..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setDisplayCount(9); // Reset display count on search
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && filteredFlashcards.length === 0) {
                  handleGlobalLookup();
                }
              }}
              className="w-full bg-surfaceHighlight/30 border border-white/5 rounded-2xl py-3 pl-12 pr-4 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-primary/50 focus:bg-surfaceHighlight/50 transition-all shadow-xl"
            />
          </div>
        )}
      </div>

      {activeTab === 'vocab' ? (
        <div className="space-y-12">
          {filteredFlashcards.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {visibleFlashcards.map((entry, idx) => (
                <FlashcardItem key={entry.card.term} card={entry.card} idx={idx} />
              ))}
            </div>
          ) : (
            <div className="py-20 text-center bg-surfaceHighlight/10 rounded-[2.5rem] border border-white/5 shadow-inner">
              <div className="w-20 h-20 bg-primary/5 rounded-full mx-auto flex items-center justify-center mb-6 text-zinc-700">
                <Search size={40} />
              </div>
              <p className="text-muted font-bold uppercase tracking-widest text-xs mb-8">Not in your capture library</p>

              <div className="flex flex-col items-center gap-4">
                <button
                  onClick={handleGlobalLookup}
                  disabled={isSearchingGlobal || !searchQuery.trim()}
                  className="bg-primary text-black px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] flex items-center gap-3 hover:shadow-[0_0_20px_rgba(var(--primary-rgb),0.4)] transition-all active:scale-95 disabled:opacity-50"
                >
                  {isSearchingGlobal ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Initializing Lingua AI...
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      Lookup "{searchQuery}" with AI
                    </>
                  )}
                </button>
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-zinc-400 text-[10px] font-black uppercase tracking-widest hover:text-white transition-colors"
                >
                  Clear & Show All
                </button>
              </div>
            </div>
          )}

          {hasMore && (
            <div className="flex justify-center pb-12">
              <button
                onClick={() => setDisplayCount(prev => prev + 9)}
                className="group relative px-8 py-4 bg-surfaceHighlight/30 border border-white/5 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] text-primary hover:bg-primary hover:text-black transition-all shadow-xl active:scale-95 overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                <span>Load {Math.min(9, filteredFlashcards.length - displayCount)} More Intelligence Captures</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {items
            .filter(item => !item.title.startsWith('Vocab: '))
            .map((item) => (
              <div
                key={item.id}
                onClick={() => onSelectItem(item)}
                className="bg-surface border border-surfaceHighlight p-6 rounded-3xl hover:border-primary/50 hover:shadow-2xl transition-all cursor-pointer group relative overflow-hidden active:scale-[0.98] flex flex-col h-full"
              >
                <div className="absolute -right-4 -top-4 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-colors" />

                <div className="flex items-start justify-between mb-6">
                  <div className={`p-3 rounded-2xl ${item.type === 'english' ? 'bg-purple-500/10 text-purple-500 border border-purple-500/20' : 'bg-green-500/10 text-green-500 border border-green-500/20'}`}>
                    {item.type === 'english' ? <BookOpen size={20} /> : <Code size={20} />}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-black uppercase tracking-widest">
                    <Clock size={12} />
                    {new Date(item.createdAt || (item as any).created_at).toLocaleDateString()}
                  </div>
                </div>

                <h3 className="font-bold text-white mb-2 text-lg line-clamp-2 group-hover:text-primary transition-colors leading-snug tracking-tight">
                  {item.title}
                </h3>

                <div className="mt-auto pt-6 flex items-center justify-between">
                  <span className="text-[10px] text-muted font-black uppercase tracking-widest">
                    {item.type === 'english' ? 'Content Pack' : 'Algorithm'}
                  </span>
                  <span className="text-[10px] bg-primary/10 px-3 py-1.5 rounded-lg text-primary font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                    Open →
                  </span>
                </div>
              </div>
            ))}
        </div>
      )}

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