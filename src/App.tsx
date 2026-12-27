import { useCallback, useEffect, useState } from 'react';
import {
  RotateCcw,
  Trophy,
  User,
  UserRoundPen,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FestiveBackdrop } from './components/FestiveBackdrop';
import { BackgroundMusic } from './components/BackgroundMusic';
import { NightSkyCanvas } from './components/NightSkyCanvas';
import { PlayerNameModal } from './components/PlayerNameModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import {
  DahiHandiCardArt,
  DiyaIcon,
  GokulDashCardArt,
  KaliyaCardArt,
  MakhanCardArt,
  MatkaSmashCardArt,
  PeacockFeatherIcon,
} from './components/FestiveArtwork';
import { MakhanChor } from './games/MakhanChor';
import { KaliyaDodge } from './games/KaliyaDodge';
import { DahiHandi } from './games/DahiHandi';
import { GokulDash } from './games/GokulDash';
import { MatkaSmash } from './games/MatkaSmash';
import {
  clearActivePlayer,
  clearPlayerFromLeaderboard,
  LeaderboardGameId,
  LeaderboardStore,
  loadActivePlayer,
  loadLeaderboard,
  recordLeaderboardScore,
  saveActivePlayer,
} from './utils/leaderboard';
import {
  playButtonTap,
  setMutedState,
  stopAmbientMusic,
} from './utils/sound';
import {
  ArcadeStats,
  GUEST_PLAYER_ID,
  loadStats,
  rememberPlayerProfile,
  resetStats,
  saveStats,
} from './utils/storage';

type View = 'hub' | 'makhan' | 'kaliya' | 'dahi' | 'gokul' | 'matka';

