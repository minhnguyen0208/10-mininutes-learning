import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, BookOpen, Bookmark, X, Sparkles, ImageIcon, Loader2 } from 'lucide-react';
import { VocabularyLookup } from '../types';
import { generateImage } from '../services/apiService';

interface VocabularyLookupViewProps {
    data: VocabularyLookup;
    onClose: () => void;
    onSave?: (word: string, imageData?: string) => void;
}

const VocabularyLookupView: React.FC<VocabularyLookupViewProps> = ({ data, onClose, onSave }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [isDefinitionExpanded, setIsDefinitionExpanded] = useState(false);
    const [image, setImage] = useState<string | null>(data.image_data || null);
    const [loadingImage, setLoadingImage] = useState(!data.image_data);

    useEffect(() => {
        if (!image) {
            const fetchImage = async () => {
                setLoadingImage(true);
                try {
                    const prompt = `A minimalist vector illustration for the word '${data.word}': ${data.definition}`;
                    const result = await generateImage(prompt);
                    if (result) setImage(result);
                } catch (e) {
                    console.error('Failed to lazy load image', e);
                } finally {
                    setLoadingImage(false);
                }
            };
            fetchImage();
        }
    }, [data.word, data.definition, image]);

    const handlePlayAudio = () => {
        if (isPlaying) return;
        const utterance = new SpeechSynthesisUtterance(data.word);
        utterance.lang = 'en-US';
        utterance.onstart = () => setIsPlaying(true);
        utterance.onend = () => setIsPlaying(false);
        window.speechSynthesis.speak(utterance);
    };

    const synonyms = data.synonyms || [];

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="w-full max-w-sm bg-surface backdrop-blur-2xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl !max-h-[70vh] flex flex-col my-auto relative"
            style={{ maxHeight: '70vh' }}
        >
            {/* Scrollable Content */}
            <div className="overflow-y-auto custom-scrollbar flex-1 min-h-0">
                {/* Header / Image Section */}
                <div className="relative h-28 md:h-44 bg-primary/10 flex items-center justify-center overflow-hidden shrink-0">
                    {loadingImage ? (
                        <div className="flex flex-col items-center gap-2">
                            <Loader2 size={24} className="text-primary animate-spin" />
                            <span className="text-[10px] uppercase tracking-widest font-black text-primary/40">Visualizing...</span>
                        </div>
                    ) : image ? (
                        <motion.img
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            src={image}
                            alt={data.word}
                            className="w-full h-full object-contain p-4 drop-shadow-[0_0_15px_rgba(var(--primary-rgb),0.2)]"
                        />
                    ) : (
                        <div className="flex flex-col items-center text-primary/30">
                            <ImageIcon size={32} />
                            <span className="text-[10px] mt-2 uppercase tracking-widest font-bold">Concept Sketch</span>
                        </div>
                    )}

                    {/* Overlay Controls */}
                    <div className="absolute top-3 right-3 flex gap-2">
                        <button
                            onClick={onClose}
                            className="p-1.5 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-full text-white/70 hover:text-white transition-all border border-white/10 shadow-lg"
                        >
                            <X size={16} />
                        </button>
                    </div>

                    <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-surface to-transparent">
                        <div className="flex items-center gap-2">
                            <Sparkles size={12} className="text-primary" />
                            <span className="text-[10px] text-primary uppercase font-black tracking-widest">AI Content Suite</span>
                        </div>
                    </div>
                </div>

                {/* Content Section */}
                <div className="p-4 space-y-4">
                    <div>
                        <div className="flex items-center justify-between mb-1">
                            <h2 className="text-2xl font-black text-white capitalize tracking-tighter">{data.word}</h2>
                            <button
                                onClick={handlePlayAudio}
                                className={`p-2.5 rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-black transition-all shadow-lg ${isPlaying ? 'animate-pulse' : ''}`}
                            >
                                <Volume2 size={18} />
                            </button>
                        </div>
                        <div className="flex items-center gap-3 text-muted">
                            <span className="font-mono text-[10px] bg-white/5 px-2 py-1 rounded border border-white/5 uppercase tracking-widest font-bold tabular-nums">[{data.phonetic}]</span>
                            <span className="text-[10px] font-black uppercase tracking-widest text-primary/40">({data.part_of_speech})</span>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="p-3 bg-white/5 rounded-xl border border-white/5 hover:border-white/10 transition-colors group">
                            <div className="flex items-center gap-2 text-primary/60 mb-2">
                                <BookOpen size={12} />
                                <span className="text-[10px] uppercase font-black tracking-widest">Linguist Definition</span>
                            </div>
                            <p
                                className="text-xs text-white/80 font-medium leading-relaxed"
                                style={{
                                    display: '-webkit-box',
                                    WebkitLineClamp: isDefinitionExpanded ? 'unset' : 3,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden'
                                }}
                            >
                                {data.definition}
                            </p>
                            {data.definition.length > 80 && (
                                <button
                                    onClick={() => setIsDefinitionExpanded(!isDefinitionExpanded)}
                                    className="text-[10px] text-primary/60 hover:text-primary mt-2 font-black uppercase tracking-widest transition-colors"
                                >
                                    {isDefinitionExpanded ? 'Collapse' : 'Expand View'}
                                </button>
                            )}
                        </div>

                        <div className="p-3 bg-primary/5 rounded-xl border border-primary/10">
                            <div className="flex items-center gap-2 text-primary/60 mb-2">
                                <Sparkles size={12} />
                                <span className="text-[10px] uppercase font-black tracking-widest">Context Usage</span>
                            </div>
                            <p className="text-xs text-zinc-300 italic font-medium leading-relaxed">
                                "{data.example}"
                            </p>
                        </div>
                    </div>

                    {synonyms.length > 0 && (
                        <div className="pt-2">
                            <div className="flex items-center gap-2 mb-3">
                                <span className="text-[9px] text-muted-foreground uppercase font-black tracking-[0.2em] text-white/20">Synonyms</span>
                                <div className="h-px flex-1 bg-white/5" />
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {synonyms.map((syn, idx) => (
                                    <span
                                        key={idx}
                                        className="px-2.5 py-1 bg-white/5 hover:bg-primary/20 hover:text-primary hover:border-primary/30 border border-white/5 rounded-lg text-[10px] font-bold text-white/50 transition-all cursor-default"
                                    >
                                        {syn}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Sticky Footer */}
            <div className="p-4 bg-surface border-t border-white/5 shrink-0">
                <button
                    onClick={() => onSave?.(data.word, image || undefined)}
                    className="w-full h-12 bg-primary text-black font-black uppercase tracking-widest rounded-xl flex items-center justify-center gap-3 hover:shadow-[0_0_30px_rgba(var(--primary-rgb),0.4)] transition-all active:scale-95 text-xs group"
                >
                    <Bookmark size={16} className="group-hover:fill-current" />
                    Archive to Library
                </button>
            </div>
        </motion.div>
    );
};

export default VocabularyLookupView;
