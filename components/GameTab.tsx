import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserProfile, SavedItem } from '../types';
import { getLibrary } from '../services/apiService';
import { Play, RotateCcw, Zap, Heart, Trophy, Target, AlertCircle } from 'lucide-react';
import { Button } from './ui/Button';

interface FallingWord {
    id: string;
    text: string;
    x: number;
    y: number;
    speed: number;
}

interface GameTabProps {
    user: UserProfile;
}

const DEFAULT_WORDS = [
    "asynchronous", "deployment", "infrastructure", "middleware", "scalability",
    "optimization", "redundancy", "authentication", "concurrency", "bottleneck",
    "repository", "framework", "distributed", "interface", "protocol"
];

// Helper components for rendering
const StatCard: React.FC<{ icon: React.ElementType; label: string; value: string | number; color: string }> = ({ icon: Icon, label, value, color }) => (
    <div className="bg-surface border border-surfaceHighlight p-3 rounded-xl flex items-center gap-3">
        <div className={`p-2 rounded-lg ${color === 'yellow' ? 'bg-yellow-500/10 text-yellow-500' : color === 'red' ? 'bg-red-500/10 text-red-500' : color === 'primary' ? 'bg-primary/10 text-primary' : 'bg-white/5 text-muted'}`}>
            <Icon size={18} />
        </div>
        <div>
            <p className="text-[9px] text-muted font-bold uppercase tracking-widest">{label}</p>
            <p className="text-lg font-black text-white">{value}</p>
        </div>
    </div>
);

