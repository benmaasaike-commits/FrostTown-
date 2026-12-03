import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundManager } from './audio/synthAudio';
import { AdventureHUD } from './components/AdventureHUD';
import { DefeatModal } from './components/DefeatModal';
import { GleeLoadingScreen } from './components/GleeLoadingScreen';
import { OfflineIndicator } from './components/PWAControls';
import { MobileOrientationGate } from './components/MobileOrientationGate';
import { enterMobileFullscreen, getMobileProfile } from './game/mobile';
import { GLEE_BRAND } from './game/gameConfig';
import { loadSaveData, updateSaveData } from './game/persistence';
import { GameCanvas } from './components/GameCanvas';
import { GarageModal } from './components/GarageModal';
import { HUD } from './components/HUD';
import { LeaderboardModal } from './components/LeaderboardModal';
import { PauseModal } from './components/PauseModal';
import { ScreenSpaceSnow } from './components/ScreenSpaceSnow';
import { TitleScreen } from './components/TitleScreen';
import { VictoryModal } from './components/VictoryModal';
import { VirtualControls } from './components/VirtualControls';
import { GameEngine } from './game/gameEngine';
import { CareerManager } from './game/achievements';
import {
  FloatingText,
  GameMode,
  GameState,
  Mission,
  TimeOfDay,
  VehicleUpgrades,
  VisualCustomization,
  WeatherState,
} from './game/types';

