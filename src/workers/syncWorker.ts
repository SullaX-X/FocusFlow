
import { Discipline } from '../types';

self.onmessage = (e: MessageEvent) => {
  const { type, payload } = e.data;

  if (type === 'MERGE_DATA') {
    const { remoteData, localDisciplines, localStats, localInbox } = payload;
    
    let mergedDisciplines = [...localDisciplines];
    let mergedStats = { ...localStats };
    let mergedInbox = [...localInbox];

    if (remoteData.disciplines && Array.isArray(remoteData.disciplines)) {
      remoteData.disciplines.forEach((rDisc: Discipline) => {
        const lDiscIndex = mergedDisciplines.findIndex(d => d.id === rDisc.id);
        if (lDiscIndex !== -1) {
          const lDisc = mergedDisciplines[lDiscIndex];
          const mergedHistory = { ...rDisc.history, ...lDisc.history };
          mergedDisciplines[lDiscIndex] = { 
            ...rDisc, 
            ...lDisc, 
            history: mergedHistory 
          };
        } else {
          mergedDisciplines.push(rDisc);
        }
      });
    }

    if (remoteData.stats) {
      mergedStats = { ...remoteData.stats, ...localStats };
      mergedStats.focusDust = Math.max(Number(localStats.focusDust) || 0, Number(remoteData.stats.focusDust) || 0);
      
      if (remoteData.stats.dailyMinutes) {
        const combinedDaily = { ...remoteData.stats.dailyMinutes };
        Object.keys(localStats.dailyMinutes || {}).forEach(date => {
          combinedDaily[date] = Math.max(combinedDaily[date] || 0, localStats.dailyMinutes[date] || 0);
        });
        mergedStats.dailyMinutes = combinedDaily;
      }
      
      if (remoteData.stats.disciplineMinutes) {
        const combinedDisc = { ...remoteData.stats.disciplineMinutes };
        Object.keys(localStats.disciplineMinutes || {}).forEach(id => {
          combinedDisc[id] = Math.max(combinedDisc[id] || 0, localStats.disciplineMinutes[id] || 0);
        });
        mergedStats.disciplineMinutes = combinedDisc;
      }
    }

    if (remoteData.inbox && Array.isArray(remoteData.inbox)) {
      remoteData.inbox.forEach((rItem: any) => {
        if (!mergedInbox.find((i: any) => i.id === rItem.id)) {
          mergedInbox.push(rItem);
        }
      });
    }

    self.postMessage({ 
      type: 'MERGE_COMPLETE', 
      payload: { mergedDisciplines, mergedStats, mergedInbox } 
    });
  }
};
