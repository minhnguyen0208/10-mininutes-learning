import React, { useEffect, useState } from 'react';
import { onboardUser, upgradePremium } from './services/apiService';
import { getUser, saveUser } from './services/storageService';
import { UserProfile, SavedItem } from './types';
import { Onboarding } from './components/Onboarding';
import { EnglishTab } from './components/EnglishTab';
import { LeetCodeTab } from './components/LeetCodeTab';
import { TodoTab } from './components/TodoTab';
import { LibraryTab } from './components/LibraryTab';
import { LibraryDetail } from './components/LibraryDetail';
import { PremiumModal } from './components/PremiumModal';
import { LayoutDashboard, Code2, BookMarked, LogOut, Lock, Calendar, Zap, Mic, Video } from 'lucide-react';
import { Toast, ToastProps } from './components/ui/Toast';
import { GameTab } from './components/GameTab';
import { SpeechAgentTab } from './components/SpeechAgentTab';
import VideoLearningTab from './components/VideoLearningTab';
import { Toaster } from 'react-hot-toast';

type Tab = 'english' | 'leetcode' | 'todo' | 'library' | 'game' | 'speech' | 'video';

const App = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [selectedItem, setSelectedItem] = useState<SavedItem | null>(null);
  const [showPremium, setShowPremium] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: ToastProps['type'] } | null>(null);
  const [speechContext, setSpeechContext] = useState<{ topic: string; context: string } | null>(null);

  const isTabRestricted = (tab: Tab) => {
    if (!user) return false;
    const restrictedTabs: Tab[] = ['game', 'speech'];
    return restrictedTabs.includes(tab) && !user.isPremium && !user.isMaster;
  };

  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const hash = window.location.hash.replace('#', '') as Tab;
    const validTabs: Tab[] = ['english', 'leetcode', 'todo', 'library', 'game', 'speech', 'video'];
    return validTabs.includes(hash) ? hash : 'library';
  });

  // Handle initial restricted tab and redirect to #library if no hash
  useEffect(() => {
    if (user) {
      if (isTabRestricted(activeTab)) {
        setActiveTab('library');
        window.location.hash = 'library';
      } else if (!window.location.hash) {
        window.location.hash = 'library';
      }
    }
  }, [user]);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '') as Tab;
      const validTabs: Tab[] = ['english', 'leetcode', 'todo', 'library', 'game', 'speech', 'video'];
      if (validTabs.includes(hash)) {
        if (isTabRestricted(hash)) {
          setShowPremium(true);
          window.location.hash = activeTab;
          return;
        }
        setActiveTab(hash);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [user, activeTab]);

  const showToast = (message: string, type: ToastProps['type'] = 'info') => {
    setToast({ message, type });
  };

  useEffect(() => {
    const loadedUser = getUser();
    if (loadedUser) setUser(loadedUser);

    // Initialize speech service to pre-warm voices
    import('./services/speechService').then(({ SpeechService }) => {
      SpeechService.init();
    });
  }, []);

  const handleOnboardingComplete = async (profile: UserProfile) => {
    try {
      const userWithEmail = await onboardUser(profile.email, profile.level, profile.stack);
      saveUser(userWithEmail);
      setUser(userWithEmail);
    } catch (error) {
      alert("Failed to onboard. Please check if the backend is running.");
      console.error(error);
    }
  };

  const handleUpgrade = async () => {
    if (!user) return;
    try {
      const updatedUser = await upgradePremium(user.email);
      saveUser(updatedUser);
      setUser(updatedUser);
      setShowPremium(false);
      alert("Welcome to Premium! Unlimited saves unlocked.");
    } catch (error) {
      alert("Upgrade failed.");
    }
  };

  const handleUserUpdate = () => {
    const updated = getUser();
    if (updated) setUser(updated);
  }

  const handleLogout = () => {
    localStorage.removeItem('10md_user');
    setUser(null);
    setActiveTab('english');
    window.location.hash = '';
  }

  const handleTabChange = (tab: Tab) => {
    if (isTabRestricted(tab)) {
      setShowPremium(true);
      return;
    }
    setActiveTab(tab);
    setSelectedItem(null); // Clear selection when switching tabs
    window.location.hash = tab;
    if (tab !== 'speech') setSpeechContext(null); // Clear context if navigating away from speech manually? Or keep it? Let's clear it.
  }

  const handleStartPractice = (topic: string, context: string) => {
    setSpeechContext({ topic, context });
    handleTabChange('speech');
  }

  if (!user) {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  const NavItem = ({ id, icon: Icon, label }: { id: Tab, icon: any, label: string }) => {
    const restricted = isTabRestricted(id);
    return (
      <button
        onClick={() => handleTabChange(id)}
        className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${activeTab === id
          ? 'bg-primary/10 text-primary font-medium'
          : restricted
            ? 'text-zinc-600 cursor-not-allowed opacity-60'
            : 'text-muted hover:bg-surfaceHighlight hover:text-white'
          }`}
      >
        <div className="flex items-center gap-3">
          <Icon size={20} />
          <span>{label}</span>
        </div>
        {restricted && <Lock size={14} className="text-yellow-500/50" />}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-background text-text flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-64 border-r border-surfaceHighlight bg-surface sticky top-0 h-screen p-4">
        <div className="flex items-center gap-3 px-4 mb-8 mt-2">
          <div className="w-8 h-8 bg-gradient-to-tr from-primary to-purple-500 rounded-lg" />
          <span className="font-bold text-lg tracking-tight">10-Minute Dev</span>
        </div>

        <nav className="space-y-2 flex-1">
          <NavItem id="english" icon={LayoutDashboard} label="English Practice" />
          <NavItem id="leetcode" icon={Code2} label="LeetCode Daily" />
          <NavItem id="library" icon={BookMarked} label="My Library" />
          <NavItem id="todo" icon={Calendar} label="Focus Todo" />
          <NavItem id="game" icon={Zap} label="Vocabulary Rain" />
          <NavItem id="speech" icon={Mic} label="AI Speech Tutor" />
          <NavItem id="video" icon={Video} label="Video Learning" />
        </nav>

        <div className="border-t border-surfaceHighlight pt-4 mt-4">
          <div className="px-4 py-3 bg-surfaceHighlight/30 rounded-xl mb-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">
                {user.level[0]}
              </div>
              <div>
                <p className="text-sm font-medium text-white">{user.stack} Dev</p>
                <p className="text-xs text-muted">{user.level}</p>
              </div>
            </div>
            {user.isMaster && (
              <div className="text-xs text-primary font-bold animate-pulse">Master Account</div>
            )}
            {!user.isPremium && !user.isMaster && (
              <div
                onClick={() => setShowPremium(true)}
                className="text-xs text-yellow-500 flex items-center gap-1 cursor-pointer hover:underline"
              >
                <Lock size={12} />
                <span>Free Plan ({user.savedCount}/3)</span>
              </div>
            )}
            {user.isPremium && !user.isMaster && (
              <div className="text-xs text-green-500 font-medium">Premium Member</div>
            )}
          </div>

          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-muted hover:text-red-400 transition-colors">
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <header className="md:hidden flex items-center justify-between p-4 border-b border-surfaceHighlight bg-surface">
          <span className="font-bold">10-Minute Dev</span>
          <div className="flex gap-4 text-xs font-mono overflow-x-auto no-scrollbar mask-gradient-right pr-4">
            <button onClick={() => handleTabChange('english')} className={`flex-shrink-0 ${activeTab === 'english' ? 'text-primary' : 'text-muted'}`}>ENG</button>
            <button onClick={() => handleTabChange('leetcode')} className={`flex-shrink-0 ${activeTab === 'leetcode' ? 'text-primary' : 'text-muted'}`}>CODE</button>
            <button onClick={() => handleTabChange('library')} className={`flex-shrink-0 ${isTabRestricted('library') ? 'text-zinc-700' : (activeTab === 'library' ? 'text-primary' : 'text-muted')}`}>LIB</button>
            <button onClick={() => handleTabChange('todo')} className={`flex-shrink-0 ${isTabRestricted('todo') ? 'text-zinc-700' : (activeTab === 'todo' ? 'text-primary' : 'text-muted')}`}>TODO</button>
            <button onClick={() => handleTabChange('game')} className={`flex-shrink-0 ${isTabRestricted('game') ? 'text-zinc-700' : (activeTab === 'game' ? 'text-primary' : 'text-muted')}`}>PLAY</button>
            <button onClick={() => handleTabChange('speech')} className={`flex-shrink-0 ${isTabRestricted('speech') ? 'text-zinc-700' : (activeTab === 'speech' ? 'text-primary' : 'text-muted')}`}>MIC</button>
            <button onClick={() => handleTabChange('video')} className={`flex-shrink-0 ${activeTab === 'video' ? 'text-primary' : 'text-muted'}`}>VIDEO</button>
          </div>
        </header>

        <div className="max-w-5xl mx-auto px-3 py-4 md:p-8">
          {activeTab === 'english' && (
            <EnglishTab
              user={user}
              onShowPremium={() => setShowPremium(true)}
              onUpdateUser={handleUserUpdate}
              onShowToast={showToast}
            />
          )}
          {activeTab === 'leetcode' && (
            <LeetCodeTab
              user={user}
              onShowPremium={() => setShowPremium(true)}
              onUpdateUser={handleUserUpdate}
              onShowToast={showToast}
            />
          )}
          {activeTab === 'todo' && (
            <TodoTab
              user={user}
              onShowPremium={() => setShowPremium(true)}
              onShowToast={showToast}
              onStartPractice={handleStartPractice}
            />
          )}
          {activeTab === 'library' && (
            selectedItem ? (
              <LibraryDetail
                item={selectedItem}
                onBack={() => setSelectedItem(null)}
                onShowToast={showToast}
              />
            ) : (
              <LibraryTab
                user={user}
                onSelectItem={(item) => setSelectedItem(item)}
              />
            )
          )}
          {activeTab === 'game' && (
            <div className="h-[calc(100vh-4rem)]">
              <GameTab user={user} />
            </div>
          )}
          {activeTab === 'speech' && (
            <div className="h-[calc(100vh-8rem)]">
              <SpeechAgentTab user={user} initialContext={speechContext} />
            </div>
          )}
          {activeTab === 'video' && (
            <div className="h-[calc(100vh-4rem)]">
              <VideoLearningTab user={user} />
            </div>
          )}
        </div>
      </main>

      <PremiumModal
        isOpen={showPremium}
        onClose={() => setShowPremium(false)}
        onUpgrade={handleUpgrade}
      />

      <Toaster
        position="top-right"
        containerStyle={{
          zIndex: 99999,
        }}
        toastOptions={{
          style: {
            background: '#1A1B1E',
            color: '#fff',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '1rem',
          },
        }}
      />
      <Toast
        isVisible={!!toast}
        message={toast?.message || ''}
        type={toast?.type || 'info'}
        onClose={() => setToast(null)}
      />
    </div>
  );
};

export default App;