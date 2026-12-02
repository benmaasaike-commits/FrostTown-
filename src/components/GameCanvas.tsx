import React, { useEffect, useRef } from 'react';
import { GameEngine, GameEngineCallbacks } from '../game/gameEngine';

interface GameCanvasProps {
  callbacks: GameEngineCallbacks;
  onEngineReady: (engine: GameEngine) => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ callbacks, onEngineReady }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const callbacksRef = useRef<GameEngineCallbacks>(callbacks);

  // Keep latest callbacks in ref without re-triggering effect
  useEffect(() => {
    callbacksRef.current = callbacks;
    if (engineRef.current) {
      engineRef.current.callbacks = callbacks;
    }
  }, [callbacks]);

  useEffect(() => {
    if (!mountRef.current) return;

    // Instantiate 3D game engine once
    const engine = new GameEngine(mountRef.current, callbacksRef.current);
    engineRef.current = engine;
    onEngineReady(engine);

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full overflow-hidden bg-slate-950 select-none touch-none mobile-game-canvas"
    />
  );
};
