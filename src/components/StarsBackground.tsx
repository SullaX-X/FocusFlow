import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';

import { useTheme } from '../services/ThemeContext';

interface Star {
  x: number;
  y: number;
  size: number;
  opacity: number;
  twinkle: number;
  twinkleSpeed: number;
}

function StarsBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stars = useRef<Star[]>([]);
  const animationRef = useRef<number>(null);
  const { powerSaving, showBackgroundEffects, staticElements, performanceMode } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initStars();
    };

    const initStars = () => {
      stars.current = Array.from({ length: powerSaving ? 50 : 100 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2,
        opacity: Math.random() * 0.5,
        twinkle: Math.random() * Math.PI,
        twinkleSpeed: 0.02 + Math.random() * 0.03,
      }));
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    let lastTime = 0;
    const fps = powerSaving ? 30 : 60;
    const interval = 1000 / fps;

    const drawStars = (twinkleActive: boolean) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      stars.current.forEach((star) => {
        if (twinkleActive) {
          star.twinkle += star.twinkleSpeed;
        }
        const opacity = twinkleActive ? (star.opacity + Math.sin(star.twinkle) * 0.2) : star.opacity;
        
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.1, opacity)})`;
        ctx.fill();
      });
    };

    const shouldAnimate = showBackgroundEffects && !staticElements && !performanceMode;

    const animate = (time: number) => {
      if (!shouldAnimate || document.hidden) {
        animationRef.current = null;
        return;
      }
      
      const delta = time - lastTime;
      if (delta < interval) {
        animationRef.current = requestAnimationFrame(animate);
        return;
      }
      lastTime = time - (delta % interval);

      drawStars(true);

      animationRef.current = requestAnimationFrame(animate);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current);
          animationRef.current = null;
        }
      } else if (shouldAnimate && !animationRef.current) {
        lastTime = performance.now();
        animationRef.current = requestAnimationFrame(animate);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    drawStars(false);
    if (shouldAnimate && !document.hidden) {
      animationRef.current = requestAnimationFrame(animate);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [powerSaving, showBackgroundEffects, staticElements, performanceMode]);

  return (
    <motion.canvas
      ref={canvasRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 pointer-events-none z-[-1]"
    />
  );
}

export default StarsBackground;
