import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useTheme } from '../ThemeContext';
import { User } from 'lucide-react';

const THEME_OPTIONS = [
  { id: 'system', name: 'Системная', colors: ['#64748B', '#94A3B8', '#CBD5E1'], desc: 'Автоматически' },
  { id: 'light', name: 'Светлая', colors: ['#FFFFFF', '#F8FAFC', '#2563EB'], desc: 'Классическая' },
  { id: 'dark', name: 'Темная', colors: ['#1E293B', '#0F172A', '#2563EB'], desc: 'Комфортная' },
  { id: 'nordic', name: 'Nordic', colors: ['#3B4252', '#2E3440', '#88C0D0'], desc: 'Арктическая' },
  { id: 'latte', name: 'Latte', colors: ['#FFFFFF', '#F5F1EA', '#BC6C25'], desc: 'Кофейная' },
  { id: 'oled', name: 'OLED', colors: ['#0A0A0A', '#000000', '#39FF14'], desc: 'Максимальный черный' },
  { id: 'liquid-glass', name: 'Liquid Glass', colors: ['#1E293B', '#0F172A', '#60A5FA'], desc: 'Эстетика стекла' },
  { id: 'iman_love', name: 'Iman Love', colors: ['#FCE7F3', '#FFF5F7', '#EC4899'], desc: 'Нежный розовый' },
  { id: 'dimoon', name: 'Di Moon', colors: ['#0B0E20', '#050714', '#FDE047'], desc: 'Космический синий' },
  { id: 'dimoon-blue', name: 'Di Moon Blue', colors: ['#0F172A', '#020617', '#38BDF8'], desc: 'Звездное небо' }
] as const;

