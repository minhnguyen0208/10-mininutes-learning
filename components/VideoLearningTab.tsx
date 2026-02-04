import React, { useState, useRef, useEffect } from 'react';
import YouTube from 'react-youtube';
import { Play, Pause, RotateCcw, Type, Volume2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { SpeechService } from '../services/speechService';
import { lookupVocabulary, saveToLibrary } from '../services/apiService';
import { VocabularyLookup, EnglishLesson } from '../types';
import VocabularyLookupView from './VocabularyLookupView';
import { Portal } from './ui/Portal';

interface TranscriptItem {
    text: string;
    start: number;
    duration: number;
}

interface VideoLearningTabProps {
    user: { email: string };
}

export default function VideoLearningTab({ user }: VideoLearningTabProps) {
    const [url, setUrl] = useState('');
    const [videoId, setVideoId] = useState<string | null>(null);
    const [transcript, setTranscript] = useState<TranscriptItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const playerRef = useRef<any>(null);
    const transcriptRef = useRef<HTMLDivElement>(null);

    // Lookup state
    const [searchingWord, setSearchingWord] = useState<string | null>(null);
    const [lookupResult, setLookupResult] = useState<VocabularyLookup | null>(null);

    const handleLookup = async (word: string) => {
        const cleanWord = word.replace(/[.,!?;:"'()\[\]]/g, '').toLowerCase().trim();
        if (!cleanWord || cleanWord.length < 2) return;

        // Pause video during lookup
        if (playerRef.current) {
            playerRef.current.pauseVideo();
        }

        setSearchingWord(cleanWord);
        try {
            const data = await lookupVocabulary(cleanWord);
            setLookupResult(data);
        } catch (err) {
            console.error('Lookup failed:', err);
            toast.error('Lookup failed. Please try again.');
        } finally {
            setSearchingWord(null);
        }
    };

    const handleSaveLookup = async (word: string, imageData?: string) => {
        if (!lookupResult) return;
        try {
            const lessonContent: EnglishLesson = {
                topic: lookupResult.word,
                expert_tips: `Focus on the ${lookupResult.part_of_speech} usage of "${lookupResult.word}".`,
                dialogue: [],
                flashcards: [{
                    term: lookupResult.word,
                    definition: lookupResult.definition,
                    phonetic: lookupResult.phonetic,
                    example: lookupResult.example,
                    imageUrl: imageData || lookupResult.image_data,
                    synonyms: lookupResult.synonyms
                }]
            };
            await saveToLibrary(user.email, 'english', `Vocab: ${lookupResult.word}`, lessonContent);
            toast.success('Saved to your library!');
        } catch (err) {
            console.error('Save failed:', err);
            toast.error('Failed to save.');
        }
    };

    const handleLoadVideo = async () => {
        if (!url) return;
        setLoading(true);
        try {
            const match = url.match(/(?:youtube(?:-nocookie)?\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
            if (match) {
                setVideoId(match[1]);
                toast.loading('Loading video and transcript...', { id: 'load-video' });

                const response = await fetch(`/api/content/youtube-transcript?url=${encodeURIComponent(url)}`);
                if (!response.ok) throw new Error('Failed to fetch transcript');
                const data = await response.json();
                setTranscript(data.transcript);
                toast.success('Video and transcript loaded!', { id: 'load-video' });
            } else {
                toast.error('Invalid YouTube URL');
            }

        } catch (error) {
            toast.error('Could not load video or transcript. Try another video.', { id: 'load-video' });
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const onPlayerReady = (event: any) => {
        playerRef.current = event.target;
    };

    const onPlayerStateChange = (event: any) => {
        setIsPlaying(event.data === 1); // 1 is playing
        if (event.data === 1) {
            SpeechService.stop(); // Stop TTS if video starts playing
        }
    };

    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isPlaying && playerRef.current) {
            interval = setInterval(() => {
                setCurrentTime(playerRef.current.getCurrentTime());
            }, 100);
        }
        return () => clearInterval(interval);
    }, [isPlaying]);

    // Auto-scroll to active transcript line
    useEffect(() => {
        if (transcriptRef.current) {
            const activeItem = transcriptRef.current.querySelector('.active-line');
            if (activeItem) {
                activeItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }, [currentTime]);

    const handleSpeak = (text: string) => {
        if (playerRef.current) {
            playerRef.current.pauseVideo();
        }
        SpeechService.speak(text);
    };

    return (
        <div className="flex flex-col h-full bg-[#0a0a0a] text-white p-6 overflow-hidden">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <span className="p-2 bg-red-500/10 rounded-lg text-red-500">
                    <Play className="w-6 h-6" />
                </span>
                Video Learning
            </h2>

            <div className="flex gap-4 mb-6">
                <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Paste YouTube URL here..."
                    className="flex-1 bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-red-500/50 transition-colors"
                />
                <button
                    onClick={handleLoadVideo}
                    disabled={loading}
                    className="bg-red-500 hover:bg-red-600 text-white font-medium px-6 py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? 'Loading...' : 'Load Video'}
                </button>
            </div>

            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 overflow-hidden">
                {/* Video Player Section */}
                <div className="bg-[#1a1a1a] rounded-2xl p-4 flex flex-col items-center justify-center border border-white/5">
                    {videoId ? (
                        <div className="w-full aspect-video rounded-xl overflow-hidden">
                            <YouTube
                                videoId={videoId}
                                opts={{
                                    width: '100%',
                                    height: '100%',
                                    playerVars: {
                                        autoplay: 1,
                                    },
                                }}
                                onReady={onPlayerReady}
                                onStateChange={onPlayerStateChange}
                                className="w-full h-full"
                            />
                        </div>
                    ) : (
                        <div className="text-white/30 flex flex-col items-center gap-4 w-full px-4">
                            <Play className="w-12 h-12 opacity-20" />
                            <p className="text-sm">Enter a YouTube URL or pick a suggestion below</p>

                            <div className="w-full mt-4 space-y-2">
                                <p className="text-xs text-white/50 uppercase tracking-wider font-bold mb-3">Suggested Videos</p>
                                {[
                                    { title: "TED: The Power of Vulnerability", id: "iCvmsMzlF7o" },
                                    { title: "TED: How Great Leaders Inspire Action", id: "qp0HIF3SfI4" },
                                    { title: "TED: The Puzzle of Motivation", id: "rrkrvAUbU9Y" },
                                    { title: "TED: Your Body Language May Shape Who You Are", id: "Ks-_Mh1QhMc" },
                                ].map((video) => (
                                    <button
                                        key={video.id}
                                        onClick={async () => {
                                            setUrl(`https://www.youtube.com/watch?v=${video.id}`);
                                            setVideoId(video.id);
                                            setLoading(true);
                                            toast.loading('Loading transcript...', { id: 'load-video' });
                                            try {
                                                const res = await fetch(`/api/content/youtube-transcript?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${video.id}`)}`);
                                                const data = await res.json();
                                                setTranscript(data.transcript || []);
                                                toast.success('Transcript loaded!', { id: 'load-video' });
                                            } catch {
                                                toast.error('Could not load transcript', { id: 'load-video' });
                                            } finally {
                                                setLoading(false);
                                            }
                                        }}
                                        className="w-full text-left px-4 py-3 bg-white/5 hover:bg-red-500/10 border border-white/10 hover:border-red-500/30 rounded-xl transition-all group"
                                    >
                                        <span className="text-white/70 group-hover:text-white text-sm">{video.title}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Transcript Section */}
                <div className="bg-[#1a1a1a] rounded-2xl p-6 border border-white/5 flex flex-col overflow-hidden">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-white/80">
                        <Type className="w-5 h-5 text-red-400" />
                        Transcript
                        <span className="text-xs text-white/30 ml-auto">(Click any word to look it up)</span>
                    </h3>

                    <div ref={transcriptRef} className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                        {transcript.length > 0 ? (
                            transcript.map((item, index) => {
                                const isActive = currentTime >= item.start && currentTime < (item.start + item.duration);
                                return (
                                    <motion.div
                                        key={index}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{
                                            opacity: isActive ? 1 : 0.5,
                                            y: 0,
                                            scale: isActive ? 1.02 : 1,
                                            backgroundColor: isActive ? 'rgba(239, 68, 68, 0.1)' : 'transparent'
                                        }}
                                        className={`p-3 rounded-lg transition-all hover:bg-white/5 border-l-4 ${isActive ? 'border-red-500 active-line' : 'border-transparent'} group relative`}
                                    >
                                        <div
                                            className="cursor-pointer"
                                            onClick={() => {
                                                playerRef.current?.seekTo(item.start, true);
                                                playerRef.current?.playVideo();
                                            }}
                                        >
                                            <p className="text-sm leading-relaxed">
                                                {item.text.split(' ').map((word, i) => {
                                                    const clean = word.replace(/[.,!?;:"'()\[\]]/g, '').toLowerCase().trim();
                                                    const isSearchingThis = searchingWord === clean;
                                                    return (
                                                        <span
                                                            key={i}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleLookup(word);
                                                            }}
                                                            className={`cursor-pointer transition-all inline-block mr-1 ${isSearchingThis
                                                                ? 'text-red-400 animate-pulse'
                                                                : 'hover:text-red-400 hover:underline underline-offset-4 decoration-red-400/50'}`}
                                                        >
                                                            {word}
                                                        </span>
                                                    );
                                                })}
                                            </p>
                                            <span className="text-xs text-white/30 mt-1 block">
                                                {Math.floor(item.start / 60)}:{Math.floor(item.start % 60).toString().padStart(2, '0')}
                                            </span>
                                        </div>

                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleSpeak(item.text);
                                            }}
                                            className="absolute top-2 right-2 p-2 bg-white/10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-primary/20 hover:text-primary"
                                            title="Read Aloud"
                                        >
                                            <Volume2 size={14} />
                                        </button>
                                    </motion.div>
                                );
                            })
                        ) : (
                            <div className="text-center text-white/30 py-10">
                                {videoId ? "No transcript available for this video." : "Transcript will appear here."}
                            </div>
                        )}
                    </div>
                </div>
            </div>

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
}
