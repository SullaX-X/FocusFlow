export type EnergyLevel = 'high' | 'low';
export type TaskStatus = 'plan' | 'in_progress' | 'done';

export interface SubTask {
  id: string;
  title: string;
  isCompleted: boolean;
}

export interface Task {
  id: string;
  disciplineId?: string;
  title: string;
  description?: string;
  status: TaskStatus;
  energy?: EnergyLevel;
  contentUrl?: string; // For summarizing
  summary?: string;
  quiz?: string[]; // Questions from AI
  subtasks?: SubTask[];
  createdAt: string;
}

export interface Theme {
  id: string;
  name: string;
  tasks: Task[];
}

export interface Discipline {
  id: string;
  name: string;
  description: string;
  history: Record<string, boolean>; // Still keeping for heatmap/streak
  icon: string;
  color: string;
  createdAt: string;
  themes?: Theme[]; // Optional for backwards compatibility
  scheduleDays?: number[]; // Optional weekdays (0=Sun .. 6=Sat); empty/undefined = daily/flexible
}

export interface InboxItem {
  id: string;
  text: string;
  createdAt: string;
  metadata?: {
    date?: string;
    energy?: string;
    category?: string;
  };
}

export interface Session {
  id: string;
  startTime: string; // ISO
  duration: number; // minutes
  disciplineId: string | 'free';
  isDeepWork: boolean; // no pauses
  energy: EnergyLevel;
  isEarlyMorning: boolean; // before 9 AM
  taskTitle?: string;
  categoryColor?: string;
}

export type Tab = 'dashboard' | 'disciplines' | 'statistics' | 'settings' | 'profile';

export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPast14Days(): string[] {
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(formatDate(d));
  }
  return days;
}

export function getPast7Days(): string[] {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(formatDate(d));
  }
  return days;
}

export function toLocalDateStr(isoOrDate: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) return isoOrDate;
  const dt = new Date(isoOrDate);
  return isNaN(dt.getTime()) ? isoOrDate.slice(0, 10) : formatDate(dt);
}

export function calculateStreak(history: Record<string, boolean>, scheduleDays?: number[]): number {
  if (!history) return 0;
  
  let currentStreak = 0;
  const maxDays = 36500;
  const d = new Date();
  // We check from today backwards
  let checkDate = formatDate(d);

  // Schedule-aware streak: rest days are skipped without breaking the streak
  if (scheduleDays && scheduleDays.length > 0 && scheduleDays.length < 7) {
    const activeDates = Object.keys(history).filter(k => history[k]).sort();
    if (activeDates.length === 0) return 0;
    const earliestDate = activeDates[0];

    for (let i = 0; i < maxDays; i++) {
      const dateStr = formatDate(d);
      if (i > 0 && dateStr < earliestDate) break;

      if (history[dateStr]) {
        currentStreak++;
      } else if (scheduleDays.includes(d.getDay())) {
        if (i > 0) {
          break; // Missed a scheduled day before today
        }
      }
      d.setDate(d.getDate() - 1);
    }

    return currentStreak;
  }
  
  // If not done today, we can check yesterday. If not done yesterday either, streak is 0.
  if (!history[checkDate]) {
    d.setDate(d.getDate() - 1);
    checkDate = formatDate(d);
    if (!history[checkDate]) {
      return 0; // Missed both today and yesterday
    }
  }
  
  // Count backwards
  while (history[checkDate] && currentStreak < maxDays) {
    currentStreak++;
    d.setDate(d.getDate() - 1);
    checkDate = formatDate(d);
  }
  
  return currentStreak;
}

export function calculateGlobalStreak(disciplines: Discipline[], dailyMinutes?: Record<string, number>): number {
  const hasDisciplines = Array.isArray(disciplines) && disciplines.length > 0;
  const hasDailyMinutes = Boolean(dailyMinutes && Object.keys(dailyMinutes).length > 0);
  if (!hasDisciplines && !hasDailyMinutes) return 0;
  
  let currentStreak = 0;
  const maxDays = 36500;
  const d = new Date();
  let checkDate = formatDate(d);
  
  // Fair streak: ANY completed discipline OR focus time logged lights up the day
  const isActiveDay = (dateStr: string) => {
    const anyDiscDone = hasDisciplines && disciplines.some(disc => Boolean(disc.history && disc.history[dateStr]));
    const hasFocusTime = Number(dailyMinutes?.[dateStr] || 0) > 0;
    return anyDiscDone || hasFocusTime;
  };
  
  if (!isActiveDay(checkDate)) {
    d.setDate(d.getDate() - 1);
    checkDate = formatDate(d);
    if (!isActiveDay(checkDate)) {
      return 0;
    }
  }
  
  while (isActiveDay(checkDate) && currentStreak < maxDays) {
    currentStreak++;
    d.setDate(d.getDate() - 1);
    checkDate = formatDate(d);
  }
  
  return currentStreak;
}