export default function App() {
  const [mobile] = useState(() => getMobileProfile().isMobile);
  const [initialSave] = useState(() => loadSaveData());
  const [engineReady, setEngineReady] = useState(false);
  const [bootComplete, setBootComplete] = useState(false);
  const [bootProgress, setBootProgress] = useState(0);
  const [gameState, setGameState] = useState<GameState>('title');
  const [previousState, setPreviousState] = useState<GameState>('title');
  const [coins, setCoins] = useState(initialSave.coins);
  const [combo, setCombo] = useState(1);
  const [clearancePct, setClearancePct] = useState(0);
  const [currentScore, setCurrentScore] = useState(0);
  const [speedKmH, setSpeedKmH] = useState(0);
  const [boostPct, setBoostPct] = useState(100);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(initialSave.settings.timeOfDay);
  const [cameraView, setCameraView] = useState<'iso' | 'chase' | 'top'>(initialSave.settings.cameraView);
  const [isMuted, setIsMuted] = useState(initialSave.settings.isMuted);
  const [isMusicEnabled, setIsMusicEnabled] = useState(initialSave.settings.musicEnabled);
  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [completedMission, setCompletedMission] = useState<Mission | null>(null);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);

  const [weatherState, setWeatherState] = useState<WeatherState>({
    current: 'flurries',
    intensity: 0.35,
    name: 'Gentle Flurries',
    icon: '❄️',
    durationLeft: 45,
    totalDuration: 45,
    nextWeather: 'steady',
    forecast: [],
  });

  const [upgrades, setUpgrades] = useState<VehicleUpgrades>(initialSave.upgrades);

  const [customization, setCustomization] = useState<VisualCustomization>(initialSave.customization);

  const engineRef = useRef<GameEngine | null>(null);

  useEffect(() => {
    const started = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = Math.min(1, (performance.now() - started) / 2200);
      const target = engineReady ? 100 : Math.min(92, Math.round(elapsed * 92));
      setBootProgress((previous) => Math.max(previous, target));
      if (engineReady && elapsed >= 1) {
        setBootProgress(100);
        setBootComplete(true);
        window.clearInterval(timer);
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [engineReady]);


  // Engine callbacks
  const onScoreUpdate = useCallback(
    (newCoins: number, newCombo: number, newClearance: number, newScore: number) => {
      setCoins(newCoins);
      setCombo(newCombo);
      setClearancePct(newClearance);
      setCurrentScore(newScore);
    },
    []
  );

  const onSpeedUpdate = useCallback((kmh: number, boost: number) => {
    setSpeedKmH(kmh);
    setBoostPct(boost);
  }, []);

  const onWeatherUpdate = useCallback((weather: WeatherState) => {
    setWeatherState(weather);
  }, []);

  const onMissionProgress = useCallback((mission: Mission, completed: boolean) => {
    if (!completed || gameState !== 'playing') return;
    if (mission.id !== 'm4' && mission.id !== 'm5') {
      setActiveMission(mission);
      return;
    }
    setCompletedMission(mission);
    if (engineRef.current) engineRef.current.isPaused = true;
    setGameState('victory');
  }, [gameState]);

  const onFloatingText = useCallback((item: FloatingText) => {
    setFloatingTexts((prev) => [...prev.slice(-6), item]);
  }, []);

  // Clean expired floating text after 1.4s
  useEffect(() => {
    if (floatingTexts.length === 0) return;
    const timer = setTimeout(() => {
      setFloatingTexts((prev) => prev.filter((t) => Date.now() - t.createdAt < 1400));
    }, 500);
    return () => clearTimeout(timer);
  }, [floatingTexts]);

  // Handle engine ready
  const handleEngineReady = (engine: GameEngine) => {
    engineRef.current = engine;
    engine.coins = initialSave.coins;
    engine.upgrades = { ...initialSave.upgrades };
    engine.visualCustomization = { ...initialSave.customization };
    engine.cameraViewMode = initialSave.settings.cameraView;
    engine.setTimeOfDay(initialSave.settings.timeOfDay);
    engine.rebuildPlayerPlow();
    setCoins(engine.coins);
    setUpgrades({ ...engine.upgrades });
    setCustomization({ ...engine.visualCustomization });
    setActiveMission(engine.missions[0]);
    setEngineReady(true);
  };

  // Keyboard controls for game shell navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          startGame('campaign');
        } else if (e.key === 'l' || e.key === 'L') {
          openLeaderboard();
        }
        return;
      }

      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (gameState === 'playing') {
          pauseGame();
        } else if (gameState === 'paused') {
          resumeGame();
        } else if (gameState === 'leaderboard') {
          closeLeaderboard();
        }
      }

      if (e.key === 'e' || e.key === 'E') {
        if (gameState === 'playing') {
          openGarage();
        } else if (gameState === 'garage') {
          closeGarage();
        }
      }

      if (e.key === 'l' || e.key === 'L') {
        if (gameState === 'playing' || gameState === 'paused') {
          openLeaderboard();
        } else if (gameState === 'leaderboard') {
          closeLeaderboard();
        }
      }

      if (e.key === 'f' || e.key === 'F') {
        soundManager.playHorn();
      }

      if (e.key === 'm' || e.key === 'M') {
        toggleMute();
      }

      if (e.key === 'c' || e.key === 'C') {
        toggleCamera();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, previousState]);

  const startGame = (mode: GameMode) => {
    if (mobile) void enterMobileFullscreen();
    if (engineRef.current) {
      engineRef.current.startGame(mode);
      const adventureIndex = engineRef.current.adventure?.getState().missionIndex ?? engineRef.current.currentMissionIndex;
      setActiveMission(mode === 'campaign' ? engineRef.current.missions[adventureIndex] : null);
    }
    setGameState('playing');
  };

  const pauseGame = () => {
    if (engineRef.current) engineRef.current.isPaused = true;
    setGameState('paused');
  };

  const resumeGame = () => {
    if (engineRef.current) engineRef.current.isPaused = false;
    setGameState('playing');
  };

  const restartCurrentMission = () => {
    if (engineRef.current) {
      engineRef.current.resetLevel();
      engineRef.current.isPaused = false;
    }
    setGameState('playing');
  };

  const returnToTitle = () => {
    if (engineRef.current) {
      engineRef.current.isTitleScreen = true;
      engineRef.current.isPaused = false;
      engineRef.current.adventure?.dispose();
      engineRef.current.adventure = null;
      engineRef.current.resetLevel();
    }
    setGameState('title');
  };

  const openGarage = () => {
    if (engineRef.current) engineRef.current.isPaused = true;
    setGameState('garage');
  };

  const closeGarage = () => {
    if (engineRef.current) engineRef.current.isPaused = false;
    setGameState('playing');
  };

  const openLeaderboard = () => {
    setPreviousState(gameState);
    if (engineRef.current && gameState === 'playing') {
      engineRef.current.isPaused = true;
    }
    setGameState('leaderboard');
  };

  const closeLeaderboard = () => {
    if (engineRef.current && previousState === 'playing') {
      engineRef.current.isPaused = false;
    }
    setGameState(previousState);
  };

  const handleUpgrade = (key: keyof VehicleUpgrades, cost: number) => {
    if (!engineRef.current) return;
    const nextLevel = engineRef.current.upgrades[key] + 1;
    engineRef.current.upgrades[key] = nextLevel;
    engineRef.current.coins -= cost;
    engineRef.current.rebuildPlayerPlow();

    updateSaveData({ coins: engineRef.current.coins, upgrades: { ...engineRef.current.upgrades } });
    CareerManager.addStat('upgradesPurchased', 1);
    setCoins(engineRef.current.coins);
    setUpgrades({ ...engineRef.current.upgrades });
  };

  const handleUpdateCustomization = (custom: Partial<VisualCustomization>) => {
    if (!engineRef.current) return;
    const updated = { ...customization, ...custom };
    setCustomization(updated);
    engineRef.current.visualCustomization = updated;
    if (custom.colorIndex !== undefined) {
      engineRef.current.vehicleColorTheme = custom.colorIndex;
    }
    engineRef.current.rebuildPlayerPlow();
    updateSaveData({ customization: updated });
  };

  const handleNextMission = () => {
    if (!engineRef.current) return;
    if (completedMission) {
      engineRef.current.coins += completedMission.rewardCoins;
      setCoins(engineRef.current.coins);
      updateSaveData({ coins: engineRef.current.coins });
    }
    if (completedMission?.id === 'm5') {
      if (engineRef.current) {
        engineRef.current.isTitleScreen = true;
        engineRef.current.isPaused = false;
      }
      setCompletedMission(null);
      setGameState('title');
      return;
    }
    engineRef.current.nextMission();
    const adventureIndex = engineRef.current.adventure?.getState().missionIndex ?? engineRef.current.currentMissionIndex;
    setActiveMission(engineRef.current.missions[adventureIndex]);
    setCompletedMission(null);
    setGameState('playing');
  };

  const handleContinuePlowing = () => {
    if (completedMission && engineRef.current) {
      engineRef.current.coins += completedMission.rewardCoins;
      setCoins(engineRef.current.coins);
    }
    setCompletedMission(null);
    setGameState('playing');
  };

  const handleClaimReward = (rewardAmount: number) => {
    setCoins((prev) => {
      const next = prev + rewardAmount;
      if (engineRef.current) {
        engineRef.current.coins = next;
      }
      updateSaveData({ coins: next });
      return next;
    });
  };

  const toggleTimeOfDay = () => {
    if (!engineRef.current) return;
    const order: TimeOfDay[] = ['morning', 'sunset', 'night'];
    const next = order[(order.indexOf(timeOfDay) + 1) % order.length];
    engineRef.current.setTimeOfDay(next);
    setTimeOfDay(next);
    updateSaveData({ settings: { ...loadSaveData().settings, timeOfDay: next } });
  };

  const toggleCamera = () => {
    if (!engineRef.current) return;
    const modes: Array<'iso' | 'chase' | 'top'> = ['iso', 'chase', 'top'];
    const next = modes[(modes.indexOf(cameraView) + 1) % modes.length];
    engineRef.current.cameraViewMode = next;
    setCameraView(next);
    updateSaveData({ settings: { ...loadSaveData().settings, cameraView: next } });
  };

  const toggleMute = () => {
    const muted = soundManager.toggleMute();
    setIsMuted(muted);
    updateSaveData({ settings: { ...loadSaveData().settings, isMuted: muted } });
  };

  const toggleMusic = () => {
    const enabled = soundManager.toggleMusic();
    setIsMusicEnabled(enabled);
    updateSaveData({ settings: { ...loadSaveData().settings, musicEnabled: enabled } });
  };

  const handleVirtualMove = (forward: number, steer: number) => {
    if (engineRef.current) {
      engineRef.current.virtualInput.forward = forward;
      engineRef.current.virtualInput.steer = steer;
    }
  };

  const handleVirtualBoost = (boosting: boolean) => {
    if (engineRef.current) {
      engineRef.current.virtualInput.boost = boosting;
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans text-slate-100 select-none">
      {!bootComplete && <GleeLoadingScreen brand={GLEE_BRAND} progress={bootProgress} />}
      <MobileOrientationGate visible={mobile && gameState === 'playing'} />
      {/* 3D Scene Viewport */}
      <GameCanvas
        callbacks={{
          onScoreUpdate,
          onSpeedUpdate,
          onMissionProgress,
          onFloatingText,
          onWeatherUpdate,
          onAdventureDefeat: () => setGameState('defeat'),
        }}
        onEngineReady={handleEngineReady}
      />

      {/* Screen-Space Blowing Snow Particle Effect reacting to plow movement & wind */}
      <ScreenSpaceSnow engineRef={engineRef} enabled={gameState === 'playing' || gameState === 'title'} />

      {/* Title Screen Overlay */}
      {gameState === 'title' && (
        <TitleScreen
          onStartGame={startGame}
          onOpenGarage={openGarage}
          onOpenLeaderboard={openLeaderboard}
          onClaimReward={handleClaimReward}
          coins={coins}
        />
      )}

      {/* In-Game Low-Occlusion HUD */}
      {gameState === 'playing' && (
        <>
          <HUD
            mission={activeMission}
            clearancePct={clearancePct}
            coins={coins}
            combo={combo}
            speedKmH={speedKmH}
            boostPct={boostPct}
            timeOfDay={timeOfDay}
            cameraView={cameraView}
            weather={weatherState}
            currentScore={currentScore}
            isMuted={isMuted}
            isMusicEnabled={isMusicEnabled}
            floatingTexts={floatingTexts}
            onOpenGarage={openGarage}
            onOpenPause={pauseGame}
            onOpenLeaderboard={openLeaderboard}
            onToggleTimeOfDay={toggleTimeOfDay}
            onToggleCamera={toggleCamera}
            onToggleMute={toggleMute}
            onToggleMusic={toggleMusic}
          />
          <VirtualControls
            boostPct={boostPct}
            onMove={handleVirtualMove}
            onBoost={handleVirtualBoost}
            onOpenGarage={openGarage}
            onToggleCamera={toggleCamera}
          />
          <AdventureHUD engineRef={engineRef} visible={gameState === 'playing'} />
          <OfflineIndicator />
        </>
      )}

      {gameState === 'defeat' && (
        <DefeatModal
          missionTitle={engineRef.current?.adventure?.getState().missionTitle || 'Frostpine Village'}
          onRespawn={() => {
            engineRef.current?.respawnAtVillage();
            setGameState('playing');
          }}
          onReturnTitle={returnToTitle}
        />
      )}

      {/* Garage / Workshop Modal */}
      {gameState === 'garage' && (
        <GarageModal
          upgrades={upgrades}
          coins={coins}
          customization={customization}
          onUpgrade={handleUpgrade}
          onUpdateCustomization={handleUpdateCustomization}
          onClose={closeGarage}
        />
      )}

      {/* Pause Menu Modal */}
      {gameState === 'paused' && (
        <PauseModal
          onResume={resumeGame}
          onRestart={restartCurrentMission}
          onReturnTitle={returnToTitle}
          onOpenLeaderboard={openLeaderboard}
          isMuted={isMuted}
          isMusicEnabled={isMusicEnabled}
          onToggleMute={toggleMute}
          onToggleMusic={toggleMusic}
        />
      )}

      {/* Victory Celebration Modal */}
      {gameState === 'victory' && completedMission && (
        <VictoryModal
          mission={completedMission}
          clearancePct={clearancePct}
          rewardCoins={completedMission.rewardCoins}
          currentScore={currentScore}
          maxCombo={combo}
          timeSeconds={engineRef.current ? Math.round(engineRef.current.missionElapsedSeconds) : 60}
          isFinal={completedMission.id === 'm5'}
          onNextMission={handleNextMission}
          onContinuePlowing={handleContinuePlowing}
          onOpenLeaderboard={openLeaderboard}
        />
      )}

      {/* Leaderboard & Snow Hero Rankings Modal */}
      {gameState === 'leaderboard' && (
        <LeaderboardModal
          currentScore={currentScore}
          onClose={closeLeaderboard}
        />
      )}
    </div>
  );
}
