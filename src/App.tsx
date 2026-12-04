import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundManager } from './audio/synthAudio';
import { DefeatModal } from './components/DefeatModal';
import { GameCanvas } from './components/GameCanvas';
import { HowToPlayModal } from './components/HowToPlayModal';
import { GarageModal } from './components/GarageModal';
import { GleeLoadingScreen } from './components/GleeLoadingScreen';
import { HUD } from './components/HUD';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MobileOrientationGate } from './components/MobileOrientationGate';
import { PauseModal } from './components/PauseModal';
import { OfflineIndicator } from './components/PWAControls';
import { ScreenSpaceSnow } from './components/ScreenSpaceSnow';
import { TitleScreen } from './components/TitleScreen';
import { VictoryModal } from './components/VictoryModal';
import { VirtualControls } from './components/VirtualControls';
import { CareerManager } from './game/achievements';
import { AdventureState } from './game/adventureSystem';
import { GLEE_BRAND } from './game/brandConfig';
import { GameEngine } from './game/gameEngine';
import { haptics } from './game/haptics';
import { enterMobileFullscreen, getMobileProfile, releaseScreenWakeLock, requestScreenWakeLock } from './game/mobile';
import { loadSaveData, updateSaveData } from './game/persistence';
import {
  DistrictInfo,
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
  const [showHowToPlay, setShowHowToPlay] = useState(false);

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
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);

  const [district, setDistrict] = useState<DistrictInfo>({
    id: 'village',
    name: 'Frostpine Village',
    subtitle: 'Heart of the Snowbound Town',
    accentColor: '#fbbf24',
  });
  const [adventureState, setAdventureState] = useState<AdventureState | null>(null);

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
  const resumeAfterVisibilityRef = useRef(false);

  // Sync saved audio/haptics preferences on mount
  useEffect(() => {
    soundManager.setMuted(initialSave.settings.isMuted);
    soundManager.setMusicEnabled(initialSave.settings.musicEnabled);
    haptics.setEnabled(initialSave.settings.hapticsEnabled);
  }, []);

  // Glee studio boot progress overlay
  useEffect(() => {
    const started = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = Math.min(1, (performance.now() - started) / 1400);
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

  // First-launch field guide
  useEffect(() => {
    try {
      if (!localStorage.getItem('frostpine_how_to_play_seen_v1')) {
        setShowHowToPlay(true);
      }
    } catch {
      setShowHowToPlay(true);
    }
  }, []);

  // Auto-pause on backgrounding and resume audio/wake lock on return.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        if (gameState === 'playing') {
          resumeAfterVisibilityRef.current = true;
          pauseGame();
        }
        return;
      }

      soundManager.ensureRunning();
      if (resumeAfterVisibilityRef.current && gameState === 'paused') {
        resumeAfterVisibilityRef.current = false;
        resumeGame();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', onVisibility);
      void releaseScreenWakeLock();
    };
  }, [gameState]);

  useEffect(() => {
    if (gameState === 'playing') {
      void requestScreenWakeLock();
    } else {
      void releaseScreenWakeLock();
    }
    return () => {
      if (gameState !== 'playing') void releaseScreenWakeLock();
    };
  }, [gameState]);

  const finishHowToPlay = useCallback(() => {
    try {
      localStorage.setItem('frostpine_how_to_play_seen_v1', '1');
    } catch {
      // Private/offline storage can be unavailable.
    }
    setShowHowToPlay(false);
  }, []);

  // Poll AdventureState cleanly while playing
  useEffect(() => {
    if (gameState !== 'playing') return;
    const sync = () => {
      if (engineRef.current?.adventure) {
        setAdventureState(engineRef.current.adventure.getState());
      }
    };
    sync();
    const id = window.setInterval(sync, 120);
    return () => clearInterval(id);
  }, [gameState]);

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

  const onDistrictChange = useCallback((nextDistrict: DistrictInfo) => {
    setDistrict(nextDistrict);
  }, []);

  const onMissionProgress = useCallback((_mission: Mission, _completed: boolean) => {
    // Campaign chapter progression is driven by AdventureSystem & boss encounter
  }, []);

  const onAdventureVictory = useCallback(() => {
    if (engineRef.current?.adventure) {
      setAdventureState(engineRef.current.adventure.getState());
    }
    setGameState('victory');
  }, []);

  const onAdventureDefeat = useCallback(() => {
    if (engineRef.current?.adventure) {
      setAdventureState(engineRef.current.adventure.getState());
    }
    setGameState('defeat');
  }, []);

  const onFloatingText = useCallback((item: FloatingText) => {
    setFloatingTexts((prev) => [...prev.slice(-6), item]);
  }, []);

  useEffect(() => {
    if (floatingTexts.length === 0) return;
    const timer = setTimeout(() => {
      setFloatingTexts((prev) => prev.filter((t) => Date.now() - t.createdAt < 1400));
    }, 500);
    return () => clearTimeout(timer);
  }, [floatingTexts]);

  const handleEngineReady = (engine: GameEngine) => {
    engineRef.current = engine;
    setDistrict(engine.currentDistrict);
    setEngineReady(true);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState === 'title') {
        if (e.key === 'Enter') {
          startGame('campaign', false);
        } else if (e.key === 'l' || e.key === 'L') {
          openLeaderboard();
        }
        return;
      }

      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (gameState === 'playing') pauseGame();
        else if (gameState === 'paused') resumeGame();
        else if (gameState === 'leaderboard') closeLeaderboard();
        else if (gameState === 'garage') closeGarage();
      }

      if (e.key === 'e' || e.key === 'E') {
        if (gameState === 'playing') openGarage();
        else if (gameState === 'garage') closeGarage();
      }

      if (e.key === 'l' || e.key === 'L') {
        if (gameState === 'playing' || gameState === 'paused') openLeaderboard();
        else if (gameState === 'leaderboard') closeLeaderboard();
      }

      if (gameState === 'playing') {
        if (e.key === 'f' || e.key === 'F') soundManager.playHorn();
        if (e.key === 'm' || e.key === 'M') toggleMute();
        if (e.key === 'c' || e.key === 'C') toggleCamera();
        if (e.key === 'z' || e.key === 'Z' || e.key === 'j' || e.key === 'J') handleAttack();
        if (e.key === 'x' || e.key === 'X' || e.key === 'k' || e.key === 'K') handleSnowball();
        if (e.key === 'b' || e.key === 'B') handleSpecial();
        if (e.key === 'q' || e.key === 'Q' || e.key === 'Shift') handleDodge();
        if (e.key === 'v' || e.key === 'V') handleContextInteract();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, previousState, cameraView, isMuted]);

  const startGame = (mode: GameMode, resetCampaign: boolean = false) => {
    if (mobile) void enterMobileFullscreen();
    if (engineRef.current) {
      engineRef.current.startGame(mode, resetCampaign);
      setDistrict(engineRef.current.currentDistrict);
      if (engineRef.current.adventure) {
        setAdventureState(engineRef.current.adventure.getState());
      }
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

  const restartCurrentExpedition = () => {
    if (engineRef.current) {
      engineRef.current.resetLevel();
      engineRef.current.isPaused = false;
      if (engineRef.current.adventure) {
        setAdventureState(engineRef.current.adventure.getState());
      }
    }
    setGameState('playing');
  };

  const handleRespawn = () => {
    if (engineRef.current) {
      engineRef.current.respawnAtVillage();
      if (engineRef.current.adventure) {
        setAdventureState(engineRef.current.adventure.getState());
      }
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
    setAdventureState(null);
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
    engineRef.current.adventure?.syncMaxHealth();

    const updatedUpgrades = { ...engineRef.current.upgrades };
    updateSaveData({
      coins: engineRef.current.coins,
      upgrades: updatedUpgrades,
    });

    CareerManager.addStat('upgradesPurchased', 1);
    setCoins(engineRef.current.coins);
    setUpgrades(updatedUpgrades);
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

  const handleNewExpeditionFromVictory = () => {
    if (engineRef.current) {
      engineRef.current.startGame('campaign', true);
      setDistrict(engineRef.current.currentDistrict);
      if (engineRef.current.adventure) {
        setAdventureState(engineRef.current.adventure.getState());
      }
    }
    setGameState('playing');
  };

  const handleContinueSpringDawn = () => {
    if (engineRef.current) {
      engineRef.current.isPaused = false;
    }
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
    const order: TimeOfDay[] = ['morning', 'sunset', 'night', 'dawn'];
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

  const handleAttack = () => engineRef.current?.adventure?.attack();
  const handleSnowball = () => engineRef.current?.adventure?.throwSnowball();
  const handleSpecial = () => engineRef.current?.adventure?.special();
  const handleDodge = () => engineRef.current?.adventure?.dodge();
  const handleContextInteract = () => engineRef.current?.adventure?.contextInteract();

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
          onDistrictChange,
          onAdventureVictory,
          onAdventureDefeat,
        }}
        onEngineReady={handleEngineReady}
      />

      {/* Screen-Space Blowing Snow */}
      <ScreenSpaceSnow engineRef={engineRef} enabled={gameState === 'playing' || gameState === 'title'} />

      {/* Title Screen */}
      {gameState === 'title' && (
        <TitleScreen
          onStartGame={startGame}
          onOpenGarage={openGarage}
          onOpenLeaderboard={openLeaderboard}
          onClaimReward={handleClaimReward}
          coins={coins}
        />
      )}

      {/* Unified Mobile HUD + Ergonomic Touch Controls */}
      {gameState === 'playing' && (
        <>
          <HUD
            district={district}
            adventure={adventureState}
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
            adventure={adventureState}
            onMove={handleVirtualMove}
            onBoost={handleVirtualBoost}
            onAttack={handleAttack}
            onSnowball={handleSnowball}
            onSpecial={handleSpecial}
            onDodge={handleDodge}
            onContextInteract={handleContextInteract}
          />
          <OfflineIndicator />
        </>
      )}

      {/* Workshop / Upgrades Modal */}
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

      {/* Pause Modal */}
      {gameState === 'paused' && (
        <PauseModal
          onResume={resumeGame}
          onRestart={restartCurrentExpedition}
          onReturnTitle={returnToTitle}
          onOpenLeaderboard={openLeaderboard}
          isMuted={isMuted}
          isMusicEnabled={isMusicEnabled}
          onOpenHowToPlay={() => setShowHowToPlay(true)}
          onToggleMute={toggleMute}
          onToggleMusic={toggleMusic}
        />
      )}

      {/* Victory Celebration Modal (Boss Defeated) */}
      {gameState === 'victory' && (
        <VictoryModal
          missionTitle={adventureState?.missionTitle || 'Krampus: Stealer of Winter Fun'}
          district={district.name}
          clearancePct={clearancePct}
          rewardCoins={3000}
          currentScore={currentScore}
          maxCombo={combo}
          timeSeconds={engineRef.current ? Math.round(engineRef.current.missionElapsedSeconds) : 120}
          rescuedNeighbors={adventureState?.rescuedNeighbors ?? 0}
          totalNeighbors={adventureState?.totalNeighbors ?? 6}
          defeatedEnemies={(adventureState?.defeatedSnowmen ?? 0) + (adventureState?.defeatedBigfoots ?? 0)}
          onNewExpedition={handleNewExpeditionFromVictory}
          onContinueExploring={handleContinueSpringDawn}
          onOpenLeaderboard={openLeaderboard}
        />
      )}

      {/* Defeat / Respawn Modal */}
      {gameState === 'defeat' && (
        <DefeatModal
          missionTitle={adventureState?.missionTitle || 'Frostpine Village'}
          onRespawn={handleRespawn}
          onReturnTitle={returnToTitle}
        />
      )}

      {showHowToPlay && bootComplete && (
        <HowToPlayModal
          firstLaunch
          onClose={finishHowToPlay}
        />
      )}

      {/* Hall of Heroes Leaderboard Modal */}
      {gameState === 'leaderboard' && (
        <LeaderboardModal currentScore={currentScore} onClose={closeLeaderboard} />
      )}
    </div>
  );
}
