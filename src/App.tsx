/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Disciplines from './components/Disciplines';
import Statistics from './components/Statistics';
import Settings from './components/Settings';
import Profile from './components/Profile';
import Inbox from './components/Inbox';
import CommandPalette from './components/CommandPalette';
import FocusMode from './components/FocusMode';
import TaskSidebar from './components/TaskSidebar';
import Onboarding from './components/Onboarding';
import UserMenu from './components/UserMenu';
import ChangelogModal from './components/ChangelogModal';
import Header from './components/Header';
import HeartsBackground from './components/HeartsBackground';
import StarsBackground from './components/StarsBackground';
import { useBrowserEngagement } from './hooks/useBrowserEngagement';
import { motion, AnimatePresence } from 'motion/react';
import { Discipline, Tab, Task } from './types';
import { LayoutDashboard, CheckSquare, BarChart2, Settings as SettingsIcon, Moon, Star, Sparkles, User, Heart } from 'lucide-react';
import confetti from 'canvas-confetti';
import { syncToSheets, pullFromSheets } from './sheets';
import { useTheme } from './ThemeContext';
import { useGlobalAudio } from './AudioContext';

const APP_VERSION = '1.9';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [isInboxOpen, setIsInboxOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [commandPaletteMode, setCommandPaletteMode] = useState<'root' | 'themes'>('root');
  const [isTaskSidebarOpen, setIsTaskSidebarOpen] = useState(false);
  const [focusTask, setFocusTask] = useState<Task | 'free' | null>(null);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [isHydrating, setIsHydrating] = useState(true);
  const [showChangelog, setShowChangelog] = useState(false);

  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);
  const [stats, setStats] = useState({ weeklyGoal: 10, dailyMinutes: {}, disciplineMinutes: {} });
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [isStorageLoaded, setIsStorageLoaded] = useState(false);
  const { theme, setTheme, actualTheme, showBackgroundEffects } = useTheme();

  const { activeSounds, stopAll } = useGlobalAudio();
  const isAudioPlaying = Object.values(activeSounds).some((s: any) => s.isPlaying);

  useBrowserEngagement({
    isActive: false,
    actualTheme,
    disabled: !!focusTask
  });

  useEffect(() => {
    const loadStorage = () => {
      try {
        const ob = localStorage.getItem('focusmoon_onboarding');
        if (ob === 'true') setHasSeenOnboarding(true);

        const st = localStorage.getItem('focusmoon_stats');
        if (st) setStats(JSON.parse(st));

        const d = localStorage.getItem('focusmoon_disciplines');
        if (d) {
          const parsed = JSON.parse(d) as Discipline[];
          const seenIds = new Set<string>();
          parsed.forEach(discipline => {
            if (seenIds.has(discipline.id)) {
               discipline.id = discipline.id + '_' + Math.random().toString(36).substring(2, 9);
            }
            seenIds.add(discipline.id);

            if (discipline.themes) {
              discipline.themes.forEach(theme => {
                if (seenIds.has(theme.id)) {
                   theme.id = theme.id + '_' + Math.random().toString(36).substring(2, 9);
                }
                seenIds.add(theme.id);
                
                if (theme.tasks) {
                  theme.tasks.forEach(task => {
                    if (seenIds.has(task.id)) {
                       task.id = task.id + '_' + Math.random().toString(36).substring(2, 9);
                    }
                    seenIds.add(task.id);
                  });
                }
              });
            }
          });
          setDisciplines(parsed);
        }
      } catch (e) {
      } finally {
        setIsStorageLoaded(true);
      }
    };
    loadStorage();
  }, []);

  useEffect(() => {
    if (!isStorageLoaded) return;
    localStorage.setItem('focusmoon_stats', JSON.stringify(stats));
  }, [stats, isStorageLoaded]);

  useEffect(() => {
    if (!isStorageLoaded) return;
    localStorage.setItem('focusmoon_onboarding', hasSeenOnboarding ? 'true' : 'false');
  }, [hasSeenOnboarding, isStorageLoaded]);

  const addFocusMinutes = (minutes: number, disciplineId: string | 'free', isOvertime: boolean = false) => {
    setStats((prev: any) => {
      const today = new Date().toISOString().split('T')[0];
      const dustGained = isOvertime ? minutes * 2 : minutes; // Double dust for overtime!
      return {
        ...prev,
        focusDust: (prev.focusDust || 0) + dustGained,
        dailyMinutes: {
          ...prev.dailyMinutes,
          [today]: (prev.dailyMinutes?.[today] || 0) + minutes
        },
        disciplineMinutes: {
          ...prev.disciplineMinutes,
          [disciplineId]: (prev.disciplineMinutes?.[disciplineId] || 0) + minutes
        }
      };
    });
  };

  const recordSession = (session: any) => {
    setStats((prev: any) => ({
      ...prev,
      sessions: [...(prev.sessions || []), session]
    }));
  };

  const updateWeeklyGoal = (goal: number) => {
    setStats((prev: any) => ({ ...prev, weeklyGoal: goal }));
  };

  const updateDailyGoal = (goal: number) => {
    setStats((prev: any) => ({ ...prev, dailyGoal: goal }));
  };

  const claimBonusDust = (amount: number) => {
    setStats((prev: any) => ({ ...prev, focusDust: (prev.focusDust || 0) + amount }));
  };

  useEffect(() => {
    const seenVersion = localStorage.getItem('focusmoon_version');
    if (seenVersion !== APP_VERSION && hasSeenOnboarding) {
      setShowChangelog(true);
      localStorage.setItem('focusmoon_version', APP_VERSION);
    } else if (!seenVersion) {
      localStorage.setItem('focusmoon_version', APP_VERSION);
    }
  }, [hasSeenOnboarding]);

  useEffect(() => {
    const handleSetTab = (e: any) => {
      if (e.detail) setActiveTab(e.detail);
    };
    window.addEventListener('set_tab', handleSetTab);
    return () => window.removeEventListener('set_tab', handleSetTab);
  }, []);

  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error' | 'offline'>('idle');
  const isFirstLoad = useRef(true);
  const previousDisciplines = useRef<Discipline[]>([]);
  const isRollingBack = useRef(false);

  const handleOnboardingComplete = (discipline?: Discipline) => {
    if (discipline) {
      setDisciplines([discipline]);
    }
    setHasSeenOnboarding(true);
  };

  const pullData = async () => {
    const webhookUrl = localStorage.getItem('focusmoon_webhook_url');
    if (webhookUrl && navigator.onLine) {
      setSyncStatus('syncing');
      try {
        const remoteData = await pullFromSheets(webhookUrl);
        if (remoteData) {
          // Robust merge for disciplines
          if (remoteData.disciplines && Array.isArray(remoteData.disciplines)) {
            setDisciplines(prev => {
              const merged = [...prev];
              remoteData.disciplines.forEach((rDisc: Discipline) => {
                const lDiscIndex = merged.findIndex(d => d.id === rDisc.id);
                if (lDiscIndex !== -1) {
                  const lDisc = merged[lDiscIndex];
                  // Merge history days
                  const mergedHistory = { ...rDisc.history, ...lDisc.history };
                  
                  // Keep local discipline but merge history and potentially missing themes/tasks
                  merged[lDiscIndex] = { 
                    ...rDisc, 
                    ...lDisc, 
                    history: mergedHistory 
                  };
                } else {
                  merged.push(rDisc);
                }
              });
              previousDisciplines.current = merged;
              return merged;
            });
          }
          
          // Robust merge for stats
          if (remoteData.stats) {
            setStats(prev => {
              const mergedStats = { ...remoteData.stats, ...prev };
              
              // Max focusDust to avoid resets
              mergedStats.focusDust = Math.max(Number(prev.focusDust) || 0, Number(remoteData.stats.focusDust) || 0);
              
              // Deep merge minutes maps - ensure we don't overwrite with lower values
              if (remoteData.stats.dailyMinutes) {
                const combinedDaily = { ...remoteData.stats.dailyMinutes };
                Object.keys(prev.dailyMinutes || {}).forEach(date => {
                  combinedDaily[date] = Math.max(combinedDaily[date] || 0, prev.dailyMinutes[date] || 0);
                });
                mergedStats.dailyMinutes = combinedDaily;
              }
              
              if (remoteData.stats.disciplineMinutes) {
                const combinedDisc = { ...remoteData.stats.disciplineMinutes };
                Object.keys(prev.disciplineMinutes || {}).forEach(id => {
                  combinedDisc[id] = Math.max(combinedDisc[id] || 0, prev.disciplineMinutes[id] || 0);
                });
                mergedStats.disciplineMinutes = combinedDisc;
              }
              
              return mergedStats;
            });
          }

          // Robust merge for inbox
          if (remoteData.inbox && Array.isArray(remoteData.inbox)) {
            const currentInboxStr = localStorage.getItem('focusmoon_inbox');
            const currentInbox = currentInboxStr ? JSON.parse(currentInboxStr) : [];
            const mergedInbox = [...currentInbox];
            remoteData.inbox.forEach((rItem: any) => {
              if (!mergedInbox.find((i: any) => i.id === rItem.id)) {
                mergedInbox.push(rItem);
              }
            });
            localStorage.setItem('focusmoon_inbox', JSON.stringify(mergedInbox));
            window.dispatchEvent(new Event('focusmoon_inbox_updated'));
          }
        }
      } catch (e) {
        console.warn('Silent sync error (CORS/Deployment issue):', e);
      } finally {
        setSyncStatus('idle');
      }
    } else {
      previousDisciplines.current = disciplines;
    }
  };

  useEffect(() => {
    const handleOnline = () => setSyncStatus('idle');
    const handleOffline = () => setSyncStatus('offline');
    const handleFocus = () => pullData();
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('focus', handleFocus);
    
    if (!navigator.onLine) setSyncStatus('offline');
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('focus', handleFocus);
    };
  }, [disciplines, stats]);

  useEffect(() => {
    const init = async () => {
      await pullData();
      setIsHydrating(false);
    };
    init();
  }, []);

  useEffect(() => {
    if (isHydrating || !isStorageLoaded) return;
    
    localStorage.setItem('focusmoon_disciplines', JSON.stringify(disciplines));
    
    if (isRollingBack.current) {
      isRollingBack.current = false;
      return;
    }

    const syncData = async () => {
      if (!isFirstLoad.current) {
        if (!navigator.onLine) {
           setSyncStatus('offline');
           return;
        }
        setSyncStatus('syncing');
        try {
          const webhookUrl = localStorage.getItem('focusmoon_webhook_url');
          if (webhookUrl) {
            const inboxData = JSON.parse(localStorage.getItem('focusmoon_inbox') || '[]');
            const fullData = { disciplines, stats, inbox: inboxData };
            
            await syncToSheets(fullData, webhookUrl);
            setSyncStatus('success');
            previousDisciplines.current = disciplines;
            setTimeout(() => setSyncStatus('idle'), 3000);
          } else {
            previousDisciplines.current = disciplines;
            setSyncStatus('idle');
          }
        } catch (e) {
          console.warn('Failed to sync to sheets (likely CORS issue):', e);
          setSyncStatus('error');
          // Rollback
          isRollingBack.current = true;
          setDisciplines(previousDisciplines.current);
          setTimeout(() => setSyncStatus('idle'), 4000);
        }
      }
    };
    
    if (!isFirstLoad.current) {
      const timeoutId = setTimeout(syncData, 1500);
      return () => clearTimeout(timeoutId);
    } else {
      isFirstLoad.current = false;
    }
  }, [disciplines, stats]);

  const cycleTheme = () => {
    const themes: ('light' | 'dark' | 'nordic' | 'latte' | 'oled' | 'liquid-glass' | 'iman_love' | 'dimoon' | 'dimoon-blue' | 'system')[] = ['light', 'dark', 'nordic', 'latte', 'oled', 'liquid-glass', 'iman_love', 'dimoon', 'dimoon-blue', 'system'];
    const nextTheme = themes[(themes.indexOf(theme) + 1) % themes.length];
    setTheme(nextTheme);
  };

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input or textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === '?') {
        e.preventDefault();
        setCommandPaletteMode('root');
        setIsCommandOpen(open => !open);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteMode('root');
        setIsCommandOpen(open => !open);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setCommandPaletteMode('root');
        setIsCommandOpen(open => !open);
        return;
      }

      if (e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setIsInboxOpen(true);
        return;
      }

      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setIsTaskSidebarOpen(true);
        return;
      }

      if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        setCommandPaletteMode('themes');
        setIsCommandOpen(true);
        return;
      }

      if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        // find first available task
        let firstTask: Task | null = null;
        for (const d of disciplines) {
          if (d.themes) {
            for (const t of d.themes) {
              const activeTask = t.tasks.find(task => task.status !== 'done');
              if (activeTask) {
                firstTask = activeTask;
                break;
              }
            }
          }
          if (firstTask) break;
        }
        if (firstTask) {
          handleStartFocus(firstTask);
        }
        return;
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [disciplines, theme, setTheme]);

  const toggleDay = (disciplineId: string, date: string) => {
    setDisciplines(prev => prev.map(d => {
      if (d.id === disciplineId) {
        const newHistory = { ...d.history };
        if (newHistory[date]) {
          delete newHistory[date];
        } else {
          newHistory[date] = true;
          // check if we hit 7 day streak
          let streak = 0;
          let dDate = new Date();
          while (true) {
            const dateStr = dDate.toISOString().split('T')[0];
            if (newHistory[dateStr]) {
              streak++;
              dDate.setDate(dDate.getDate() - 1);
            } else {
              break;
            }
          }
          if (streak === 7) {
            confetti({
              particleCount: 150,
              spread: 70,
              origin: { y: 0.6 }
            });
          }
        }
        return { ...d, history: newHistory };
      }
      return d;
    }));
  };

  const handleSaveTask = (disciplineId: string, task: Task) => {
    setDisciplines(prev => prev.map(d => {
      if (d.id === disciplineId) {
        const newThemes = [...(d.themes || [])];
        if (newThemes.length === 0) {
          newThemes.push({ id: 'default', name: 'Общие задачи', tasks: [task] });
        } else {
          newThemes[0].tasks.push(task);
        }
        return { ...d, themes: newThemes };
      }
      return d;
    }));
  };

  const addDiscipline = (d: Discipline) => {
    setDisciplines([...disciplines, d]);
  };
  
  const deleteDiscipline = async (id: string) => {
    setDisciplines(disciplines.filter(d => d.id !== id));
  };

  const editDiscipline = (id: string, updates: Partial<Discipline>) => {
    setDisciplines(prev => prev.map(d => d.id === id ? { ...d, ...updates } : d));
  };

  const updateTask = (disciplineId: string, themeId: string, taskId: string, updates: Partial<Task>) => {
    setDisciplines(prev => prev.map(d => {
      if (d.id === disciplineId) {
        return {
          ...d,
          themes: (d.themes || []).map(t => {
            if (t.id === themeId) {
              return {
                ...t,
                tasks: t.tasks.map(task => 
                  task.id === taskId ? { ...task, ...updates } : task
                )
              };
            }
            return t;
          })
        };
      }
      return d;
    }));
  };

  const handleStartFocus = (task: Task | 'free') => {
    setFocusTask(task);
    setFocusTrigger(Date.now());
  };

  const startFocus = (task: Task) => {
    handleStartFocus(task);
  };

  if (isHydrating) {
    return (
      <div className="min-h-[100dvh] bg-theme-bg flex flex-col items-center justify-center p-6 text-theme-text transition-colors duration-300">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="flex justify-center">
            <div className="w-16 h-16 border-4 border-theme-accent border-t-transparent rounded-full animate-spin"></div>
          </div>
          <h2 className="text-xl font-bold">Загрузка данных...</h2>
          <p className="text-sm text-theme-muted">
            Синхронизация с облаком
          </p>
          <div className="space-y-3 animate-pulse mt-8">
            <div className="h-16 bg-theme-card rounded-2xl w-full"></div>
            <div className="h-16 bg-theme-card rounded-2xl w-full"></div>
            <div className="h-16 bg-theme-card rounded-2xl w-full"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] w-full bg-theme-bg text-theme-text font-sans overflow-hidden transition-colors duration-300">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} onQuickFocus={() => handleStartFocus('free')} />
      <main className="flex-1 flex flex-col h-full relative overflow-hidden">
        {/* Optimized Header Area */}
        <div className="sticky top-0 z-[60] w-full pointer-events-none">
          <div className="p-4 md:p-6 pointer-events-auto">
             <Header 
               syncStatus={syncStatus} 
               stats={stats} 
               setShowChangelog={setShowChangelog} 
             />
          </div>
        </div>

        <div className="flex-1 relative overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="absolute inset-0 overflow-y-auto custom-scrollbar pb-32 xl:pb-8 px-4 md:px-8"
            >
              {activeTab === 'dashboard' && <Dashboard disciplines={disciplines} toggleDay={toggleDay} startFocus={startFocus} stats={stats} updateWeeklyGoal={updateWeeklyGoal} updateDailyGoal={updateDailyGoal} claimBonusDust={claimBonusDust} addDiscipline={addDiscipline} />}
              {activeTab === 'disciplines' && <Disciplines disciplines={disciplines} toggleDay={toggleDay} addDiscipline={addDiscipline} deleteDiscipline={deleteDiscipline} editDiscipline={editDiscipline} updateTask={updateTask} startFocus={startFocus} />}
              {activeTab === 'statistics' && <Statistics disciplines={disciplines} stats={stats} />}
              {activeTab === 'settings' && <Settings />}
              {activeTab === 'profile' && <Profile stats={stats} updateStats={(newStats: any) => setStats((prev: any) => ({ ...prev, ...newStats }))} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
      
      <Inbox isOpen={isInboxOpen} onClose={() => setIsInboxOpen(false)} />
      <CommandPalette isOpen={isCommandOpen} onClose={() => setIsCommandOpen(false)} disciplines={disciplines} onQuickFocus={() => handleStartFocus('free')} initialMode={commandPaletteMode} />
      <TaskSidebar isOpen={isTaskSidebarOpen} onClose={() => setIsTaskSidebarOpen(false)} disciplines={disciplines} onSave={handleSaveTask} />
      
      {/* Global Audio Controller (shows when audio is playing and FocusMode is not open or minimized) */}
      {isAudioPlaying && (!focusTask || (focusTask && true /* we will handle hiding it inside FocusMode if needed, or just let it show */)) && (
        <div className="fixed bottom-24 xl:bottom-8 right-4 xl:right-8 z-40 bg-theme-card/90 backdrop-blur-md border border-theme-border shadow-lg rounded-2xl p-3 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4">
          <div className="w-8 h-8 rounded-full bg-theme-accent/20 flex items-center justify-center">
            <div className="w-3 h-3 bg-theme-accent rounded-full animate-pulse"></div>
          </div>
          <div className="text-sm font-medium text-theme-text pr-2">Фоновый шум активен</div>
          <button 
            onClick={stopAll}
            className="p-2 rounded-xl bg-theme-bg hover:bg-red-500/10 text-theme-muted hover:text-red-500 transition-colors"
            title="Остановить все звуки"
          >
            <span className="material-symbols-outlined text-[18px]">stop_circle</span>
          </button>
        </div>
      )}

      {focusTask && <FocusMode 
        task={focusTask === 'free' ? null : focusTask} 
        onClose={() => setFocusTask(null)} 
        focusTrigger={focusTrigger}
        recordSession={(session) => {
          let discId = session.disciplineId;
          let color = 'var(--color-theme-accent)';
          if (discId !== 'free') {
            const disc = disciplines.find(d => d.id === discId);
            if (disc) color = disc.color;
          }
          recordSession({ ...session, categoryColor: color });
        }}
        addFocusMinutes={(m, isOvertime) => {
          let discId = 'free';
          if (focusTask !== 'free') {
            for (const d of disciplines) {
              if (d.themes?.some(t => t.tasks.some(tsk => tsk.id === focusTask.id))) {
                discId = d.id;
                break;
              }
            }
          }
          addFocusMinutes(m, discId, isOvertime);
        }} 
      />}
      
      {!hasSeenOnboarding && <Onboarding onComplete={handleOnboardingComplete} />}
      {showChangelog && <ChangelogModal onClose={() => setShowChangelog(false)} />}
      
      <AnimatePresence>
        {showBackgroundEffects && (
          <>
            {actualTheme === 'iman_love' && <HeartsBackground />}
            {(actualTheme === 'dimoon' || actualTheme === 'dimoon-blue') && <StarsBackground />}
          </>
        )}
      </AnimatePresence>

      {/* Mobile Nav */}
      <nav className="xl:hidden fixed bottom-0 w-full bg-theme-sidebar/90 backdrop-blur-md border-t border-theme-sidebar-border flex justify-around items-center p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] z-50">
        <MobileNavItem icon={LayoutDashboard} label="Главная" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} actualTheme={actualTheme} index={0} />
        <MobileNavItem icon={CheckSquare} label="Дисциплины" active={activeTab === 'disciplines'} onClick={() => setActiveTab('disciplines')} actualTheme={actualTheme} index={1} />
        <MobileNavItem icon={User} label="Профиль" active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} actualTheme={actualTheme} index={2} />
        <MobileNavItem icon={BarChart2} label="Статистика" active={activeTab === 'statistics'} onClick={() => setActiveTab('statistics')} actualTheme={actualTheme} index={3} />
        <MobileNavItem icon={SettingsIcon} label="Настройки" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} actualTheme={actualTheme} index={4} />
      </nav>
    </div>
  );
}

