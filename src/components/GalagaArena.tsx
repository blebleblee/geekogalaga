import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Gamepad2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { arcadeAudio } from '../game/audio';
import { ENEMY_CATALOG, ENEMY_ORDER, GAME_HEIGHT, GAME_WIDTH } from '../game/catalog';
import {
  consumePendingAudio,
  createInitialState,
  startNewGame,
  stepGame,
} from '../game/engine';
import { renderGameCanvas } from '../game/renderer';
import { computeAccuracy, sanitizeCallsign } from '../game/scoring';
import type {
  EnemyType,
  GameInput,
  GameState,
  GameStatus,
  KillsByType,
  ResolvedBugNotice,
} from '../game/types';
import { GameLogo } from './GameLogo';
import { ProductLogoSvg } from './ProductLogoSvg';

interface HudSnapshot {
  status: GameStatus;
  score: number;
  highScore: number;
  wave: number;
  isBossWave: boolean;
  lives: number;
  dualFighter: boolean;
  rapidFireTimer: number;
  shieldHits: number;
  accuracy: number;
  currentCombo: number;
  maxCombo: number;
  killsByType: KillsByType;
  remainingByType: Record<EnemyType, number>;
  elapsedSeconds: number;
  rescues: number;
  resolvedBugs: ResolvedBugNotice[];
  freezeTimer: number;
  gameOverQuip: string;
}

interface GalagaArenaProps {
  isActive: boolean;
  topHighScore: number;
  onSaveScore: (payload: {
    callsign: string;
    score: number;
    wave: number;
    accuracy: number;
    maxCombo: number;
    longhornsDefeated: number;
    killsByType: KillsByType;
    durationSeconds: number;
  }) => { rank: number | null; id: string } | null;
  onOpenScores: (highlightId?: string) => void;
}

function buildSnapshot(state: GameState): HudSnapshot {
  const remainingByType: Record<EnemyType, number> = {
    k3s: 0,
    rke2: 0,
    rancher: 0,
    harvester: 0,
    observability: 0,
    neuvector: 0,
    longhorn: 0,
  };
  for (const enemy of state.enemies) {
    remainingByType[enemy.type] += 1;
  }

  return {
    status: state.status,
    score: state.score,
    highScore: state.highScore,
    wave: state.wave,
    isBossWave: state.isBossWave,
    lives: state.player.lives,
    dualFighter: state.player.dualFighter,
    rapidFireTimer: state.player.rapidFireTimer,
    shieldHits: state.player.shieldHits,
    accuracy: computeAccuracy(state.shotsFired, state.shotsHit),
    currentCombo: state.currentCombo,
    maxCombo: state.maxCombo,
    killsByType: { ...state.killsByType },
    remainingByType,
    elapsedSeconds: state.elapsedSeconds,
    rescues: state.rescues,
    resolvedBugs: state.resolvedBugs.slice(0, 4),
    freezeTimer: state.freezeTimer,
    gameOverQuip: state.gameOverQuip,
  };
}

