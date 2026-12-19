import { 
  doc, 
  getDoc, 
  setDoc, 
  serverTimestamp,
  onSnapshot
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

export interface SyncData {
  stats: any;
  disciplines: any[];
  inbox: any[];
  settings: any;
  lastSynced?: any;
  version?: string;
}

class SyncService {
  private static instance: SyncService;
  private unsubscribe: (() => void) | null = null;
  private isInitialLoad = true;

  private constructor() {}

  public static getInstance(): SyncService {
    if (!SyncService.instance) {
      SyncService.instance = new SyncService();
    }
    return SyncService.instance;
  }

  public merge(local: SyncData, remote: SyncData): SyncData {
    const merged: SyncData = { ...local };

    // Stats Merge: non-destructive union taking max metrics and deduplicating arrays/sessions
    if (remote.stats) {
      const lStats = local.stats || {};
      const rStats = remote.stats;

      const dailyMinutes: Record<string, number> = { ...(rStats.dailyMinutes || {}) };
      Object.entries(lStats.dailyMinutes || {}).forEach(([k, v]) => {
        dailyMinutes[k] = Math.max(Number(dailyMinutes[k]) || 0, Number(v) || 0);
      });

      const disciplineMinutes: Record<string, number> = { ...(rStats.disciplineMinutes || {}) };
      Object.entries(lStats.disciplineMinutes || {}).forEach(([k, v]) => {
        disciplineMinutes[k] = Math.max(Number(disciplineMinutes[k]) || 0, Number(v) || 0);
      });

      const sessionMap = new Map<string, any>();
      (Array.isArray(rStats.sessions) ? rStats.sessions : []).forEach((s: any) => {
        if (s?.id) sessionMap.set(s.id, s);
      });
      (Array.isArray(lStats.sessions) ? lStats.sessions : []).forEach((s: any) => {
        if (s?.id) sessionMap.set(s.id, s);
      });

      const unlockedThemes = Array.from(new Set([
        ...(Array.isArray(rStats.unlockedThemes) ? rStats.unlockedThemes : []),
        ...(Array.isArray(lStats.unlockedThemes) ? lStats.unlockedThemes : []),
      ]));

      const unlockedSounds = Array.from(new Set([
        ...(Array.isArray(rStats.unlockedSounds) ? rStats.unlockedSounds : []),
        ...(Array.isArray(lStats.unlockedSounds) ? lStats.unlockedSounds : []),
      ]));

      const unlockedAchievements = Array.from(new Set([
        ...(Array.isArray(rStats.unlockedAchievements) ? rStats.unlockedAchievements : []),
        ...(Array.isArray(lStats.unlockedAchievements) ? lStats.unlockedAchievements : []),
      ]));

      merged.stats = {
        ...rStats,
        ...lStats,
        focusDust: Math.max(Number(rStats.focusDust) || 0, Number(lStats.focusDust) || 0),
        dailyMinutes,
        disciplineMinutes,
        sessions: Array.from(sessionMap.values()),
        unlockedThemes,
        unlockedSounds,
        unlockedAchievements,
        userName: lStats.userName !== undefined ? lStats.userName : rStats.userName,
        weeklyGoal: lStats.weeklyGoal !== undefined ? lStats.weeklyGoal : rStats.weeklyGoal,
        dailyGoal: lStats.dailyGoal !== undefined ? lStats.dailyGoal : rStats.dailyGoal,
      };
    }

    // Disciplines Merge: Merge by ID and union history check-ins
    if (Array.isArray(remote.disciplines)) {
      const mergedDisciplines = [...(local.disciplines || [])];
      remote.disciplines.forEach((rDisc) => {
        const index = mergedDisciplines.findIndex(lDisc => lDisc.id === rDisc.id);
        if (index === -1) {
          mergedDisciplines.push(rDisc);
        } else {
          const lDisc = mergedDisciplines[index];
          mergedDisciplines[index] = {
            ...lDisc,
            history: { ...(rDisc.history || {}), ...(lDisc.history || {}) },
          };
        }
      });
      merged.disciplines = mergedDisciplines;
    }

    // Inbox Merge: preserve encrypted strings safely
    if (typeof local.inbox === 'string') {
      merged.inbox = local.inbox;
    } else if (remote.inbox) {
      const mergedInbox = Array.isArray(local.inbox) ? [...local.inbox] : [];
      if (Array.isArray(remote.inbox)) {
        remote.inbox.forEach(rItem => {
          if (rItem && !mergedInbox.find(i => i.id === rItem.id)) {
            mergedInbox.push(rItem);
          }
        });
        merged.inbox = mergedInbox;
      } else if (typeof remote.inbox === 'string' && mergedInbox.length === 0) {
        merged.inbox = remote.inbox as any;
      }
    }

    // Settings Merge: Remote wins if exists
    if (remote.settings) {
      merged.settings = { ...local.settings, ...remote.settings };
    }

    return merged;
  }

  public async saveToCloud(data: Partial<SyncData>) {
    const user = auth.currentUser;
    if (!user) return;

    try {
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, {
        ...data,
        lastSynced: serverTimestamp()
      }, { merge: true });
    } catch (error) {
      console.error('Error saving to cloud:', error);
      throw error;
    }
  }

  public async loadFromCloud(): Promise<SyncData | null> {
    const user = auth.currentUser;
    if (!user) return null;

    try {
      const userRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(userRef);
      if (docSnap.exists()) {
        return docSnap.data() as SyncData;
      }
      return null;
    } catch (error) {
      console.error('Error loading from cloud:', error);
      throw error;
    }
  }

  public subscribeToChanges(callback: (data: SyncData) => void) {
    const user = auth.currentUser;
    if (!user) return () => {};

    const userRef = doc(db, 'users', user.uid);
    return onSnapshot(userRef, (doc) => {
      if (doc.exists()) {
        callback(doc.data() as SyncData);
      }
    });
  }

  public onAuthChange(callback: (user: User | null) => void) {
    return onAuthStateChanged(auth, callback);
  }
}

export const syncService = SyncService.getInstance();