export default function App() {
  const [view, setView] = useState<View>('hub');
  // Start paused/muted until the user explicitly clicks the header Music/Mute button
  const [muted, setMuted] = useState<boolean>(true);
  const [playerName, setPlayerName] = useState<string | null>(() => loadActivePlayer());
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const [enteredAsGuest, setEnteredAsGuest] = useState<boolean>(false);
  const [showSwitchModal, setShowSwitchModal] = useState(false);
  const [stats, setStats] = useState<ArcadeStats>(() => loadStats(loadActivePlayer()));
  const [leaderboard, setLeaderboard] = useState<LeaderboardStore>(() => loadLeaderboard());
  const [leaderboardTab, setLeaderboardTab] = useState<LeaderboardGameId | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const activeStorageKey = isGuest ? GUEST_PLAYER_ID : playerName;
  const displayName = isGuest ? 'Guest' : playerName || 'Guest';

  // Ensure synth starts muted on initial mount and cleans up on unmount
  useEffect(() => {
    setMutedState(true, false);
    return () => {
      stopAmbientMusic();
    };
  }, []);

  // Ensure returning active player's display name is remembered for quick switching
  useEffect(() => {
    if (playerName && !isGuest) {
      rememberPlayerProfile(playerName);
    }
  }, [playerName, isGuest]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      // Do not start the built-in synth directly; BackgroundMusic manages YT vs fallback
      setMutedState(next, false);
      return next;
    });
  }, []);

  const handleConfirmPlayerName = useCallback((rawName: string) => {
    const clean = saveActivePlayer(rawName);
    rememberPlayerProfile(clean);
    setIsGuest(false);
    setEnteredAsGuest(false);
    setPlayerName(clean);
    setStats(loadStats(clean));
    setShowSwitchModal(false);
    setConfirmReset(false);
  }, []);

  const handlePlayAsGuest = useCallback(() => {
    clearActivePlayer();
    setPlayerName(null);
    setIsGuest(true);
    setEnteredAsGuest(true);
    setStats(loadStats(GUEST_PLAYER_ID));
    setShowSwitchModal(false);
    setConfirmReset(false);
  }, []);

  const handleSignOut = useCallback(() => {
    clearActivePlayer();
    setPlayerName(null);
    setIsGuest(true);
    setEnteredAsGuest(true);
    setStats(loadStats(GUEST_PLAYER_ID));
    setShowSwitchModal(false);
    setConfirmReset(false);
  }, []);

  const updateAndRecord = useCallback(
    (
      game: Exclude<LeaderboardGameId, 'festival'>,
      updater: (curr: ArcadeStats) => ArcadeStats,
      scoreForBoard: (next: ArcadeStats) => number,
      levelForBoard: (next: ArcadeStats) => number
    ) => {
      setStats((prev) => {
        const next = updater(prev);
        saveStats(next, activeStorageKey);
        if (!isGuest && playerName) {
          const totalCleared =
            next.makhanLevelsCleared +
            next.kaliyaLevelsCleared +
            next.dahiLevelsCleared +
            next.gokulLevelsCleared +
            next.matkaLevelsCleared;
          const updatedBoard = recordLeaderboardScore({
            username: playerName,
            game,
            score: scoreForBoard(next),
            levelReached: levelForBoard(next),
            festivalScore: next.festivalScore,
            totalLevelsCleared: totalCleared,
          });
          setLeaderboard(updatedBoard);
        }
        return next;
      });
    },
    [activeStorageKey, isGuest, playerName]
  );

  const handleMakhanProgress = useCallback(
    (deltaScore: number, levelReached: number, runScore: number) => {
      updateAndRecord(
        'makhan',
        (curr) => ({
          ...curr,
          festivalScore: curr.festivalScore + deltaScore,
          makhanLevelsCleared: Math.max(curr.makhanLevelsCleared, levelReached),
          makhanBestScore: Math.max(curr.makhanBestScore, runScore),
        }),
        (next) => Math.max(next.makhanBestScore, runScore),
        (next) => Math.max(next.makhanLevelsCleared, levelReached)
      );
    },
    [updateAndRecord]
  );

  const handleKaliyaResult = useCallback(
    (deltaScore: number, runScore: number, levelCleared: number) => {
      updateAndRecord(
        'kaliya',
        (curr) => ({
          ...curr,
          festivalScore: curr.festivalScore + deltaScore,
          kaliyaLevelsCleared: Math.max(curr.kaliyaLevelsCleared, levelCleared),
          kaliyaBestScore: Math.max(curr.kaliyaBestScore, runScore),
        }),
        (next) => Math.max(next.kaliyaBestScore, runScore),
        (next) => Math.max(next.kaliyaLevelsCleared, levelCleared)
      );
    },
    [updateAndRecord]
  );

  const handleDahiResult = useCallback(
    (deltaScore: number, tiersReached: number, runScore: number, levelCleared: number) => {
      updateAndRecord(
        'dahi',
        (curr) => ({
          ...curr,
          festivalScore: curr.festivalScore + deltaScore,
          dahiLevelsCleared: Math.max(curr.dahiLevelsCleared, levelCleared),
          dahiBestTiers: Math.max(curr.dahiBestTiers, tiersReached),
          dahiBestScore: Math.max(curr.dahiBestScore, runScore),
        }),
        (next) => Math.max(next.dahiBestScore, runScore),
        (next) => Math.max(next.dahiLevelsCleared, levelCleared)
      );
    },
    [updateAndRecord]
  );

  const handleDahiUseHint = useCallback(
    (levelNumber: number) => {
      setStats((prev) => {
        if (prev.dahiHintUsedLevels.includes(levelNumber) || prev.dahiHintsLeft <= 0) {
          return prev;
        }
        const next: ArcadeStats = {
          ...prev,
          dahiHintsLeft: Math.max(0, prev.dahiHintsLeft - 1),
          dahiHintUsedLevels: [...prev.dahiHintUsedLevels, levelNumber],
        };
        saveStats(next, activeStorageKey);
        return next;
      });
    },
    [activeStorageKey]
  );

  const handleGokulResult = useCallback(
    (deltaScore: number, runScore: number, levelCleared: number) => {
      updateAndRecord(
        'gokul',
        (curr) => ({
          ...curr,
          festivalScore: curr.festivalScore + deltaScore,
          gokulLevelsCleared: Math.max(curr.gokulLevelsCleared, levelCleared),
          gokulBestScore: Math.max(curr.gokulBestScore, runScore),
        }),
        (next) => Math.max(next.gokulBestScore, runScore),
        (next) => Math.max(next.gokulLevelsCleared, levelCleared)
      );
    },
    [updateAndRecord]
  );

  const handleMatkaResult = useCallback(
    (deltaScore: number, runScore: number, levelCleared: number) => {
      updateAndRecord(
        'matka',
        (curr) => ({
          ...curr,
          festivalScore: curr.festivalScore + deltaScore,
          matkaLevelsCleared: Math.max(curr.matkaLevelsCleared, levelCleared),
          matkaBestScore: Math.max(curr.matkaBestScore, runScore),
        }),
        (next) => Math.max(next.matkaBestScore, runScore),
        (next) => Math.max(next.matkaLevelsCleared, levelCleared)
      );
    },
    [updateAndRecord]
  );

  const handleResetAllScores = () => {
    playButtonTap();
    setStats(resetStats(activeStorageKey));
    if (!isGuest && playerName) {
      setLeaderboard(clearPlayerFromLeaderboard(playerName));
    }
    setConfirmReset(false);
  };

  const openGame = (next: View) => {
    playButtonTap();
    setConfirmReset(false);
    setView(next);
  };

  const openLeaderboard = useCallback((tab: LeaderboardGameId = 'festival') => {
    setLeaderboard(loadLeaderboard());
    setLeaderboardTab(tab);
  }, []);

  const showWelcomeGate = !playerName && !enteredAsGuest;

  return (
    <>
      {/* Persistent root-level audio-only YouTube background music player */}
      <BackgroundMusic playing={!muted} />

      {showWelcomeGate ? (
        <div className="relative min-h-screen w-full overflow-hidden bg-[#07091e] text-cream">
          <NightSkyCanvas />
          <PlayerNameModal
            onConfirm={handleConfirmPlayerName}
            onPlayAsGuest={handlePlayAsGuest}
          />
        </div>
      ) : (
        <div className="courtyard-bg relative min-h-screen w-full text-cream">
          <FestiveBackdrop />

      {view === 'hub' && (
        <div className="relative z-10 min-h-screen flex flex-col">
          {/* Top Bar */}
          <header className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setView('hub');
              }}
              className="font-display text-xl sm:text-2xl font-bold tracking-wider text-cream whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
            >
              KrishnArcade
            </a>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
              {/* Festival Score Badge */}
              <div
                aria-label={`Festival Score ${stats.festivalScore}`}
                className="surface-panel inline-flex items-center gap-2 rounded-lg border border-amber-300/30 px-3 py-1.5 text-xs sm:text-sm tabular-nums whitespace-nowrap min-h-[38px]"
              >
                <DiyaIcon className="h-4 w-4 shrink-0 drop-shadow-[0_0_6px_rgba(252,211,77,0.75)]" />
                <span className="hidden md:inline text-cream-muted">Festival Score</span>
                <strong className="font-semibold text-amber-300">
                  {stats.festivalScore.toLocaleString()}
                </strong>
              </div>

              {/* Leaderboard Button */}
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  openLeaderboard('festival');
                }}
                className="arcade-btn arcade-btn-ghost gold-shimmer inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium text-amber-200 whitespace-nowrap shrink-0 min-h-[38px]"
              >
                <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span className="hidden sm:inline">Leaderboard</span>
              </button>

              {/* Active Player Badge + Sign In / Switch Player */}
              <div className="surface-panel inline-flex items-center gap-2 rounded-lg border border-teal-300/30 pl-3 pr-1.5 py-1 text-xs sm:text-sm min-h-[38px]">
                <User className="h-3.5 w-3.5 text-teal-300 shrink-0" aria-hidden="true" />
                <span className="font-semibold text-teal-100 max-w-[110px] truncate">
                  {displayName}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playButtonTap();
                    setShowSwitchModal(true);
                  }}
                  title={isGuest ? 'Sign In' : 'Switch Player'}
                  className="arcade-btn inline-flex items-center gap-1 rounded-md border border-teal-300/30 bg-teal-500/15 hover:bg-teal-500/25 px-2 py-1 text-[11px] font-semibold text-teal-100 whitespace-nowrap"
                >
                  <UserRoundPen className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">{isGuest ? 'Sign In' : 'Switch'}</span>
                </button>
              </div>

              <button
                type="button"
                data-mute-toggle
                onClick={toggleMute}
                aria-label={muted ? 'Play flute music' : 'Mute flute music'}
                title={muted ? 'Play flute music' : 'Mute flute music'}
                className={`arcade-btn arcade-btn-ghost inline-flex h-[38px] items-center justify-center gap-1.5 rounded-lg shrink-0 whitespace-nowrap ${
                  muted ? 'w-[38px] text-amber-200/80' : 'px-3 text-amber-200 border-amber-300/45'
                }`}
              >
                {muted ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <>
                    <Volume2 className="h-4 w-4 text-amber-300 shrink-0" aria-hidden="true" />
                    <span className="text-xs font-semibold text-amber-200">♪ Flute</span>
                  </>
                )}
              </button>
            </div>
          </header>

          {/* Hero Section */}
          <main
            id="top"
            className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 sm:pt-10 pb-14 flex flex-col justify-center"
          >
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
              <div className="mx-auto mb-4 flex items-center justify-center">
                <PeacockFeatherIcon
                  className="w-14 h-14 drop-shadow-[0_0_22px_rgba(45,212,191,0.55)]"
                />
              </div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-amber-100 via-amber-200 to-amber-400 animate-title-glow leading-[1.12]">
                KrishnArcade
              </h1>
              <p className="mt-3 text-base sm:text-lg text-cream-muted leading-relaxed">
                Playful Krishnashtami Mini-Games, Reimagined
              </p>
              <div className="mx-auto mt-5 flex items-center justify-center gap-3" aria-hidden="true">
                <span className="h-px w-16 bg-gradient-to-r from-transparent to-amber-300/60" />
                <span className="h-2 w-2 rotate-45 border border-amber-300/75 bg-amber-400/30" />
                <span className="h-px w-16 bg-gradient-to-l from-transparent to-amber-300/60" />
              </div>
            </div>

            {/* 5 Large Interactive Game Cards (balanced 3-over-2 showcase on desktop) */}
            <div className="flex flex-wrap justify-center gap-5 lg:gap-6">
              {/* Card 1: Makhan Chor */}
              <article
                onClick={() => openGame('makhan')}
                className="group gold-shimmer surface-panel cursor-pointer rounded-2xl border border-amber-300/25 overflow-hidden flex flex-col w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-1rem)] transition-all duration-200 hover:-translate-y-1.5 hover:border-amber-300/60 hover:shadow-[0_22px_48px_rgba(245,158,11,0.18)] active:scale-[0.985]"
              >
                <div className="aspect-[16/9] w-full overflow-hidden border-b border-amber-300/20 bg-[#1b123b]">
                  <div className="w-full h-full transition-transform duration-300 group-hover:scale-105">
                    <MakhanCardArt />
                  </div>
                </div>
                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  <div className="text-xs font-medium text-amber-200/85 mb-1.5">
                    3D Isometric Stealth · 10 Levels
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-wide text-cream">
                    Makhan Chor
                  </h2>
                  <p className="mt-2 text-sm text-cream-muted leading-relaxed flex-1">
                    Guide low-poly Krishna across the sandstone courtyard to claim the golden butter pot.
                  </p>
                  <div className="mt-5 pt-4 border-t border-amber-300/15 flex items-center justify-between gap-3">
                    <span className="text-xs text-cream-muted tabular-nums">
                      Cleared: <strong className="text-cream">{stats.makhanLevelsCleared}/10</strong>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openGame('makhan');
                      }}
                      className="arcade-btn arcade-btn-gold gold-shimmer rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      Play Now
                    </button>
                  </div>
                </div>
              </article>

              {/* Card 2: Kaliya Dodge 3D */}
              <article
                onClick={() => openGame('kaliya')}
                className="group gold-shimmer surface-panel cursor-pointer rounded-2xl border border-teal-300/25 overflow-hidden flex flex-col w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-1rem)] transition-all duration-200 hover:-translate-y-1.5 hover:border-teal-300/60 hover:shadow-[0_22px_48px_rgba(45,212,191,0.18)] active:scale-[0.985]"
              >
                <div className="aspect-[16/9] w-full overflow-hidden border-b border-teal-300/20 bg-[#081632]">
                  <div className="w-full h-full transition-transform duration-300 group-hover:scale-105">
                    <KaliyaCardArt />
                  </div>
                </div>
                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  <div className="text-xs font-medium text-teal-200/90 mb-1.5">
                    3D River Survival · 10 Levels
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-wide text-cream">
                    Kaliya Dodge 3D
                  </h2>
                  <p className="mt-2 text-sm text-cream-muted leading-relaxed flex-1">
                    Hop across moonlit Yamuna lotus pads and outdance Kaliya&apos;s telegraphed strikes.
                  </p>
                  <div className="mt-5 pt-4 border-t border-teal-300/15 flex items-center justify-between gap-3">
                    <span className="text-xs text-cream-muted tabular-nums">
                      Cleared: <strong className="text-cream">{stats.kaliyaLevelsCleared}/10</strong>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openGame('kaliya');
                      }}
                      className="arcade-btn arcade-btn-teal gold-shimmer rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      Play Now
                    </button>
                  </div>
                </div>
              </article>

              {/* Card 3: Dahi Handi */}
              <article
                onClick={() => openGame('dahi')}
                className="group gold-shimmer surface-panel cursor-pointer rounded-2xl border border-orange-400/25 overflow-hidden flex flex-col w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-1rem)] transition-all duration-200 hover:-translate-y-1.5 hover:border-orange-300/60 hover:shadow-[0_22px_48px_rgba(234,88,12,0.2)] active:scale-[0.985]"
              >
                <div className="aspect-[16/9] w-full overflow-hidden border-b border-orange-400/20 bg-[#351833]">
                  <div className="w-full h-full transition-transform duration-300 group-hover:scale-105">
                    <DahiHandiCardArt />
                  </div>
                </div>
                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  <div className="text-xs font-medium text-orange-200/90 mb-1.5">
                    3D Pyramid Builder · 10 Levels
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-wide text-cream">
                    Dahi Handi 3D
                  </h2>
                  <p className="mt-2 text-sm text-cream-muted leading-relaxed flex-1">
                    Pick the right Govinda human pyramid formation so Baby Krishna can climb up and smash the hanging Handi pot.
                  </p>
                  <div className="mt-5 pt-4 border-t border-orange-400/15 flex items-center justify-between gap-3">
                    <span className="text-xs text-cream-muted tabular-nums">
                      Cleared: <strong className="text-cream">{stats.dahiLevelsCleared}/10</strong>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openGame('dahi');
                      }}
                      className="arcade-btn arcade-btn-orange gold-shimmer rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      Play Now
                    </button>
                  </div>
                </div>
              </article>

              {/* Card 4: Gokul Dash 3D */}
              <article
                onClick={() => openGame('gokul')}
                className="group gold-shimmer surface-panel cursor-pointer rounded-2xl border border-sky-300/25 overflow-hidden flex flex-col w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-1rem)] transition-all duration-200 hover:-translate-y-1.5 hover:border-sky-300/65 hover:shadow-[0_22px_48px_rgba(56,189,248,0.2)] active:scale-[0.985]"
              >
                <div className="aspect-[16/9] w-full overflow-hidden border-b border-sky-300/20 bg-[#122147]">
                  <div className="w-full h-full transition-transform duration-300 group-hover:scale-105">
                    <GokulDashCardArt />
                  </div>
                </div>
                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  <div className="text-xs font-medium text-sky-200/90 mb-1.5">
                    3D Lane Runner · 10 Levels
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-wide text-cream">
                    Gokul Dash 3D
                  </h2>
                  <p className="mt-2 text-sm text-cream-muted leading-relaxed flex-1">
                    Sprint moonlit Vrindavan lanes, dodge carts &amp; guards, and charge your Peacock Shield.
                  </p>
                  <div className="mt-5 pt-4 border-t border-sky-300/15 flex items-center justify-between gap-3">
                    <span className="text-xs text-cream-muted tabular-nums">
                      Cleared: <strong className="text-cream">{stats.gokulLevelsCleared}/10</strong>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openGame('gokul');
                      }}
                      className="arcade-btn arcade-btn-teal gold-shimmer rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      Play Now
                    </button>
                  </div>
                </div>
              </article>

              {/* Card 5: Matka Smash 3D */}
              <article
                onClick={() => openGame('matka')}
                className="group gold-shimmer surface-panel cursor-pointer rounded-2xl border border-orange-300/28 overflow-hidden flex flex-col w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-1rem)] transition-all duration-200 hover:-translate-y-1.5 hover:border-orange-300/68 hover:shadow-[0_22px_48px_rgba(251,146,60,0.2)] active:scale-[0.985]"
              >
                <div className="aspect-[16/9] w-full overflow-hidden border-b border-orange-300/20 bg-[#1b1330]">
                  <div className="w-full h-full transition-transform duration-300 group-hover:scale-105">
                    <MatkaSmashCardArt />
                  </div>
                </div>
                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  <div className="text-xs font-medium text-orange-200/90 mb-1.5">
                    3D Slingshot · Combos · 10 Levels
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-wide text-cream">
                    Matka Smash 3D
                  </h2>
                  <p className="mt-2 text-sm text-cream-muted leading-relaxed flex-1">
                    Pull back, arc your pebble across moonlit arches, and shatter swaying clay pots while dodging bronze decoys.
                  </p>
                  <div className="mt-5 pt-4 border-t border-orange-300/15 flex items-center justify-between gap-3">
                    <span className="text-xs text-cream-muted tabular-nums">
                      Cleared: <strong className="text-cream">{stats.matkaLevelsCleared}/10</strong>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openGame('matka');
                      }}
                      className="arcade-btn arcade-btn-gold gold-shimmer rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      Play Now
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </main>

          {/* Quiet Footer */}
          <footer className="w-full max-w-6xl mx-auto px-5 sm:px-8 pb-8 pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-amber-300/12 text-xs text-cream-muted">
            <span>KrishnArcade · Celebrated with sound, stealth, and joy</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  openLeaderboard('festival');
                }}
                className="inline-flex items-center gap-1.5 text-amber-200 hover:text-amber-100 transition-colors"
              >
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>View Leaderboard</span>
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 text-cream-muted hover:text-cream transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset My Scores</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-2">
                  <span>Clear {displayName}&apos;s scores?</span>
                  <button
                    type="button"
                    onClick={handleResetAllScores}
                    className="font-semibold text-orange-300 hover:text-orange-200 underline underline-offset-2"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="text-cream-muted hover:text-cream"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </footer>
        </div>
      )}

      {view === 'makhan' && (
        <MakhanChor
          playerName={displayName}
          levelsCleared={stats.makhanLevelsCleared}
          muted={muted}
          onToggleMute={toggleMute}
          onBack={() => setView('hub')}
          onSwitchPlayer={() => setShowSwitchModal(true)}
          onOpenLeaderboard={() => openLeaderboard('makhan')}
          onRecordProgress={handleMakhanProgress}
        />
      )}

      {view === 'kaliya' && (
        <KaliyaDodge
          playerName={displayName}
          bestScore={stats.kaliyaBestScore}
          levelsCleared={stats.kaliyaLevelsCleared}
          muted={muted}
          onToggleMute={toggleMute}
          onBack={() => setView('hub')}
          onSwitchPlayer={() => setShowSwitchModal(true)}
          onOpenLeaderboard={() => openLeaderboard('kaliya')}
          onRecordResult={handleKaliyaResult}
        />
      )}

      {view === 'dahi' && (
        <DahiHandi
          playerName={displayName}
          bestScore={stats.dahiBestScore}
          levelsCleared={stats.dahiLevelsCleared}
          hintsLeft={stats.dahiHintsLeft}
          hintUnlockedLevels={stats.dahiHintUsedLevels}
          onUseHint={handleDahiUseHint}
          muted={muted}
          onToggleMute={toggleMute}
          onBack={() => setView('hub')}
          onSwitchPlayer={() => setShowSwitchModal(true)}
          onOpenLeaderboard={() => openLeaderboard('dahi')}
          onRecordResult={handleDahiResult}
        />
      )}

      {view === 'gokul' && (
        <GokulDash
          playerName={displayName}
          bestScore={stats.gokulBestScore}
          levelsCleared={stats.gokulLevelsCleared}
          muted={muted}
          onToggleMute={toggleMute}
          onBack={() => setView('hub')}
          onSwitchPlayer={() => setShowSwitchModal(true)}
          onOpenLeaderboard={() => openLeaderboard('gokul')}
          onRecordResult={handleGokulResult}
        />
      )}

      {view === 'matka' && (
        <MatkaSmash
          playerName={displayName}
          bestScore={stats.matkaBestScore}
          levelsCleared={stats.matkaLevelsCleared}
          muted={muted}
          onToggleMute={toggleMute}
          onBack={() => setView('hub')}
          onSwitchPlayer={() => setShowSwitchModal(true)}
          onOpenLeaderboard={() => openLeaderboard('matka')}
          onRecordResult={handleMatkaResult}
        />
      )}

      {showSwitchModal && (
        <PlayerNameModal
          initialName={displayName}
          isGuest={isGuest}
          canCancel
          onConfirm={handleConfirmPlayerName}
          onPlayAsGuest={handlePlayAsGuest}
          onSignOut={handleSignOut}
          onCancel={() => setShowSwitchModal(false)}
        />
      )}

          {leaderboardTab !== null && (
            <LeaderboardModal
              store={leaderboard}
              currentPlayer={isGuest ? '' : displayName}
              initialTab={leaderboardTab}
              onClose={() => setLeaderboardTab(null)}
            />
          )}
        </div>
      )}
    </>
  );
}
