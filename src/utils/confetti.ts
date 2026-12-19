import canvasConfetti from 'canvas-confetti';

let myConfetti: any = canvasConfetti;

if (typeof document !== 'undefined') {
  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.top = '0px';
  canvas.style.left = '0px';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '3001';
  document.body.appendChild(canvas);
  
  myConfetti = canvasConfetti.create(canvas, {
    resize: true,
    useWorker: false
  });
}

const safeConfetti: any = (options?: any) => {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    if (root.classList.contains('no-animations') || root.classList.contains('performance-mode')) {
      return null;
    }
  }
  return myConfetti(options);
};

safeConfetti.reset = () => {
  if (myConfetti && typeof myConfetti.reset === 'function') {
    myConfetti.reset();
  }
};

export default safeConfetti;
