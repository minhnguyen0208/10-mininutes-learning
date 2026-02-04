import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { DevLevel, TechStack, UserProfile } from '../types';
import { Button } from './ui/Button';
import { Code, Terminal, Layers } from 'lucide-react';

interface OnboardingProps {
  onComplete: (profile: UserProfile) => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [email, setEmail] = useState('');
  const [level, setLevel] = useState<DevLevel>('Junior');
  const [stack, setStack] = useState<TechStack>('Frontend');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    if (!email) {
      setError("Email is required");
      return;
    }
    setError(null);
    const newProfile: UserProfile = {
      email,
      level,
      stack,
      isPremium: false,
      savedCount: 0,
    };
    onComplete(newProfile);
  };

  return (
    <div className="fixed inset-0 bg-background flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-surface border border-surfaceHighlight rounded-2xl p-8 shadow-2xl"
      >
        <div className="text-center mb-8">
          <div className="mx-auto w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4 text-primary">
            <Terminal size={24} />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Welcome to 10-Minute Dev</h1>
          <p className="text-muted">Setup your profile to get personalized daily practice.</p>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-muted mb-3">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="developer@example.com"
              className={`w-full bg-surfaceHighlight border rounded-lg p-3 text-white placeholder:text-zinc-600 outline-none transition-all ${error
                  ? 'border-red-500/50 focus:border-red-500'
                  : 'border-transparent focus:border-primary'
                }`}
            />
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: error ? 'auto' : 0, opacity: error ? 1 : 0 }}
              className="overflow-hidden"
            >
              <p className="text-red-500 text-xs mt-2 font-medium flex items-center gap-1">
                {error}
              </p>
            </motion.div>
          </div>

          <div>
            <label className="block text-sm font-medium text-muted mb-3">Experience Level</label>
            <div className="grid grid-cols-3 gap-2">
              {(['Junior', 'Mid-Level', 'Senior'] as DevLevel[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setLevel(l)}
                  className={`p-2 rounded-lg text-sm border transition-all ${level === l
                    ? 'bg-primary/20 border-primary text-primary'
                    : 'bg-surfaceHighlight border-transparent text-muted hover:bg-zinc-700'
                    }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-muted mb-3">Target Stack</label>
            <div className="grid grid-cols-3 gap-2">
              {(['Frontend', 'Backend', 'Fullstack'] as TechStack[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setStack(s)}
                  className={`p-2 rounded-lg text-sm border transition-all flex flex-col items-center gap-1 ${stack === s
                    ? 'bg-primary/20 border-primary text-primary'
                    : 'bg-surfaceHighlight border-transparent text-muted hover:bg-zinc-700'
                    }`}
                >
                  {s === 'Frontend' && <Layers size={16} />}
                  {s === 'Backend' && <Terminal size={16} />}
                  {s === 'Fullstack' && <Code size={16} />}
                  {s}
                </button>
              ))}
            </div>
          </div>

          <Button onClick={handleSubmit} className="w-full py-3">
            Start Coding
          </Button>
        </div>
      </motion.div>
    </div>
  );
};