const WordItem: React.FC<{ word: FallingWord; isTarget: boolean }> = ({ word, isTarget }) => (
    <motion.div
        initial={{ opacity: 0 }}
        animate={{
            opacity: 1,
            top: `${word.y}%`,
            left: `${word.x}%`
        }}
        className="absolute transition-all duration-75 pointer-events-none"
    >
        {/* Rain Trail */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-20 bg-gradient-to-t from-primary/50 to-transparent -translate-y-full" />

        <div className={`px-3 py-1 rounded-full border backdrop-blur-sm flex items-center gap-2 shadow-lg ${isTarget
            ? 'bg-primary/20 border-primary shadow-[0_0_20px_rgba(59,130,246,0.5)]'
            : 'bg-surfaceHighlight/40 border-white/10'
            }`}>
            <span className="text-sm font-black tracking-tight text-white uppercase italic">
                {word.text}
            </span>
        </div>
    </motion.div>
);


export const GameTab: React.FC<GameTabProps> = ({ user }) => {
    const [gameState, setGameState] = useState<'IDLE' | 'PLAYING' | 'GAMEOVER'>('IDLE');
    const [words, setWords] = useState<FallingWord[]>([]);
    const [inputValue, setInputValue] = useState("");
    const [score, setScore] = useState(0);
    const [lives, setLives] = useState(5);
    const [level, setLevel] = useState(1);
    const [targetWordId, setTargetWordId] = useState<string | null>(null);
    const [vocabPool, setVocabPool] = useState<string[]>(DEFAULT_WORDS);
    const [highScore, setHighScore] = useState(0);
    const [splashes, setSplashes] = useState<{ id: string; x: number }[]>([]);
    const [pops, setPops] = useState<{ id: string; x: number; y: number; text: string; color: string }[]>([]);

    const gameAreaRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const lastWordSpawnTime = useRef<number>(0);
    const requestRef = useRef<number>();

    // Load vocab from library
    useEffect(() => {
        const fetchVocab = async () => {
            try {
                const library = await getLibrary(user.email);
                const extracted: string[] = [];
                library.forEach(item => {
                    if (item.type === 'english') {
                        // Extract words from narrative if possible, or just use the topic/title
                        // For now we use the title and any obvious vocab
                        extracted.push(item.title);
                    }
                });
                if (extracted.length > 5) {
                    setVocabPool(extracted);
                }
            } catch (e) {
                console.error("Failed to fetch library for game", e);
            }
        };
        fetchVocab();

        const savedHigh = localStorage.getItem(`10md_highscore_${user.email}`);
        if (savedHigh) setHighScore(parseInt(savedHigh));
    }, [user.email]);

    const spawnWord = useCallback(() => {
        const text = vocabPool[Math.floor(Math.random() * vocabPool.length)];
        const newWord: FallingWord = {
            id: Math.random().toString(36).substr(2, 9),
            text: text.toLowerCase().replace(/[^a-z]/g, ''), // Clean for typing
            x: Math.random() * 80 + 10, // 10% to 90% width
            y: -20,
            speed: 0.1 + (level * 0.08) + Math.random() * 0.1 // Much slower base
        };
        setWords(prev => [...prev, newWord]);
        lastWordSpawnTime.current = Date.now();
    }, [vocabPool, level]);

    const updateGame = useCallback(() => {
        if (gameState !== 'PLAYING') return;

        setWords(prev => {
            const nextWords: FallingWord[] = [];
            let livesLost = 0;

            for (const word of prev) {
                const nextY = word.y + word.speed;
                if (nextY > 95) { // Hit the skyline
                    livesLost++;
                    setSplashes(s => [...s, { id: Math.random().toString(), x: word.x }]);
                    if (word.id === targetWordId) setTargetWordId(null);
                } else {
                    nextWords.push({ ...word, y: nextY });
                }
            }

            if (livesLost > 0) {
                setLives(l => {
                    const next = l - livesLost;
                    if (next <= 0) {
                        setGameState('GAMEOVER');
                        return 0;
                    }
                    return next;
                });
            }

            return nextWords;
        });

        // Cleanup splashes after 1s
        if (splashes.length > 5) setSplashes(s => s.slice(-5));
        if (pops.length > 5) setPops(p => p.slice(-5));

        // Spawn logic
        const spawnDelay = Math.max(1200, 4500 - (level * 400)); // Slower initial spawn
        if (Date.now() - lastWordSpawnTime.current > spawnDelay) {
            spawnWord();
        }

        requestRef.current = requestAnimationFrame(updateGame);
    }, [gameState, level, spawnWord, targetWordId, splashes.length, pops.length]);

    useEffect(() => {
        if (gameState === 'PLAYING') {
            requestRef.current = requestAnimationFrame(updateGame);
        } else {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
        }
        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
        };
    }, [gameState, updateGame]);

    const processWin = (target: FallingWord) => {
        // SUCCESS
        setPops(p => [...p, { id: Math.random().toString(), x: target.x, y: target.y, text: `+${target.text.length * 10}`, color: 'text-primary' }]);
        setWords(prev => prev.filter(w => w.id !== target.id));
        setScore(s => {
            const news = s + target.text.length * 10;
            if (news > highScore) {
                setHighScore(news);
                localStorage.setItem(`10md_highscore_${user.email}`, news.toString());
            }
            return news;
        });
        setTargetWordId(null);
        setInputValue("");

        if (Math.floor((score + target.text.length * 10) / 500) > Math.floor(score / 500)) {
            setLevel(l => l + 1);
            setPops(p => [...p, { id: 'lvl', x: 50, y: 30, text: `LEVEL ${level + 1}`, color: 'text-yellow-500' }]);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value.toLowerCase();
        setInputValue(val);

        if (val.length === 0) {
            setTargetWordId(null);
            return;
        }

        let currentTargetId = targetWordId;
        if (!currentTargetId) {
            // Find a word starting with this letter
            const match = words.find(w => w.text.startsWith(val));
            if (match) {
                setTargetWordId(match.id);
                currentTargetId = match.id;
            }
        }

        // Auto-submit check
        if (currentTargetId) {
            const target = words.find(w => w.id === currentTargetId);
            if (target && val === target.text) {
                processWin(target);
            }
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            const target = words.find(w => w.id === targetWordId);
            if (target && inputValue.trim().toLowerCase() === target.text) {
                processWin(target);
            } else {
                // WRONG
                if (inputValue.length > 0) {
                    setPops(p => [...p, { id: Math.random().toString(), x: 50, y: 80, text: "TYPO!", color: 'text-red-500' }]);
                }
            }
        }
    };

    const startGame = () => {
        setWords([]);
        setScore(0);
        setLives(5);
        setLevel(1);
        setGameState('PLAYING');
        setTargetWordId(null);
        setInputValue("");
        setTimeout(() => inputRef.current?.focus(), 100);
    };

    return (
        <div className="h-full flex flex-col gap-4 select-none relative overflow-hidden">
            {/* Background Effects */}
            <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-primary/5 pointer-events-none" />

            {/* Header Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 z-10">
                <StatCard icon={Trophy} label="Score" value={score} color="yellow" />
                <StatCard icon={Heart} label="Lives" value={lives} color="red" />
                <StatCard icon={Zap} label="Level" value={level} color="primary" />
                <StatCard icon={Trophy} label="Best" value={highScore} color="zinc" />
            </div>

            {/* Game Canvas Area */}
            <div
                ref={gameAreaRef}
                className="flex-1 bg-black/40 border border-surfaceHighlight rounded-3xl relative overflow-hidden backdrop-blur-md shadow-2xl"
            >
                {/* City Skyline Shadow */}
                <div className="absolute bottom-0 w-full h-16 bg-gradient-to-t from-primary/10 to-transparent z-0 flex items-end justify-center gap-1 opacity-20">
                    {[...Array(20)].map((_, i) => (
                        <div key={i} className="w-4 bg-primary rounded-t-sm" style={{ height: `${10 + Math.sin(i * 0.5) * 40}%` }} />
                    ))}
                </div>

                <AnimatePresence>
                    {gameState === 'IDLE' && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 z-20 flex flex-col items-center justify-center p-8 text-center"
                        >
                            <div className="p-6 bg-primary/10 rounded-full mb-6">
                                <Zap size={64} className="text-primary animate-pulse" />
                            </div>
                            <h2 className="text-2xl md:text-4xl font-black text-white mb-4 tracking-tighter">Vocabulary Rain</h2>
                            <p className="text-muted max-w-sm mb-8">Type the falling words before they hit the Ground. Higher levels = Faster speed.</p>
                            <Button onClick={startGame} className="h-16 px-10 rounded-2xl gap-3">
                                <Play size={24} fill="currentColor" />
                                <span className="font-black uppercase text-xl">Start Mission</span>
                            </Button>
                        </motion.div>
                    )}

                    {gameState === 'GAMEOVER' && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="absolute inset-0 z-30 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center"
                        >
                            <div className="p-6 bg-red-500/10 rounded-full mb-6">
                                <AlertCircle size={64} className="text-red-500" />
                            </div>
                            <h2 className="text-5xl font-black text-white mb-2 tracking-tighter uppercase italic text-red-500">System Failed</h2>
                            <p className="text-xl font-bold text-white mb-8">Mission Score: {score}</p>
                            <Button onClick={startGame} variant="outline" className="h-16 px-10 rounded-2xl gap-3 border-white/20 text-white hover:bg-white/5">
                                <RotateCcw size={24} />
                                <span className="font-black uppercase text-xl">Reboot Interface</span>
                            </Button>
                        </motion.div>
                    )}

                    {/* Words */}
                    {words.map(word => (
                        <WordItem key={word.id} word={word} isTarget={word.id === targetWordId} />
                    ))}

                    {/* Splashes */}
                    {splashes.map(s => (
                        <motion.div
                            key={s.id}
                            initial={{ scale: 0, opacity: 1 }}
                            animate={{ scale: 2, opacity: 0 }}
                            transition={{ duration: 0.5 }}
                            className="absolute bottom-0 w-8 h-8 rounded-full bg-red-500/20 border border-red-500"
                            style={{ left: `${s.x}%`, marginLeft: '-1rem' }}
                        />
                    ))}

                    {/* Pops */}
                    {pops.map(p => (
                        <motion.div
                            key={p.id}
                            initial={{ y: 0, opacity: 1 }}
                            animate={{ y: -50, opacity: 0 }}
                            transition={{ duration: 0.8 }}
                            className={`absolute font-black text-2xl pointer-events-none z-30 ${p.color}`}
                            style={{ left: `${p.x}%`, top: `${p.y}%`, transform: `translateX(-50%)` }}
                        >
                            {p.text}
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            {/* Input Center */}
            <div className="z-10 bg-surface/80 backdrop-blur-xl border border-surfaceHighlight p-4 md:p-6 rounded-2xl flex flex-col items-center gap-4 shadow-2xl">
                <div className="w-full flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                            <Target size={18} />
                        </div>
                        <div>
                            <p className="text-[9px] text-muted font-bold uppercase tracking-widest">Target Acquisition</p>
                            <p className="text-sm font-bold text-white leading-none">
                                {targetWordId ? words.find(w => w.id === targetWordId)?.text.toUpperCase() : "NO TARGET LOCK"}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="w-full relative group">
                    <input
                        ref={inputRef}
                        type="text"
                        value={inputValue}
                        onChange={handleInputChange}
                        onKeyDown={handleKeyDown}
                        placeholder={gameState === 'PLAYING' ? "TYPE & ENTER..." : "START GAME..."}
                        disabled={gameState !== 'PLAYING'}
                        className={`w-full h-14 md:h-16 bg-black/50 border-2 rounded-xl px-6 text-xl font-black text-white tracking-widest placeholder:text-muted transition-all text-center focus:outline-none focus:ring-4 ${targetWordId
                            ? 'border-primary ring-primary/20'
                            : 'border-surfaceHighlight focus:border-white/20 ring-white/5'
                            }`}
                    />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none opacity-40">
                        <div className="px-2 py-1 rounded bg-white/5 border border-white/10 text-[10px] font-bold text-muted">ENTER</div>
                    </div>
                </div>
            </div>
        </div>
    );
};
