import React, { useRef, useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Session } from '../types';
import { useTheme } from '../ThemeContext';

interface Props {
  sessions: Session[];
  isAssemblyMode?: boolean;
  onAssemblyComplete?: () => void;
  accentColor?: string;
  showDemo?: boolean;
}

interface Star {
  id: string;
  x: number;
  y: number;
  size: number;
  opacity: number;
  color: string;
  glow: number;
  pulse: boolean;
  session: Session;
  nebula?: boolean;
  type: 'giant' | 'dwarf' | 'regular';
}

export default function FocusStarsCanvas({ sessions, isAssemblyMode, onAssemblyComplete, accentColor, showDemo = true }: Props) {
  const [hoveredStar, setHoveredStar] = useState<Star | null>(null);
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 }); // Percentage based
  const [animationKey, setAnimationKey] = useState(0);
  const { actualTheme } = useTheme();

  const stars = useMemo(() => {
    const seededRandom = (seed: string) => {
      let hash = 0;
      for (let i = 0; i < seed.length; i++) {
        hash = ((hash << 5) - hash) + seed.charCodeAt(i);
        hash |= 0;
      }
      return () => {
        hash = (hash * 16807) % 2147483647;
        return (hash - 1) / 2147483646;
      };
    };

    const actualSessions = sessions.length > 0 ? sessions : [];
    const isMock = actualSessions.length === 0;
    
    const displaySessions = [...actualSessions];
    if (isMock && showDemo) {
      const mockPoints = [
        { x: 20, y: 25 }, { x: 35, y: 20 }, { x: 50, y: 35 }, { x: 65, y: 20 },
        { x: 80, y: 25 }, { x: 75, y: 45 }, { x: 85, y: 65 }, { x: 60, y: 75 },
        { x: 40, y: 85 }, { x: 15, y: 70 }, { x: 25, y: 50 }, { x: 45, y: 55 }
      ];
      
      for (let i = 0; i < mockPoints.length; i++) {
        const pt = mockPoints[i];
        displaySessions.push({
          id: `mock-${i}`,
          disciplineId: 'mock-constellation',
          taskTitle: `Звезда ${i + 1}`,
          duration: 30 + Math.random() * 60,
          startTime: new Date(Date.now() - (12 - i) * 3600000).toISOString(),
          isDeepWork: i % 3 === 0,
          categoryColor: accentColor || '#3b82f6',
          energy: 'high',
          mockX: pt.x,
          mockY: pt.y
        } as any);
      }
    }

    if (!showDemo && isMock) return [];

    return displaySessions.map((s: any, idx) => {
      const rand = seededRandom(s.id);
      const discRand = seededRandom(s.disciplineId);
      
      let baseX = 20 + discRand() * 60;
      let baseY = 20 + discRand() * 60;

      if (s.mockX !== undefined) {
        baseX = s.mockX;
        baseY = s.mockY;
      }

      const type = s.duration >= 60 ? 'giant' : (s.isDeepWork ? 'regular' : 'dwarf');
      let baseColor = accentColor || s.categoryColor || '#2563eb';
      
      if (actualTheme === 'iman_love') {
        baseColor = '#ff69b4';
      }
      
      return {
        id: s.id,
        x: s.mockX !== undefined ? baseX : Math.max(10, Math.min(90, baseX + (rand() - 0.5) * 35)),
        y: s.mockY !== undefined ? baseY : Math.max(10, Math.min(90, baseY + (rand() - 0.5) * 35)),
        size: type === 'giant' ? 6 : (type === 'dwarf' ? 2 : 3),
        opacity: 0.7 + rand() * 0.3,
        color: baseColor,
        glow: actualTheme === 'iman_love' ? 25 : (s.isDeepWork ? 15 : 5),
        pulse: s.isDeepWork || type === 'giant' || actualTheme === 'iman_love',
        session: s,
        type
      } as Star;
    }).sort((a, b) => new Date(a.session.startTime).getTime() - new Date(b.session.startTime).getTime());
  }, [sessions, accentColor, showDemo]);

  useEffect(() => {
    if (isAssemblyMode) {
      setAnimationKey(prev => prev + 1);
      // Simulate assembly time
      const timer = setTimeout(() => {
        if (onAssemblyComplete) onAssemblyComplete();
      }, stars.length * 100 + 1500);
      return () => clearTimeout(timer);
    }
  }, [isAssemblyMode, onAssemblyComplete, stars.length]);

  const connections = useMemo(() => {
    const lines: { x1: number, y1: number, x2: number, y2: number, id: string, color: string }[] = [];
    const discGroups: Record<string, Star[]> = {};
    
    stars.forEach(s => {
      if (!discGroups[s.session.disciplineId]) discGroups[s.session.disciplineId] = [];
      discGroups[s.session.disciplineId].push(s);
    });

    Object.values(discGroups).forEach(group => {
      for (let i = 0; i < group.length - 1; i++) {
        lines.push({
          x1: group[i].x,
          y1: group[i].y,
          x2: group[group.length > i + 1 ? i + 1 : 0].x, // Simple connection logic
          y2: group[group.length > i + 1 ? i + 1 : 0].y,
          id: `line-${group[i].id}-${group[i+1]?.id}`,
          color: group[i].color
        });
      }
    });
    return lines;
  }, [stars]);

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePos({ x, y });
  };

  const isMockData = sessions.length === 0 && stars.length > 0;

  return (
    <div 
      className="relative w-full h-full group overflow-hidden bg-theme-bg/5 backdrop-blur-[2px] cursor-crosshair"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setMousePos({ x: 50, y: 50 })}
    >
      <svg 
        key={animationKey}
        viewBox="0 0 100 100" 
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          <filter id="glow-star">
            <feGaussianBlur stdDeviation="1.5" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        {/* Lines */}
        <AnimatePresence>
          {connections.map((line, idx) => (
            <motion.line
              key={line.id}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke={accentColor || line.color}
              strokeWidth="0.15"
              strokeDasharray="1, 2"
              opacity="0.2"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ 
                pathLength: 1, 
                opacity: 0.2,
                transition: { delay: idx * 0.1, duration: 1.5, ease: "easeInOut" }
              }}
              exit={{ opacity: 0 }}
            />
          ))}
        </AnimatePresence>

        {/* Stars */}
        <AnimatePresence>
          {stars.map((star, idx) => {
            const parallaxX = (mousePos.x - 50) * 0.05;
            const parallaxY = (mousePos.y - 50) * 0.05;
            
            return (
              <motion.g
                key={star.id}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ 
                  scale: 1, 
                  opacity: star.opacity,
                  transition: { delay: idx * 0.05 + 0.5, type: 'spring', stiffness: 100 }
                }}
                exit={{ scale: 0, opacity: 0 }}
                onMouseEnter={() => setHoveredStar(star)}
                onMouseLeave={() => setHoveredStar(null)}
                style={{ cursor: 'pointer' }}
              >
                {/* Star Glow */}
                <motion.circle
                  cx={star.x + parallaxX}
                  cy={star.y + parallaxY}
                  r={star.size / 2 + 1}
                  fill={accentColor || star.color}
                  opacity="0.3"
                  style={{ filter: 'blur(1px)' }}
                  animate={star.pulse ? {
                    scale: [1, 1.4, 1],
                    opacity: [0.1, 0.4, 0.1]
                  } : {}}
                  transition={{ repeat: Infinity, duration: 3 + Math.random() * 2 }}
                />
                
                {/* Star Body */}
                <motion.circle
                  cx={star.x + parallaxX}
                  cy={star.y + parallaxY}
                  r={star.size / 6}
                  fill={accentColor || star.color}
                  style={{ 
                    filter: `drop-shadow(0 0 2px ${accentColor || star.color})`,
                  }}
                  animate={star.pulse ? {
                    opacity: [0.6, 1, 0.6]
                  } : {}}
                  transition={{ repeat: Infinity, duration: 2 + Math.random() * 2 }}
                />

                {/* Interaction Hitbox */}
                <circle
                  cx={star.x + parallaxX}
                  cy={star.y + parallaxY}
                  r="3"
                  fill="transparent"
                  className="pointer-events-auto"
                />
              </motion.g>
            );
          })}
        </AnimatePresence>
      </svg>

      {/* Central Badge for Mock Data */}
      <AnimatePresence>
        {isMockData && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              className="px-8 py-5 rounded-[2rem] bg-white/10 dark:bg-white/5 backdrop-blur-xl border border-white/20 shadow-2xl flex flex-col items-center gap-2 max-w-[280px] text-center"
            >
              <div className="w-12 h-12 rounded-full bg-theme-accent/20 flex items-center justify-center text-theme-accent mb-1">
                <span className="material-symbols-outlined text-2xl font-bold">auto_awesome</span>
              </div>
              <h3 className="text-sm font-black text-theme-text uppercase tracking-widest leading-tight">Пример созвездий</h3>
              <p className="text-[10px] font-bold text-theme-muted uppercase tracking-wider opacity-60">(Пока нет данных)</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {hoveredStar && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            className="absolute pointer-events-none z-50 bg-theme-card/90 backdrop-blur-xl border border-theme-border p-4 rounded-2xl shadow-2xl min-w-[240px]"
            style={{ 
              left: `${Math.max(5, Math.min(75, mousePos.x + 2))}%`, 
              top: `${Math.max(5, Math.min(75, mousePos.y + 2))}%` 
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-theme-muted">
                {new Date(hoveredStar.session.startTime).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
              </span>
              <div className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-tighter ${hoveredStar.session.isDeepWork ? 'bg-theme-accent/20 text-theme-accent' : 'bg-slate-500/20 text-slate-400'}`}>
                {hoveredStar.session.isDeepWork ? 'Deep Work' : 'Regular Focus'}
              </div>
            </div>
            <h4 className="text-sm font-bold text-theme-text mb-1">{hoveredStar.session.taskTitle}</h4>
            <div className="flex items-center gap-3 mt-3">
              <div className="flex flex-col">
                <span className="text-[9px] text-theme-muted uppercase font-bold">Длительность</span>
                <span className="text-xs text-theme-text font-mono">{hoveredStar.session.duration} мин</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] text-theme-muted uppercase font-bold">Энергия</span>
                <span className="text-xs text-theme-text capitalize">{hoveredStar.session.energy === 'high' ? 'Высокая' : 'Низкая'}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Parallax distant stars (simple CSS background) */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{ 
          backgroundImage: 'radial-gradient(1px 1px at 20px 30px, var(--color-theme-text), transparent), radial-gradient(1.5px 1.5px at 100px 150px, var(--color-theme-text), transparent)',
          backgroundSize: '200px 200px',
          transform: `translate(${(mousePos.x - 50) * 0.1}px, ${(mousePos.y - 50) * 0.1}px)`
        }}
      />
    </div>
  );
}
