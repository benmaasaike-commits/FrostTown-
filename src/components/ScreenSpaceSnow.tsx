import React, { useEffect, useRef } from 'react';
import { GameEngine } from '../game/gameEngine';
import { getMobileProfile } from '../game/mobile';

interface ScreenSpaceSnowProps {
  engineRef: React.RefObject<GameEngine | null>;
  enabled?: boolean;
}

interface ScreenParticle {
  x: number;
  y: number;
  depth: number; // 0.1 (distant, small, slow) to 1.0 (foreground, larger, fast)
  size: number;
  baseVx: number;
  baseVy: number;
  alpha: number;
  swaySpeed: number;
  swayOffset: number;
}

export const ScreenSpaceSnow: React.FC<ScreenSpaceSnowProps> = ({
  engineRef,
  enabled = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const PARTICLE_COUNT = getMobileProfile().isMobile ? 65 : 115;
    const particles: ScreenParticle[] = [];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const depth = 0.2 + Math.random() * 0.8; // 0.2 to 1.0
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        depth,
        size: (1.2 + depth * 2.8),
        baseVx: (Math.random() - 0.4) * 0.8,
        baseVy: 1.2 + depth * 2.2,
        alpha: 0.15 + depth * 0.45,
        swaySpeed: 1.2 + Math.random() * 2.0,
        swayOffset: Math.random() * Math.PI * 2,
      });
    }

    let lastTime = performance.now();
    let timeAcc = 0;

    // Smoothed vehicle screen velocity for buttery fluid responsiveness
    let smoothVehicleScreenVx = 0;
    let smoothVehicleScreenVy = 0;

    const render = (now: number) => {
      animId = requestAnimationFrame(render);
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      timeAcc += dt;

      // Extract real-time vehicle movement from engine if available
      let targetScreenVx = 0;
      let targetScreenVy = 0;
      let weatherIntensity = 0.35;
      let isBoosting = false;

      const engine = engineRef.current;
      if (engine && !engine.isPaused) {
        weatherIntensity = engine.weatherState?.intensity ?? 0.35;
        isBoosting = engine.isBoosting;

        const speed = engine.playerSpeed || 0;
        const angle = engine.playerAngle || 0;

        // Vehicle forward heading in 3D:
        // forwardX = sin(angle), forwardZ = cos(angle)
        // Camera looks from isometric (+X, +Y, +Z) towards (0, 0, 0)
        // In this isometric projection:
        // Screen X is roughly aligned with (forwardX - forwardZ)
        // Screen Y is roughly aligned with (forwardX + forwardZ) * 0.5 - vertical velocity
        const forwardX = Math.sin(angle);
        const forwardZ = Math.cos(angle);

        // Project 3D vehicle motion vector onto 2D screen coordinates
        // When vehicle moves forward, relative apparent wind blows OPPOSITE to vehicle motion
        const screenDirX = (forwardX - forwardZ) * 0.707;
        const screenDirY = (forwardX + forwardZ) * 0.48;

        // Scale by vehicle speed (m/s)
        targetScreenVx = -screenDirX * speed * 42.0;
        targetScreenVy = -screenDirY * speed * 35.0;
      }

      // Smooth velocity transitions so snow gently shifts as vehicle turns & accelerates
      const smoothing = Math.min(1.0, dt * 7.5);
      smoothVehicleScreenVx += (targetScreenVx - smoothVehicleScreenVx) * smoothing;
      smoothVehicleScreenVy += (targetScreenVy - smoothVehicleScreenVy) * smoothing;

      ctx.clearRect(0, 0, width, height);

      // Base wind shifts with weather intensity
      const weatherWindX = (weatherIntensity - 0.25) * 45;
      const weatherWindY = weatherIntensity * 30;

      const speedMagnitude = Math.hypot(smoothVehicleScreenVx, smoothVehicleScreenVy);
      const isFast = speedMagnitude > 25 || isBoosting;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = particles[i];

        // Parallax depth: foreground particles react much stronger to vehicle velocity
        const reactionFactor = 0.4 + p.depth * 1.1;
        const vx = p.baseVx + weatherWindX * p.depth + smoothVehicleScreenVx * reactionFactor;
        const vy = p.baseVy + weatherWindY * p.depth + smoothVehicleScreenVy * reactionFactor;

        // Subtle harmonic sway for fluffy organic feel
        const sway = Math.sin(timeAcc * p.swaySpeed + p.swayOffset) * (1.2 * p.depth);

        p.x += (vx + sway) * dt * 60 * 0.55;
        p.y += vy * dt * 60 * 0.55;

        // Wrap around screen boundaries with margin
        const margin = 20;
        if (p.x < -margin) p.x = width + margin;
        else if (p.x > width + margin) p.x = -margin;

        if (p.y < -margin) p.y = height + margin;
        else if (p.y > height + margin) p.y = -margin;

        // Draw particle
        const alpha = Math.min(0.9, p.alpha * (0.7 + weatherIntensity * 0.6));

        if (isFast && p.depth > 0.45) {
          // Render subtle motion streak when plow speeds or boosts
          const streakLen = Math.min(18, (speedMagnitude * 0.18 + (isBoosting ? 8 : 0)) * p.depth);
          const normVx = vx / (Math.hypot(vx, vy) || 1);
          const normVy = vy / (Math.hypot(vx, vy) || 1);

          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.8})`;
          ctx.lineWidth = Math.max(1, p.size * 0.65);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - normVx * streakLen, p.y - normVy * streakLen);
          ctx.stroke();
        } else {
          // Render soft atmospheric circular snowflake
          ctx.fillStyle = `rgba(240, 248, 255, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle frost condensation at screen edges during blizzard whiteout
      if (weatherIntensity > 0.75) {
        const frostAlpha = Math.min(0.22, (weatherIntensity - 0.75) * 0.8);
        const grad = ctx.createRadialGradient(
          width / 2,
          height / 2,
          Math.min(width, height) * 0.45,
          width / 2,
          height / 2,
          Math.max(width, height) * 0.75
        );
        grad.addColorStop(0, 'rgba(210, 235, 255, 0)');
        grad.addColorStop(1, `rgba(220, 240, 255, ${frostAlpha})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [enabled]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-10 select-none"
      style={{ mixBlendMode: 'screen' }}
    />
  );
};