function MobileNavItem({ icon: Icon, label, active, onClick, actualTheme, index }: any) {
  const isSpecial = ['dimoon', 'dimoon-blue', 'iman_love'].includes(actualTheme);
  const SpecialIcons = actualTheme === 'iman_love' 
    ? [Heart, Star, User, BarChart2, SettingsIcon]
    : [Moon, Star, User, BarChart2, SettingsIcon];
  const ActiveIcon = isSpecial && index < 5 ? SpecialIcons[index] : Icon;
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center p-2 rounded-xl transition-all duration-300 relative group ${
        active ? 'text-theme-accent' : 'text-theme-muted hover:text-theme-text'
      }`}
    >
      <div className={`p-1.5 rounded-xl transition-all duration-300 ${active ? 'bg-theme-accent/10 shadow-sm' : 'group-hover:bg-theme-bg'}`}>
        <ActiveIcon className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110' : 'group-hover:scale-105'}`} />
      </div>
      <span className={`text-[9px] font-bold uppercase tracking-wider mt-1 transition-all ${active ? 'opacity-100' : 'opacity-60'}`}>{label}</span>
      {active && (
        <motion.div 
          layoutId="mobile-nav-indicator"
          className="absolute -top-1 w-1 h-1 bg-theme-accent rounded-full shadow-[0_0_8px_var(--theme-accent)]"
        />
      )}
    </button>
  );
}