export const GalagaArena: React.FC<GalagaArenaProps> = ({
  isActive,
  topHighScore,
  onSaveScore,
  onOpenScores,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>(createInitialState(topHighScore));
  const inputRef = useRef<GameInput>({
    left: false,
    right: false,
    fire: false,
    pointerX: null,
  });
  const isActiveRef = useRef<boolean>(isActive);
  const pausedPhaseRef = useRef<'PLAYING' | 'WAVE_CLEAR'>('PLAYING');
  const autoFireRef = useRef<boolean>(false);
  const touchDraggingRef = useRef<boolean>(false);
  const activeTouchIdRef = useRef<number | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() => buildSnapshot(stateRef.current));
  const [muted, setMuted] = useState(false);
  const [autoFire, setAutoFire] = useState(false);
  const [crtEnabled, setCrtEnabled] = useState(true);
  const [showTouchPad, setShowTouchPad] = useState(false);
  const [callsign, setCallsign] = useState('GEEKO');
  const [savedRun, setSavedRun] = useState<{ rank: number | null; id: string } | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  const pauseGame = useCallback(() => {
    inputRef.current = { left: false, right: false, fire: false, pointerX: null };
    touchDraggingRef.current = false;
    activeTouchIdRef.current = null;

    const state = stateRef.current;
    if (state.status === 'PLAYING' || state.status === 'WAVE_CLEAR') {
      pausedPhaseRef.current = state.status;
      state.status = 'PAUSED';
      setHud(buildSnapshot(state));
    }
  }, []);

  useLayoutEffect(() => {
    isActiveRef.current = isActive;
    if (!isActive) pauseGame();
  }, [isActive, pauseGame]);

  // Keep high score synced when leaderboard updates
  useEffect(() => {
    if (topHighScore > stateRef.current.highScore) {
      stateRef.current.highScore = topHighScore;
    }
  }, [topHighScore]);

  useEffect(() => {
    autoFireRef.current = autoFire;
  }, [autoFire]);

  const handleStartGame = useCallback(() => {
    arcadeAudio.unlock();
    const next = startNewGame(Math.max(topHighScore, stateRef.current.highScore));
    stateRef.current = next;
    inputRef.current = { left: false, right: false, fire: false, pointerX: null };
    setSavedRun(null);
    setSaveFailed(false);
    canvasRef.current?.focus();
    setHud(buildSnapshot(next));
  }, [topHighScore]);

  const handleTogglePause = useCallback(() => {
    const s = stateRef.current;
    if (s.status === 'PAUSED') {
      arcadeAudio.unlock();
      s.status = pausedPhaseRef.current;
      canvasRef.current?.focus();
      setHud(buildSnapshot(s));
    } else {
      pauseGame();
    }
  }, [pauseGame]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      arcadeAudio.setMuted(next);
      if (!next) arcadeAudio.unlock();
      return next;
    });
  }, []);

  // Keyboard controls
  useEffect(() => {
    const isTypingInInput = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!isActiveRef.current || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || isTypingInInput(e.target)) return;
      if (e.code === 'Space' && e.target instanceof Element &&
          e.target.closest('button, a[href], select, summary, [role="button"]')) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        inputRef.current.left = true;
        inputRef.current.pointerX = null;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        inputRef.current.right = true;
        inputRef.current.pointerX = null;
      } else if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'ArrowUp') {
        e.preventDefault();
        arcadeAudio.unlock();
        if (stateRef.current.status === 'TITLE_MENU') {
          handleStartGame();
        } else {
          inputRef.current.fire = true;
        }
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        e.preventDefault();
        if (!e.repeat) handleTogglePause();
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        if (!e.repeat) handleToggleMute();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = false;
      } else if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'ArrowUp') {
        inputRef.current.fire = false;
      }
    };

    const onVisibility = () => {
      if (document.hidden) pauseGame();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', pauseGame);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', pauseGame);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [handleStartGame, handleToggleMute, handleTogglePause, pauseGame]);

  // Main 60 FPS Canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = GAME_WIDTH * dpr;
    canvas.height = GAME_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let prevStatus = stateRef.current.status;
    let prevScore = stateRef.current.score;
    let prevLives = stateRef.current.player.lives;
    let prevWave = stateRef.current.wave;

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      rafId = window.requestAnimationFrame(tick);
      if (!isActiveRef.current || document.hidden) return;

      const s = stateRef.current;
      const effectiveInput: GameInput = {
        left: inputRef.current.left,
        right: inputRef.current.right,
        fire: inputRef.current.fire || autoFireRef.current || touchDraggingRef.current,
        pointerX: inputRef.current.pointerX,
      };

      stepGame(s, effectiveInput, dt);

      const audioEvents = consumePendingAudio(s);
      for (const evt of audioEvents) {
        arcadeAudio.play(evt);
      }

      renderGameCanvas(ctx, s);

      hudSyncAccum += dt;
      const urgentChange =
        s.status !== prevStatus ||
        s.score !== prevScore ||
        s.player.lives !== prevLives ||
        s.wave !== prevWave;

      if (urgentChange || hudSyncAccum >= 0.1) {
        hudSyncAccum = 0;
        prevStatus = s.status;
        prevScore = s.score;
        prevLives = s.player.lives;
        prevWave = s.wave;
        setHud(buildSnapshot(s));
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Direct canvas pointer/touch drag steering
  const mapClientXToGame = (clientX: number): number | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return null;
    const norm = (clientX - rect.left) / rect.width;
    return norm * GAME_WIDTH;
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stateRef.current.status !== 'PLAYING') return;
    arcadeAudio.unlock();
    activeTouchIdRef.current = e.pointerId;
    touchDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    inputRef.current.pointerX = mapClientXToGame(e.clientX);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!touchDraggingRef.current || activeTouchIdRef.current !== e.pointerId) return;
    inputRef.current.pointerX = mapClientXToGame(e.clientX);
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeTouchIdRef.current !== e.pointerId) return;
    touchDraggingRef.current = false;
    activeTouchIdRef.current = null;
    inputRef.current.pointerX = null;
  };

  const handleSubmitScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (savedRun) return;
    const result = onSaveScore({
      callsign: sanitizeCallsign(callsign),
      score: hud.score,
      wave: hud.wave,
      accuracy: hud.accuracy,
      maxCombo: hud.maxCombo,
      longhornsDefeated: hud.killsByType.longhorn,
      killsByType: hud.killsByType,
      durationSeconds: Math.round(hud.elapsedSeconds),
    });
    setSaveFailed(result === null);
    if (result) setSavedRun(result);
  };

  const totalRemaining = ENEMY_ORDER.reduce((sum, t) => sum + hud.remainingByType[t], 0);

  return (
    <div className="mx-auto flex h-full w-full max-w-5xl flex-1 flex-col overflow-hidden px-2 py-2 sm:px-6 sm:py-3">
      <div className="flex flex-1 min-h-0 flex-col lg:grid lg:h-full lg:items-stretch lg:gap-5 lg:grid-cols-[minmax(0,556px)_1fr]">
        {/* Primary 1980s Coin-Op CRT Arcade Cabinet Frame */}
        <div className="mx-auto flex flex-1 min-h-0 w-full max-w-[556px] flex-col">
          <div className="retro-cabinet-bezel flex flex-1 min-h-0 flex-col p-1.5 sm:p-2">
            {/* Classic Galaga Top Marquee Score Strip (1UP · HIGH SCORE · STAGE) */}
            <div className="flex shrink-0 items-center justify-between gap-1.5 border-2 border-[#23473D] bg-[#060911] px-2.5 py-2 sm:px-3 sm:py-2.5">
              <div className="flex items-center gap-2.5 sm:gap-5">
                <GameLogo variant="compact" className="hidden sm:flex" />
                <div>
                  <div className="font-arcade text-[8px] sm:text-[9px] text-[#FF5555]">1UP</div>
                  <div className="mt-1 font-arcade text-[11px] sm:text-sm tabular-nums text-[#4ADE80] leading-none">
                    {hud.score.toLocaleString()}
                  </div>
                </div>
                <div className="h-6 sm:h-7 w-0.5 bg-[#1B352D]" aria-hidden="true" />
                <div>
                  <div className="font-arcade text-[8px] sm:text-[9px] text-[#FFD700]">HIGH</div>
                  <div className="mt-1 font-arcade text-[11px] sm:text-sm tabular-nums text-[#FFFFFF] leading-none">
                    {hud.highScore.toLocaleString()}
                  </div>
                </div>
                <div className="h-6 sm:h-7 w-0.5 bg-[#1B352D]" aria-hidden="true" />
                <div>
                  <div className="font-arcade text-[8px] sm:text-[9px] text-[#38BDF8]">STAGE</div>
                  <div
                    className={`mt-1 font-arcade text-[11px] sm:text-sm tabular-nums leading-none ${
                      hud.isBossWave ? 'text-[#FF4D4D]' : 'text-[#FFFFFF]'
                    }`}
                  >
                    {hud.wave}
                    {hud.isBossWave ? '!' : ''}
                  </div>
                </div>
              </div>

              {/* Lives + Quick Pad Toggle (Mobile) + Sound/Pause */}
              <div className="flex items-center gap-1 sm:gap-1.5">
                <div
                  className="flex items-center gap-0.5 sm:gap-1 pr-1"
                  aria-label={`${hud.lives} Geeko lives remaining`}
                >
                  <span className="hidden sm:inline-flex items-center gap-1">
                    {Array.from({ length: Math.max(0, Math.min(5, hud.lives)) }).map((_, i) => (
                      <ProductLogoSvg key={i} kind="geeko" size={18} />
                    ))}
                  </span>
                  <span className="inline-flex sm:hidden">
                    <ProductLogoSvg kind="geeko" size={16} />
                  </span>
                  <span className="ml-0.5 font-mono text-[11px] sm:text-xs font-bold tabular-nums text-[#FFD700]">
                    x{hud.lives}
                  </span>
                </div>

                {/* Mobile Touch Pad Toggle so players can maximize screen with drag OR show physical buttons */}
                <button
                  type="button"
                  onClick={() => setShowTouchPad((v) => !v)}
                  aria-pressed={showTouchPad}
                  aria-label={showTouchPad ? 'Hide on-screen buttons' : 'Show on-screen buttons'}
                  title={showTouchPad ? 'Hide on-screen buttons (drag to play)' : 'Show on-screen arcade buttons'}
                  className={`lg:hidden border-2 p-1.5 transition-colors cursor-pointer ${
                    showTouchPad
                      ? 'border-[#FFD700] bg-[#1F1806] text-[#FFD700]'
                      : 'border-[#274B41] bg-[#0B121E] text-[#C6DCD3] hover:border-[#30BA78]'
                  }`}
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                  className="border-2 border-[#274B41] bg-[#0B121E] p-1.5 text-[#C6DCD3] transition-colors hover:border-[#30BA78] hover:text-[#FFFFFF] cursor-pointer"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                </button>

                {(hud.status === 'PLAYING' || hud.status === 'WAVE_CLEAR' || hud.status === 'PAUSED') && (
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    aria-label={hud.status === 'PAUSED' ? 'Resume game' : 'Pause game'}
                    className="border-2 border-[#274B41] bg-[#0B121E] p-1.5 text-[#C6DCD3] transition-colors hover:border-[#30BA78] hover:text-[#FFFFFF] cursor-pointer"
                  >
                    {hud.status === 'PAUSED' ? (
                      <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#4ADE80]" />
                    ) : (
                      <Pause className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Crisp Retro Sub-HUD Telemetry Bar */}
            <div className="mt-1 flex shrink-0 items-center justify-between border-x-2 border-t-2 border-[#1B342D] bg-[#070C14] px-2.5 py-1 sm:px-3 sm:py-1.5 font-mono text-[10px] sm:text-[11px] text-[#8FAEA1]">
              <div className="flex items-center gap-1.5 sm:gap-2 truncate">
                <span>
                  <strong className={hud.dualFighter ? 'text-[#4ADE80]' : 'text-[#F1F8F4]'}>
                    {hud.dualFighter ? 'Dual Geeko' : 'Geeko'}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Shield <strong className="text-sky-300">{hud.shieldHits}</strong>
                </span>
                {hud.rapidFireTimer > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-[#FFD700]">
                      Rapid {hud.rapidFireTimer.toFixed(1)}s
                    </span>
                  </>
                )}
                {hud.freezeTimer > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-sky-300">
                      Freeze {hud.freezeTimer.toFixed(1)}s
                    </span>
                  </>
                )}
              </div>
              <div className="tabular-nums shrink-0 text-[#B8D0C6]">
                x{Math.max(1, hud.currentCombo)} · {hud.accuracy}%
              </div>
            </div>

            {/* CRT Arcade Monitor Viewport (auto-fits exact 540:760 ratio inside viewport on both desktop & mobile with zero scroll!) */}
            <div className="relative flex flex-1 min-h-0 w-full items-center justify-center overflow-hidden border-2 border-[#2A5448] bg-[#020308] [container-type:size]">
              <div className="relative w-[min(100cqw,calc(100cqh*540/760))] h-[min(100cqh,calc(100cqw*760/540))]">
                <canvas
                  ref={canvasRef}
                  tabIndex={0}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                  className="touch-game-zone block h-full w-full"
                  aria-label="Geeko Galaga game arena"
                />

                {/* Toggleable Authentic CRT Scanline & Vignette Glass */}
                {crtEnabled && (
                  <div
                    aria-hidden="true"
                    className="crt-scanlines pointer-events-none absolute inset-0 z-10"
                  />
                )}

              {/* CLASSIC 1981 ATTRACT-MODE TITLE OVERLAY */}
              {hud.status === 'TITLE_MENU' && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#04060D]/88 px-6 py-7 text-center">
                  <GameLogo variant="hero" />

                  <h1 className="mt-6 font-arcade text-2xl sm:text-[26px] leading-snug tracking-tight text-balance drop-shadow-[3px_3px_0_#020306]">
                    <span className="text-[#4ADE80]">GEEKO</span>{' '}
                    <span className="text-[#FFD700]">GALAGA</span>
                  </h1>

                  <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#C2D6CD]">
                    Defend the cluster in your SUSE-inspired Geeko starfighter. Blast K3s and RKE2 scouts, clear heavy platform bugs, and squash Longhorn raid bosses.
                  </p>

                  {/* Retro Arcade Point Value Chart */}
                  <div className="mt-5 grid w-full max-w-sm grid-cols-3 gap-2 border-y-2 border-[#24473E] bg-[#070B14]/90 py-3.5 text-center">
                    <div className="flex flex-col items-center">
                      <div className="flex items-center gap-1">
                        <ProductLogoSvg kind="k3s" size={24} />
                        <ProductLogoSvg kind="rke2" size={24} />
                      </div>
                      <span className="mt-2 font-arcade text-[9px] text-[#38BDF8]">SCOUTS</span>
                      <span className="mt-1 font-mono text-[11px] text-[#9BB5AA]">100–150 pts</span>
                    </div>
                    <div className="flex flex-col items-center border-x-2 border-[#1B342D] px-1">
                      <div className="flex items-center gap-1">
                        <ProductLogoSvg kind="rancher" size={22} />
                        <ProductLogoSvg kind="neuvector" size={22} />
                      </div>
                      <span className="mt-2 font-arcade text-[9px] text-[#4ADE80]">HEAVIES</span>
                      <span className="mt-1 font-mono text-[11px] text-[#9BB5AA]">250–500 pts</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <ProductLogoSvg kind="longhorn" size={26} />
                      <span className="mt-2 font-arcade text-[9px] text-[#FF5555]">LONGHORN</span>
                      <span className="mt-1 font-mono text-[11px] text-[#FFD700]">1000+ BOSS</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleStartGame}
                    className="retro-btn-primary mt-6 inline-flex min-h-[48px] items-center gap-2.5 px-7 py-3 font-arcade text-xs tracking-wide focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD700] cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    Start Game
                  </button>

                  <p className="animate-arcade-blink mt-4 font-arcade text-[9px] text-[#FFD700]">
                    PRESS SPACE OR START · DRAG ON MOBILE
                  </p>
                </div>
              )}

              {/* PAUSE OVERLAY */}
              {hud.status === 'PAUSED' && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#04060D]/88 px-6 text-center">
                  <GameLogo variant="compact" className="mb-4 h-11 w-11" />
                  <h2 className="font-arcade text-xl text-[#FFD700] drop-shadow-[3px_3px_0_#020306]">
                    PAUSED
                  </h2>
                  <p className="mt-2.5 font-mono text-xs text-[#9BB5AA]">
                    Stage {hud.wave} · Score {hud.score.toLocaleString()}
                  </p>
                  <div className="mt-6 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleTogglePause}
                      className="retro-btn-primary inline-flex min-h-[44px] items-center gap-2 px-5 py-2.5 font-mono text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      Resume
                    </button>
                    <button
                      type="button"
                      onClick={handleStartGame}
                      className="retro-btn-secondary inline-flex min-h-[44px] items-center gap-2 px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Restart
                    </button>
                  </div>
                </div>
              )}

              {/* GAME OVER OVERLAY */}
              {hud.status === 'GAME_OVER' && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center overflow-y-auto bg-[#04060D]/94 px-5 py-6 text-center">
                  <div className="font-mono text-xs font-bold tracking-wider text-[#FF5555]">
                    Cluster Overrun
                  </div>
                  <h2 className="mt-2 font-arcade text-xl sm:text-2xl text-[#FF4D4D] drop-shadow-[3px_3px_0_#020306]">
                    GAME OVER
                  </h2>
                  <p className="mt-2 max-w-xs font-mono text-xs font-semibold text-[#FFD700]">
                    {hud.gameOverQuip}
                  </p>

                  <div className="retro-panel mt-5 grid w-full max-w-xs grid-cols-2 gap-3 p-4 text-left">
                    <div>
                      <div className="font-mono text-[11px] text-[#7D9B8E]">Final Score</div>
                      <div className="font-mono text-lg font-bold tabular-nums text-[#4ADE80]">
                        {hud.score.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[11px] text-[#7D9B8E]">Stage Reached</div>
                      <div className="font-mono text-lg font-bold tabular-nums text-[#FFD700]">
                        Stage {hud.wave}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[11px] text-[#7D9B8E]">Accuracy</div>
                      <div className="font-mono text-sm font-semibold tabular-nums text-[#C9DDD4]">
                        {hud.accuracy}% · x{hud.maxCombo}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[11px] text-[#7D9B8E]">Longhorns Slain</div>
                      <div className="font-mono text-sm font-semibold tabular-nums text-[#FF6B6B]">
                        {hud.killsByType.longhorn}
                      </div>
                    </div>
                  </div>

                  {!savedRun ? (
                    <form
                      onSubmit={handleSubmitScore}
                      className="mt-4 flex w-full max-w-xs flex-col gap-2"
                    >
                      <label
                        htmlFor="pilot-callsign"
                        className="text-left font-mono text-xs font-semibold text-[#9BB5AA]"
                      >
                        Enter Initials for High Score Table
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="pilot-callsign"
                          type="text"
                          maxLength={10}
                          value={callsign}
                          onChange={(e) => setCallsign(e.target.value.toUpperCase())}
                          placeholder="GEEKO"
                          className="w-full border-2 border-[#2A5448] bg-[#070B13] px-3 py-2 font-mono text-sm font-bold uppercase text-[#FFD700] focus:border-[#FFD700] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="retro-btn-primary px-4 py-2 font-mono text-xs font-extrabold uppercase whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                      {saveFailed && <p role="alert" className="text-xs text-red-300">Could not save your score. Try again.</p>}
                    </form>
                  ) : (
                    <div className="mt-4 w-full max-w-xs border-2 border-[#30BA78] bg-[#0A1F17] px-4 py-2.5 font-mono text-xs text-[#90EBCD]">
                      {savedRun.rank !== null ? (
                        <>
                          Score saved! Ranked <strong className="text-[#FFD700]">#{savedRun.rank}</strong> on the cabinet.
                        </>
                      ) : (
                        <>Run saved to your lifetime stats. Keep pushing for the Top 15.</>
                      )}
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleStartGame}
                      className="retro-btn-primary inline-flex min-h-[44px] items-center gap-2 px-5 py-2.5 font-mono text-xs font-extrabold uppercase tracking-wider whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Play Again
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenScores(savedRun?.id)}
                      className="retro-btn-secondary inline-flex min-h-[44px] items-center gap-2 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap cursor-pointer"
                    >
                      High Scores
                    </button>
                  </div>
                </div>
              )}
              </div>
            </div>
          </div>

          {/* Optional Mobile Retro Arcade Pushbutton Deck (toggled via Gamepad button; drag-to-play works natively full-screen!) */}
          {showTouchPad && (
            <div
              onContextMenu={(e) => e.preventDefault()}
              className="touch-game-zone mt-2 grid shrink-0 grid-cols-4 gap-2 lg:hidden"
            >
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  arcadeAudio.unlock();
                  inputRef.current.pointerX = null;
                  inputRef.current.left = true;
                }}
                onPointerUp={() => {
                  inputRef.current.left = false;
                }}
                onPointerLeave={() => {
                  inputRef.current.left = false;
                }}
                onPointerCancel={() => {
                  inputRef.current.left = false;
                }}
                aria-label="Move left"
                className="retro-btn-secondary flex min-h-[44px] items-center justify-center select-none touch-none"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  arcadeAudio.unlock();
                  inputRef.current.pointerX = null;
                  inputRef.current.right = true;
                }}
                onPointerUp={() => {
                  inputRef.current.right = false;
                }}
                onPointerLeave={() => {
                  inputRef.current.right = false;
                }}
                onPointerCancel={() => {
                  inputRef.current.right = false;
                }}
                aria-label="Move right"
                className="retro-btn-secondary flex min-h-[44px] items-center justify-center select-none touch-none"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onClick={() => setAutoFire((v) => !v)}
                aria-pressed={autoFire}
                className={`flex min-h-[44px] items-center justify-center font-mono text-[11px] font-extrabold uppercase select-none touch-none ${
                  autoFire
                    ? 'border-2 border-[#FFD700] border-b-4 border-b-[#926B00] bg-[#241B05] text-[#FFD700]'
                    : 'retro-btn-secondary text-[#9BB5AA]'
                }`}
              >
                {autoFire ? 'Auto On' : 'Auto Off'}
              </button>

              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  arcadeAudio.unlock();
                  if (stateRef.current.status === 'TITLE_MENU') {
                    handleStartGame();
                  } else {
                    inputRef.current.fire = true;
                  }
                }}
                onPointerUp={() => {
                  inputRef.current.fire = false;
                }}
                onPointerLeave={() => {
                  inputRef.current.fire = false;
                }}
                onPointerCancel={() => {
                  inputRef.current.fire = false;
                }}
                aria-label="Fire plasma"
                className="retro-btn-primary flex min-h-[44px] items-center justify-center gap-1 font-mono text-[11px] font-extrabold uppercase select-none touch-none"
              >
                <Crosshair className="h-4 w-4" aria-hidden="true" />
                Fire
              </button>
            </div>
          )}
        </div>

        {/* Desktop Retro CRT Tactical Side Panels (compact & scrolls internally only on very short screens) */}
        <aside className="hidden lg:flex lg:min-h-0 lg:flex-col lg:gap-3 lg:overflow-y-auto lg:pr-0.5">
          <div className="retro-panel p-3.5">
            <div className="flex items-baseline justify-between gap-2 border-b-2 border-[#1B342D] pb-2">
              <h2 className="font-arcade text-[10px] text-[#FFD700]">
                STAGE {hud.wave} RADAR
              </h2>
              <span className="font-mono text-[11px] tabular-nums text-[#8FAEA1]">
                {totalRemaining} active
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2">
              {ENEMY_ORDER.map((type) => {
                const def = ENEMY_CATALOG[type];
                const rem = hud.remainingByType[type];
                const killed = hud.killsByType[type];
                return (
                  <div
                    key={type}
                    className={`flex items-center justify-between gap-1.5 border border-[#162C25] bg-[#060A12] px-2 py-1.5 text-[11px] ${
                      type === 'longhorn' ? 'col-span-2' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ProductLogoSvg kind={type} size={22} />
                      <div className="min-w-0">
                        <div className="font-mono font-bold text-[#EEF6F2] truncate leading-tight">
                          {def.shortLabel}
                        </div>
                        <div className="font-mono text-[10px] text-[#7D9B8E] leading-tight">
                          {def.formationPoints}p
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums leading-tight shrink-0">
                      <div
                        className={
                          rem > 0
                            ? type === 'longhorn'
                              ? 'font-bold text-[#FF5555]'
                              : 'font-bold text-[#FFFFFF]'
                            : 'text-[#4A655C]'
                        }
                      >
                        {rem} left
                      </div>
                      <div className="text-[10px] text-[#759387]">{killed} slain</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="retro-panel p-3.5">
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#1B342D] pb-2">
              <h2 className="font-arcade text-[10px] text-[#4ADE80]">
                CONTROLS & BOOSTERS
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCrtEnabled((v) => !v)}
                  aria-pressed={crtEnabled}
                  className={`border-2 px-2 py-0.5 font-mono text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    crtEnabled
                      ? 'border-[#FFD700] bg-[#1F1806] text-[#FFD700]'
                      : 'border-[#25443C] bg-[#0B121D] text-[#8FAEA1] hover:border-[#30BA78]'
                  }`}
                >
                  CRT: {crtEnabled ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => setAutoFire((v) => !v)}
                  aria-pressed={autoFire}
                  className={`border-2 px-2 py-0.5 font-mono text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    autoFire
                      ? 'border-[#30BA78] bg-[#0E2B1E] text-[#4ADE80]'
                      : 'border-[#25443C] bg-[#0B121D] text-[#8FAEA1] hover:border-[#30BA78]'
                  }`}
                >
                  Auto: {autoFire ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-mono text-[11px] text-[#90AEA2]">
              <span>
                <strong className="text-[#EEF6F2]">←/→</strong> Move
              </span>
              <span>
                <strong className="text-[#EEF6F2]">Space</strong> Fire
              </span>
              <span>
                <strong className="text-[#EEF6F2]">P/M</strong> Pause/Mute
              </span>
            </div>

            {/* Compact 2-Column Parachute Booster Legend */}
            <div className="mt-2.5 border-t border-[#172C26] pt-2.5">
              <div className="flex items-center justify-between font-mono text-[10px] mb-2">
                <span className="font-bold text-[#4ADE80]">Parachutes = CATCH</span>
                <span className="font-bold text-[#FF6B6B]">Red Darts = DODGE</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <div className="flex items-center gap-1.5 border border-[#162C25] bg-[#060A12] px-1.5 py-1">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center border border-white bg-[#EAB308] text-[10px] font-black text-[#1C1400]">
                    ★
                  </span>
                  <div className="min-w-0 leading-tight">
                    <div className="font-mono font-bold text-[#FFD700] truncate">VIP 24/7</div>
                    <div className="font-mono text-[9.5px] text-[#90AEA2] truncate">Wipes ALL</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 border border-[#162C25] bg-[#060A12] px-1.5 py-1">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center border border-[#86EFAC] bg-[#16A34A] text-[10px] font-black text-white">
                    +
                  </span>
                  <div className="min-w-0 leading-tight">
                    <div className="font-mono font-bold text-[#4ADE80] truncate">SUSE SUP</div>
                    <div className="font-mono text-[9.5px] text-[#90AEA2] truncate">Wipes swarm</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 border border-[#162C25] bg-[#060A12] px-1.5 py-1">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center border border-[#BAE6FD] bg-[#0284C7] text-[10px] font-black text-white">
                    «
                  </span>
                  <div className="min-w-0 leading-tight">
                    <div className="font-mono font-bold text-sky-300 truncate">ROLLBACK</div>
                    <div className="font-mono text-[9.5px] text-[#90AEA2] truncate">Slows bugs</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 border border-[#162C25] bg-[#060A12] px-1.5 py-1">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center border border-[#E9D5FF] bg-[#9333EA] text-[9px] font-black text-white">
                    2x
                  </span>
                  <div className="min-w-0 leading-tight">
                    <div className="font-mono font-bold text-purple-300 truncate">2x SHIP</div>
                    <div className="font-mono text-[9.5px] text-[#90AEA2] truncate">Dual Geeko</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 border border-[#162C25] bg-[#060A12] px-1.5 py-1">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center border border-white bg-[#FACC15] text-[10px] font-black text-[#1C1400]">
                    ⚡
                  </span>
                  <div className="min-w-0 leading-tight">
                    <div className="font-mono font-bold text-[#FFD700] truncate">RAPID</div>
                    <div className="font-mono text-[9.5px] text-[#90AEA2] truncate">Triple beam</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 border border-[#162C25] bg-[#060A12] px-1.5 py-1">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center border border-white bg-[#38BDF8] text-[9px] font-black text-[#042130]">
                    ◆
                  </span>
                  <div className="min-w-0 leading-tight">
                    <div className="font-mono font-bold text-sky-300 truncate">SHIELD</div>
                    <div className="font-mono text-[9.5px] text-[#90AEA2] truncate">Absorbs hit</div>
                  </div>
                </div>
                <div className="col-span-2 flex items-center justify-between gap-2 border border-[#162C25] bg-[#060A12] px-1.5 py-1">
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center border border-white bg-[#4ADE80] text-[9px] font-black text-[#052E16]">
                      1U
                    </span>
                    <span className="font-mono font-bold text-[#4ADE80]">+1 LIFE</span>
                  </div>
                  <span className="font-mono text-[10px] text-[#90AEA2]">Extra Geeko ship · Rescue captured for Dual!</span>
                </div>
              </div>
            </div>
          </div>

          {/* Live Squashed Bug Tickets Humor Log */}
          <div className="retro-panel p-3.5">
            <div className="flex items-baseline justify-between gap-2 border-b-2 border-[#1B342D] pb-2">
              <h2 className="font-arcade text-[10px] text-[#4ADE80]">
                PATCHED BUGS
              </h2>
              <span className="font-mono text-[10px] text-[#90EBCD]">
                {hud.resolvedBugs.length > 0 ? 'Live patch log' : 'Waiting for kills'}
              </span>
            </div>

            {hud.resolvedBugs.length === 0 ? (
              <p className="mt-2 text-[11px] leading-relaxed text-[#7E9C90]">
                Blast heavy bugs and Longhorn bosses to close infamous production tickets in real time.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-[#172C26]">
                {hud.resolvedBugs.slice(0, 3).map((bug) => (
                  <li key={bug.id} className="py-1.5 first:pt-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`font-mono text-[10px] font-bold ${
                          bug.isBoss ? 'text-[#FFD700]' : 'text-[#4ADE80]'
                        }`}
                      >
                        FIXED · {bug.code}
                      </span>
                      <span className="font-mono text-[9.5px] uppercase text-[#759387]">
                        {ENEMY_CATALOG[bug.product].shortLabel}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] font-bold text-[#EAF4EF] truncate">
                      {bug.title}
                    </div>
                    <div className="font-mono text-[10px] text-[#8FAEA1] truncate">
                      {bug.resolution}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