export default function Profile({ stats, updateStats }: { stats?: any, updateStats?: (s: any) => void }) {
  const { theme, setTheme } = useTheme();
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(stats?.userName || 'Гость');

  const totalMinutes = Object.values(stats?.dailyMinutes || {}).reduce((acc: number, curr: any) => acc + (Number(curr) || 0), 0) as number;
  const formatTime = (totalMin: number) => {
    const hrs = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:00`;
  };

  const focusDust = stats?.focusDust || 0;
  const dailyGoal = stats?.dailyGoal || stats?.weeklyGoal || 0; // Use weeklyGoal if dailyGoal not set, though App says weeklyGoal
  const activeDays = Object.keys(stats?.dailyMinutes || {}).length;
  const avgDaily = activeDays > 0 ? Math.round(totalMinutes / activeDays) : 0;

  const handleNameSave = () => {
    setIsEditingName(false);
    if (updateStats) {
      updateStats({ userName: tempName });
    }
  };

  return (
    <div className="p-6 md:p-12 max-w-5xl mx-auto space-y-16">
      
      {/* Identity & Header Section */}
      <section className="relative">
        <div className="absolute -top-24 -left-24 w-64 h-64 bg-theme-accent/5 blur-[100px] rounded-full pointer-events-none"></div>
        <div className="flex flex-col md:flex-row items-center md:items-start gap-8 relative z-10">
           <motion.div 
             initial={{ scale: 0.9, opacity: 0 }}
             animate={{ scale: 1, opacity: 1 }}
             className="relative group"
           >
              <div className="absolute -inset-2 bg-gradient-to-tr from-theme-accent to-transparent rounded-full blur-md opacity-20 group-hover:opacity-40 transition duration-700"></div>
              <div className="relative w-24 h-24 rounded-3xl bg-theme-card border border-theme-border flex items-center justify-center text-theme-accent shadow-2xl overflow-hidden">
                 <User size={42} strokeWidth={1.5} />
              </div>
              <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-xl bg-theme-bg border border-theme-border flex items-center justify-center shadow-lg">
                 <span className="material-symbols-outlined text-[16px] text-green-500">verified</span>
              </div>
           </motion.div>
           
           <div className="flex-1 text-center md:text-left space-y-2">
              <div className="flex items-center justify-center md:justify-start gap-3">
                {isEditingName ? (
                  <input 
                    autoFocus
                    className="text-3xl font-black bg-transparent border-b-2 border-theme-accent text-theme-text outline-none max-w-[300px] tracking-tight"
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    onBlur={handleNameSave}
                    onKeyDown={(e) => e.key === 'Enter' && handleNameSave()}
                  />
                ) : (
                  <h2 
                    onClick={() => setIsEditingName(true)}
                    className="text-3xl font-black text-theme-text tracking-tighter truncate cursor-pointer hover:text-theme-accent transition-colors flex items-center gap-3 group/name"
                  >
                    {stats?.userName || 'Гость'}
                    <span className="material-symbols-outlined text-lg opacity-0 group-hover/name:opacity-100 transition-all translate-x-[-10px] group-hover:translate-x-0">edit</span>
                  </h2>
                )}
              </div>
              <p className="text-theme-muted text-sm font-medium opacity-60">Senior Focus Architect • FocusFlow v1.9</p>
              <div className="flex items-center justify-center md:justify-start gap-4 pt-2">
                 <div className="flex items-center gap-1.5 px-3 py-1 bg-theme-card/50 border border-theme-border/50 rounded-full">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-theme-text">Online</span>
                 </div>
                 <div className="flex items-center gap-1.5 px-3 py-1 bg-theme-accent/10 border border-theme-accent/20 rounded-full">
                    <span className="material-symbols-outlined text-[12px] text-theme-accent">star</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-theme-accent">Premium Mode</span>
                 </div>
              </div>
           </div>
        </div>
      </section>

      {/* Theme Selection Grid */}
      <section className="space-y-8">
        <div className="flex items-end justify-between">
          <div className="space-y-1">
            <h3 className="text-xl font-black text-theme-text tracking-tight uppercase">Персонализация</h3>
            <p className="text-theme-muted text-sm font-medium opacity-60">Выберите визуальный код вашего пространства</p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {THEME_OPTIONS.map((t, idx) => (
             <motion.button
               key={t.id}
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: idx * 0.05 }}
               onClick={() => setTheme(t.id as any)}
               className={`group relative flex flex-col p-4 rounded-3xl border transition-all duration-300 ${
                 theme === t.id 
                   ? 'bg-theme-card border-theme-accent shadow-xl shadow-theme-accent/10 ring-4 ring-theme-accent/5' 
                   : 'bg-theme-card/30 border-theme-border/50 hover:border-theme-accent/40 hover:bg-theme-card/50'
               }`}
             >
               <div className="relative w-full aspect-square mb-4 rounded-2xl overflow-hidden shadow-inner">
                  <div className="absolute inset-0 flex rotate-12 scale-150 transition-transform duration-700 group-hover:rotate-0 group-hover:scale-100">
                    <div className="flex-1" style={{ backgroundColor: t.colors[0] }} />
                    <div className="flex-1" style={{ backgroundColor: t.colors[1] }} />
                    <div className="flex-1" style={{ backgroundColor: t.colors[2] }} />
                  </div>
                  {theme === t.id && (
                    <div className="absolute inset-0 bg-theme-accent/20 backdrop-blur-[2px] flex items-center justify-center">
                       <motion.div 
                         initial={{ scale: 0 }}
                         animate={{ scale: 1 }}
                         className="w-8 h-8 bg-white rounded-full flex items-center justify-center text-theme-accent shadow-lg"
                       >
                          <span className="material-symbols-outlined text-[20px] font-bold">check</span>
                       </motion.div>
                    </div>
                  )}
               </div>
               <div className="space-y-0.5 text-left">
                  <p className={`text-[11px] font-black uppercase tracking-widest ${theme === t.id ? 'text-theme-accent' : 'text-theme-text'}`}>{t.name}</p>
                  <p className="text-[9px] text-theme-muted font-bold uppercase opacity-40">{t.desc}</p>
               </div>
             </motion.button>
           ))}
        </div>
      </section>

      {/* Stats Dashboard */}
      <section className="space-y-8">
        <h3 className="text-xl font-black text-theme-text tracking-tight uppercase">Аналитика фокуса</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'время в фокусе', value: formatTime(totalMinutes), icon: 'schedule' },
            { label: 'активных дней', value: activeDays, icon: 'calendar_today' },
            { label: 'среднее / день', value: `${avgDaily}m`, icon: 'trending_up' },
            { label: 'индекс фокуса', value: `${totalMinutes > 0 ? Math.min(100, Math.round((totalMinutes / 60) * 1.5)) : 0}%`, icon: 'analytics', isAccent: true },
          ].map((item, idx) => (
            <motion.div 
              key={idx}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + idx * 0.1 }}
              className="p-6 bg-theme-card/30 border border-theme-border/30 rounded-3xl space-y-3 group hover:bg-theme-card transition-all"
            >
               <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-[0.2em] text-theme-muted font-bold opacity-60">{item.label}</span>
                  <span className="material-symbols-outlined text-[18px] text-theme-muted group-hover:text-theme-accent transition-colors">{item.icon}</span>
               </div>
               <p className={`text-3xl font-black font-mono tracking-tighter ${item.isAccent ? 'text-theme-accent' : 'text-theme-text'}`}>{item.value}</p>
            </motion.div>
          ))}
        </div>

        {/* Focus Dust Display */}
        <div className="relative py-12 flex flex-col items-center justify-center overflow-hidden rounded-[3rem] bg-theme-card/20 border border-theme-border/30">
          <div className="absolute -inset-24 bg-theme-accent/5 blur-[120px] rounded-full animate-pulse"></div>
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="text-center relative z-10"
          >
            <p className="text-[10px] md:text-[11px] uppercase tracking-[0.6em] text-theme-muted font-black opacity-40 mb-4">накоплено звездной пыли</p>
            <div className="text-7xl md:text-9xl font-thin text-theme-text tracking-tighter tabular-nums mb-2">
              {focusDust.toLocaleString()}
            </div>
            <div className="w-12 h-1 bg-theme-accent/30 mx-auto rounded-full"></div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
