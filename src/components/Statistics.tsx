import React, { useState, useMemo, useEffect } from 'react';
import { Discipline, Session } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip,
  PieChart, Pie, Cell
} from 'recharts';
import FocusStarsCanvas from './FocusStarsCanvas';
import { useTheme } from '../ThemeContext';

interface Props {
  disciplines: Discipline[];
  stats: any;
}

export default function Statistics({ disciplines, stats }: Props) {
  const [isAssemblyMode, setIsAssemblyMode] = useState(false);
  const [showDemo, setShowDemo] = useState(true);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const { theme } = useTheme();
  const sessions: Session[] = useMemo(() => stats?.sessions || [], [stats?.sessions]);

  const availableYears = useMemo(() => {
    const years = new Set<number>();
    years.add(new Date().getFullYear());
    sessions.forEach(s => {
      const year = new Date(s.startTime).getFullYear();
      if (!isNaN(year)) years.add(year);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [sessions]);

  const hasSessions = sessions.length > 0;

  // Dynamic Theme Colors
  const [colors, setColors] = useState({
    accent: '#2563eb',
    muted: '#94a3b8',
    card: '#ffffff',
    border: '#e2e8f0'
  });

  useEffect(() => {
    const style = getComputedStyle(document.documentElement);
    setColors({
      accent: style.getPropertyValue('--color-theme-accent').trim() || '#2563eb',
      muted: style.getPropertyValue('--color-theme-muted').trim() || '#94a3b8',
      card: style.getPropertyValue('--color-theme-card').trim() || '#ffffff',
      border: style.getPropertyValue('--color-theme-border').trim() || '#e2e8f0'
    });
  }, [theme]);

  // 1. Chronotype Analysis (Radar Chart)
  const chronotypeData = useMemo(() => {
    const hours = new Array(6).fill(0);
    const mockHours = [20, 45, 15, 10, 25, 40]; // Strong peaks in Morning (45) and Midnight (40)
    
    if (sessions.length > 5) {
      sessions.forEach(s => {
        const hour = new Date(s.startTime).getHours();
        const slot = Math.floor(hour / 4);
        hours[slot] += s.duration;
      });
    } else {
      mockHours.forEach((v, i) => hours[i] = v);
    }
    
    const labels = ['Ночь', 'Утро', 'День', 'Полдень', 'Вечер', 'Полночь'];
    return hours.map((val, i) => ({
      subject: labels[i],
      A: val,
      fullMark: Math.max(...hours, 60)
    }));
  }, [sessions]);

  // 2. Focus Dust Economy
  const economyData = useMemo(() => {
    const dailyDust: Record<string, number> = {};
    
    if (sessions.length > 10) {
      sessions.forEach(s => {
        const day = s.startTime.split('T')[0];
        const dust = s.duration * (s.isDeepWork ? 2 : 1);
        dailyDust[day] = (dailyDust[day] || 0) + dust;
      });
    } else {
      // Mock 14 days growth
      for (let i = 13; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        dailyDust[dateStr] = 40 + Math.random() * 60 + (13 - i) * 10; // Growing trend
      }
    }

    return Object.entries(dailyDust).map(([date, dust]) => ({
      date: new Date(date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }),
      dust
    })).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()).slice(-14);
  }, [sessions]);

  // 3. Discipline Balance
  const disciplineBalance = useMemo(() => {
    if (sessions.length < 5) {
      return [
        { name: 'Работа', value: 450, color: '#3b82f6' },
        { name: 'Спорт', value: 300, color: '#10b981' },
        { name: 'Хобби', value: 150, color: '#f59e0b' },
        { name: 'Обучение', value: 200, color: '#8b5cf6' }
      ];
    }

    const data = disciplines.map(d => ({
      name: d.name,
      value: stats?.disciplineMinutes?.[d.id] || 0,
      color: d.color
    })).filter(d => d.value > 0);
    
    if ((stats?.disciplineMinutes?.['free'] || 0) > 0) {
      data.push({ name: 'Свободная сессия', value: stats.disciplineMinutes['free'], color: colors.muted });
    }
    return data;
  }, [disciplines, stats, colors.muted, sessions.length]);

  // 4. Activity Matrix Logic
  const activityData = useMemo(() => {
    const start = new Date(selectedYear, 0, 1);
    
    // Adjust to previous Monday
    const dayOfWeek = start.getDay();
    const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    start.setDate(start.getDate() - diffToMonday);

    const days = [];
    const totalDays = 53 * 7;
    const todayStr = new Date().toISOString().split('T')[0];
    const currentYear = new Date().getFullYear();

    for (let i = 0; i < totalDays; i++) {
      const dDate = new Date(start);
      dDate.setDate(dDate.getDate() + i);
      const dateStr = dDate.toISOString().split('T')[0];
      
      const isFuture = dDate > new Date();
      const isOutsideYear = dDate.getFullYear() !== selectedYear;
      
      const daySessions = sessions.filter(s => s.startTime.startsWith(dateStr));
      const minutes = stats?.dailyMinutes?.[dateStr] || 0;
      
      days.push({
        date: dateStr,
        minutes,
        sessionsCount: daySessions.length,
        isDeep: daySessions.some(s => s.isDeepWork),
        isFuture,
        isOutsideYear,
        label: dDate.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
      });
    }
    return days;
  }, [sessions, stats?.dailyMinutes, selectedYear]);

  const weeks = useMemo(() => {
    const w = [];
    for (let i = 0; i < activityData.length; i += 7) {
      w.push(activityData.slice(i, i + 7));
    }
    return w;
  }, [activityData]);

  const getIntensityLevel = (minutes: number) => {
    if (minutes === 0) return 0;
    if (minutes < 30) return 1;
    if (minutes < 60) return 2;
    if (minutes < 120) return 3;
    return 4;
  };

  const getIntensityStyle = (minutes: number, isDeep: boolean) => {
    const level = getIntensityLevel(minutes);
    const isMax = level === 4;
    const glow = isMax ? 'shadow-[0_0_12px_var(--color-theme-accent)] ring-1 ring-theme-accent/50' : '';
    const deepScale = isDeep ? 'scale-110 z-10' : '';
    return `transition-all duration-300 ${glow} ${deepScale}`;
  };

  const getIntensityInlineStyle = (minutes: number, isOutsideYear: boolean = false) => {
    const level = getIntensityLevel(minutes);
    
    if (level === 0) {
      return { 
        backgroundColor: `color-mix(in srgb, var(--color-theme-accent), transparent 92%)`,
        border: `0.5px solid color-mix(in srgb, var(--color-theme-text), transparent 90%)`,
        opacity: isOutsideYear ? 0.1 : 1
      };
    }
    
    const opacityMap = {
      1: '25%',
      2: '50%',
      3: '75%',
      4: '100%'
    };

    return {
      backgroundColor: `color-mix(in srgb, var(--color-theme-accent), transparent ${100 - parseInt(opacityMap[level as keyof typeof opacityMap])}%)`,
      border: `0.5px solid color-mix(in srgb, var(--color-theme-accent), transparent 70%)`,
      opacity: isOutsideYear ? 0.3 : 1
    };
  };

  return (
    <div className="p-4 md:p-10 max-w-7xl mx-auto pb-40 space-y-12">
      {/* Header Widget */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <h1 className="text-4xl md:text-6xl font-black text-theme-text tracking-tighter mb-2">Focus Stars</h1>
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-theme-accent animate-pulse" />
            <p className="text-lg text-theme-muted font-medium">Ваша вселенная продуктивности</p>
          </div>
        </motion.div>
        
        <div className="flex gap-4">
          <div className="glass-panel px-6 py-4 rounded-3xl border border-theme-border shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-yellow-400/10 flex items-center justify-center text-yellow-500">
              <span className="material-symbols-outlined font-bold text-3xl">diamond</span>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest font-black text-theme-muted mb-1">Звездная пыль</p>
              <p className="text-2xl font-mono font-black text-theme-text">{stats?.focusDust || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Focus Stars Map - Art Header */}
      <section className="glass-panel rounded-[2.5rem] overflow-hidden border border-theme-border shadow-2xl bg-theme-card relative group min-h-[500px] md:min-h-[600px] flex flex-col">
        {/* Header Section */}
        <div className="p-6 md:p-10 flex flex-col md:flex-row md:items-start justify-between gap-4 z-20 relative">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-theme-accent/10 flex items-center justify-center text-theme-accent shrink-0">
              <span className="material-symbols-outlined text-3xl font-bold">star</span>
            </div>
            <div>
              <h2 className="text-xl md:text-3xl font-black text-theme-text tracking-tighter uppercase font-display">Карта созвездий</h2>
              <p className="text-theme-muted text-[10px] md:text-xs font-bold uppercase tracking-widest opacity-60">Focus Stars Architecture</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!hasSessions && (
              <button 
                onClick={() => setShowDemo(!showDemo)}
                className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 transition-all active:scale-95 border ${
                  showDemo 
                    ? 'bg-theme-accent/10 border-theme-accent/20 text-theme-accent' 
                    : 'bg-theme-bg border-theme-border text-theme-muted'
                }`}
              >
                <span className="material-symbols-outlined text-lg">
                  {showDemo ? 'visibility_off' : 'visibility'}
                </span>
                <span className="hidden sm:inline">{showDemo ? 'Скрыть демо' : 'Показать демо'}</span>
                <span className="sm:hidden">{showDemo ? 'Скрыть' : 'Демо'}</span>
              </button>
            )}
            
            {hasSessions && (
              <button 
                onClick={() => setIsAssemblyMode(true)}
                disabled={isAssemblyMode}
                className="px-4 py-2 bg-theme-accent text-white rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-theme-accent/20 transition-all active:scale-95 disabled:opacity-50"
              >
                <span className={`material-symbols-outlined text-lg ${isAssemblyMode ? 'animate-spin' : ''}`}>
                  {isAssemblyMode ? 'autorenew' : 'auto_fix'}
                </span>
                {isAssemblyMode ? 'Сборка...' : 'Анимировать'}
              </button>
            )}
          </div>
        </div>

        {/* The Map */}
        <div className="flex-1 relative">
          <FocusStarsCanvas 
            sessions={sessions} 
            isAssemblyMode={isAssemblyMode}
            onAssemblyComplete={() => setIsAssemblyMode(false)}
            accentColor={colors.accent}
            showDemo={showDemo}
          />
        </div>

        {/* Legend */}
        <div className="p-6 md:p-10 pt-0 z-20 flex flex-wrap gap-2 md:gap-3">
          {disciplines.length > 0 ? disciplines.map(d => (
            <div key={d.id} className="flex items-center gap-2 bg-theme-bg/40 backdrop-blur-md border border-theme-border/50 px-3 py-1.5 rounded-full">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
              <span className="text-[9px] font-black text-theme-text uppercase tracking-widest">{d.name}</span>
            </div>
          )) : (
            <div className="flex items-center gap-2 bg-theme-bg/40 backdrop-blur-md border border-theme-border/50 px-3 py-1.5 rounded-full">
              <div className="w-2 h-2 rounded-full bg-theme-accent" />
              <span className="text-[9px] font-black text-theme-text uppercase tracking-widest">Пример дисциплины</span>
            </div>
          )}
        </div>
      </section>

      {/* Full Activity Matrix */}
      <section className="glass-panel p-6 md:p-10 rounded-[2.5rem] border border-theme-border shadow-sm">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-10">
          <div>
            <h3 className="text-xl md:text-2xl font-black text-theme-text uppercase tracking-tight font-display">Матрица Усилий</h3>
            <p className="text-sm text-theme-muted font-medium opacity-60">Визуализация вашей дисциплины</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-6">
            {/* Year Selector */}
            <div className="flex items-center gap-2 bg-theme-bg/50 p-1.5 rounded-2xl border border-theme-border/50 backdrop-blur-md">
              {availableYears.map(year => (
                <button
                  key={year}
                  onClick={() => setSelectedYear(year)}
                  className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    selectedYear === year 
                      ? 'bg-theme-accent text-white shadow-lg shadow-theme-accent/20' 
                      : 'text-theme-muted hover:text-theme-text'
                  }`}
                >
                  {year}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4 text-[8px] font-black text-theme-muted uppercase tracking-[0.15em]">
              <span>Меньше</span>
              <div className="flex gap-1.5">
                {[0, 30, 60, 90, 120].map(m => (
                  <div 
                    key={m} 
                    className={`w-3 h-3 rounded-sm ${getIntensityStyle(m, false)}`} 
                    style={getIntensityInlineStyle(m)}
                  />
                ))}
              </div>
              <span>Больше</span>
            </div>
          </div>
        </div>

        <div className="w-full overflow-x-auto pb-6 no-scrollbar -mx-2 px-2">
          <div className="flex justify-start md:justify-center min-w-max">
            <div className="flex gap-1 md:gap-1.5">
              <AnimatePresence mode="wait">
                <motion.div 
                  key={selectedYear}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                  className="flex gap-1 md:gap-1.5"
                >
                  {weeks.map((week, wIdx) => (
                    <div key={wIdx} className="flex flex-col gap-1 md:gap-1.5">
                      {week.map(day => (
                        <div 
                          key={day.date}
                          className={`w-3 h-3 md:w-3.5 md:h-3.5 rounded-sm transition-all duration-300 relative group cursor-pointer ${day.isOutsideYear ? 'opacity-30' : ''} ${getIntensityStyle(day.minutes, day.isDeep)}`}
                          style={getIntensityInlineStyle(day.minutes, day.isOutsideYear)}
                        >
                          <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 px-4 py-2 bg-theme-card text-theme-text text-xs font-bold rounded-2xl border border-theme-border opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 shadow-2xl backdrop-blur-xl transition-all scale-90 group-hover:scale-100 min-w-[180px]">
                            <p className="text-theme-muted text-[10px] uppercase mb-1 tracking-widest">{day.label}</p>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-theme-text">{day.minutes} мин фокуса</span>
                              <div className={`w-2 h-2 rounded-full ${day.minutes > 0 ? 'bg-theme-accent' : 'bg-theme-muted/30'}`} />
                            </div>
                            {day.sessionsCount > 0 && (
                              <div className="mt-1 pt-1 border-t border-theme-border/50 flex items-center justify-between text-[9px] uppercase tracking-tighter">
                                <span className="text-theme-muted">Сессий:</span>
                                <span className="text-theme-accent font-black">{day.sessionsCount}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* Charts Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
        {/* Chronotype */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass-panel p-10 rounded-[3.5rem] border border-theme-border shadow-2xl min-h-[480px] flex flex-col group hover:border-theme-accent/30 transition-all duration-500"
        >
          <div className="mb-10">
            <h4 className="text-xl font-black text-theme-text uppercase tracking-tight font-display">Пики Активности</h4>
            <p className="text-sm text-theme-muted font-medium opacity-60">Анализ периодов максимального потока</p>
          </div>
          <div className="flex-1 min-h-0 relative">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={chronotypeData}>
                <PolarGrid stroke={colors.border} strokeDasharray="3 3" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: colors.muted, fontSize: 10, fontWeight: 900, letterSpacing: '0.1em' }} />
                <Radar
                  dataKey="A"
                  stroke={colors.accent}
                  strokeWidth={3}
                  fill={colors.accent}
                  fillOpacity={0.3}
                  animationDuration={1500}
                />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: colors.card, borderRadius: '24px', border: `1px solid ${colors.border}`, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.2)', padding: '12px 20px' }}
                  itemStyle={{ color: colors.accent, fontWeight: 900, fontSize: '12px', textTransform: 'uppercase' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Economy */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="glass-panel p-10 rounded-[3.5rem] border border-theme-border shadow-2xl min-h-[480px] flex flex-col group hover:border-theme-accent/30 transition-all duration-500"
        >
          <div className="mb-10">
            <h4 className="text-xl font-black text-theme-text uppercase tracking-tight font-display">Траектория Роста</h4>
            <p className="text-sm text-theme-muted font-medium opacity-60">Баланс Звездной пыли (14 дней)</p>
          </div>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={economyData}>
                <defs>
                  <linearGradient id="colorDust" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={colors.accent} stopOpacity={0.4}/>
                    <stop offset="95%" stopColor={colors.accent} stopOpacity={0}/>
                  </linearGradient>
                  <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                </defs>
                <XAxis dataKey="date" hide />
                <YAxis hide domain={['auto', 'auto']} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: colors.card, borderRadius: '24px', border: `1px solid ${colors.border}`, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.2)', padding: '12px 20px' }}
                  itemStyle={{ color: colors.accent, fontWeight: 900, fontSize: '12px', textTransform: 'uppercase' }}
                  cursor={{ stroke: colors.accent, strokeWidth: 1, strokeDasharray: '4 4' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="dust" 
                  stroke={colors.accent} 
                  strokeWidth={6} 
                  fill="url(#colorDust)" 
                  animationDuration={2000}
                  filter="url(#glow)"
                  dot={{ fill: colors.accent, r: 4, strokeWidth: 2, stroke: colors.card }}
                  activeDot={{ r: 8, strokeWidth: 0, fill: colors.accent, className: 'animate-pulse' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Balance */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="glass-panel p-10 rounded-[3.5rem] border border-theme-border shadow-2xl min-h-[480px] flex flex-col group hover:border-theme-accent/30 transition-all duration-500"
        >
          <div className="mb-10">
            <h4 className="text-xl font-black text-theme-text uppercase tracking-tight font-display">Космические Сферы</h4>
            <p className="text-sm text-theme-muted font-medium opacity-60">Распределение усилий по категориям</p>
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center relative">
             <div className="absolute inset-0 bg-theme-accent/5 blur-[80px] rounded-full pointer-events-none scale-50" />
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={disciplineBalance}
                  innerRadius={85}
                  outerRadius={120}
                  paddingAngle={10}
                  dataKey="value"
                  stroke="none"
                  animationDuration={1500}
                >
                  {disciplineBalance.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: colors.card, borderRadius: '24px', border: `1px solid ${colors.border}`, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.2)', padding: '12px 20px' }}
                  itemStyle={{ fontWeight: 900, fontSize: '12px', textTransform: 'uppercase' }}
                />
              </PieChart>
            </ResponsiveContainer>
            
            {/* Legend or Center info */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
              <span className="material-symbols-outlined text-4xl text-theme-accent opacity-50 block mb-1">rocket_launch</span>
              <p className="text-[10px] font-black text-theme-muted uppercase tracking-widest leading-tight">Focus<br/>Balance</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
