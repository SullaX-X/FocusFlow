
let intervalId: ReturnType<typeof setInterval> | null = null;
let timeLeft = 0;
let isActive = false;
let isOvertime = false;
let lastTick = 0;

self.onmessage = (e: MessageEvent) => {
  const { type, payload } = e.data;

  switch (type) {
    case 'START':
      isActive = true;
      lastTick = Date.now();
      if (!intervalId) {
        intervalId = setInterval(() => {
          if (isActive) {
            const now = Date.now();
            const delta = now - lastTick;
            const secondsPassed = Math.floor(delta / 1000);
            
            if (secondsPassed >= 1) {
              lastTick += secondsPassed * 1000;
              self.postMessage({ type: 'TICK', payload: { secondsPassed } });
            }
          }
        }, 500); // Check more frequently than 1s for accuracy
      }
      break;

    case 'PAUSE':
      isActive = false;
      break;

    case 'STOP':
      isActive = false;
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      break;

    case 'RESET':
      isActive = false;
      lastTick = 0;
      break;
      
    case 'SYNC_TIME':
      lastTick = Date.now();
      break;
  }
};
