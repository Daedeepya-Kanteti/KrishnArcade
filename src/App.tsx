import { useCallback, useState } from 'react';
import { Volume2, VolumeX, RotateCcw } from 'lucide-react';
import { FestiveBackdrop } from './components/FestiveBackdrop';
import {
  BansuriCardArt,
  DahiHandiCardArt,
  DiyaIcon,
  MakhanCardArt,
  PeacockFeatherIcon,
} from './components/FestiveArtwork';
import { MakhanChor } from './games/MakhanChor';
import { BansuriEcho } from './games/BansuriEcho';
import { DahiHandi } from './games/DahiHandi';
import { isMutedState, playButtonTap, setMutedState } from './utils/sound';
import { ArcadeStats, loadStats, resetStats, saveStats } from './utils/storage';

type View = 'hub' | 'makhan' | 'bansuri' | 'dahi';

export default function App() {
  const [view, setView] = useState<View>('hub');
  const [muted, setMuted] = useState<boolean>(() => isMutedState());
  const [stats, setStats] = useState<ArcadeStats>(() => loadStats());
  const [confirmReset, setConfirmReset] = useState(false);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      setMutedState(next);
      return next;
    });
  }, []);

  const updateStats = useCallback((updater: (curr: ArcadeStats) => ArcadeStats) => {
    setStats((prev) => {
      const next = updater(prev);
      saveStats(next);
      return next;
    });
  }, []);

  const handleMakhanProgress = useCallback(
    (deltaScore: number, levelCleared: number, runScore: number) => {
      updateStats((curr) => ({
        ...curr,
        festivalScore: curr.festivalScore + deltaScore,
        makhanLevelsCleared: Math.max(curr.makhanLevelsCleared, levelCleared),
        makhanBestScore: Math.max(curr.makhanBestScore, runScore),
      }));
    },
    [updateStats]
  );

  const handleBansuriRound = useCallback(
    (deltaScore: number, streak: number) => {
      updateStats((curr) => ({
        ...curr,
        festivalScore: curr.festivalScore + deltaScore,
        bansuriBestStreak: Math.max(curr.bansuriBestStreak, streak),
      }));
    },
    [updateStats]
  );

  const handleDahiResult = useCallback(
    (deltaScore: number, tiersReached: number, runScore: number) => {
      updateStats((curr) => ({
        ...curr,
        festivalScore: curr.festivalScore + deltaScore,
        dahiBestTiers: Math.max(curr.dahiBestTiers, tiersReached),
        dahiBestScore: Math.max(curr.dahiBestScore, runScore),
      }));
    },
    [updateStats]
  );

  const handleResetAllScores = () => {
    playButtonTap();
    setStats(resetStats());
    setConfirmReset(false);
  };

  const openGame = (next: View) => {
    playButtonTap();
    setConfirmReset(false);
    setView(next);
  };

  return (
    <div className="courtyard-bg relative min-h-screen w-full text-cream">
      <FestiveBackdrop />

      {view === 'hub' && (
        <div className="relative z-10 min-h-screen flex flex-col">
          {/* Top Bar */}
          <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-4 flex items-center justify-between gap-6">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setView('hub');
              }}
              className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-cream whitespace-nowrap shrink-0"
            >
              KrishnArcade
            </a>

            <div className="flex items-center gap-4 sm:gap-5 shrink-0">
              <div
                aria-label={`Festival Score ${stats.festivalScore}`}
                className="inline-flex items-center gap-2 rounded-lg border border-amber-300/25 bg-plum/80 px-3.5 py-2 text-sm tabular-nums whitespace-nowrap"
              >
                <DiyaIcon className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline text-cream-muted">Festival Score</span>
                <strong className="font-semibold text-amber-300">{stats.festivalScore}</strong>
              </div>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                title={muted ? 'Unmute audio' : 'Mute audio'}
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-amber-300/25 bg-plum/80 text-amber-200 transition-colors hover:border-amber-300/55 hover:text-amber-100 shrink-0"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </header>

          {/* Hero Section */}
          <main id="top" className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 sm:pt-10 pb-14 flex flex-col justify-center">
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
              <div className="mx-auto mb-4 flex items-center justify-center">
                <PeacockFeatherIcon className="w-12 h-12 drop-shadow-[0_0_16px_rgba(13,148,136,0.5)]" />
              </div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-cream leading-[1.08]">
                KrishnArcade
              </h1>
              <p className="mt-3 text-base sm:text-lg text-cream-muted leading-relaxed">
                Playful Krishnashtami Mini-Games, Reimagined
              </p>
            </div>

            {/* 3 Large Interactive Game Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7">
              {/* Card 1: Makhan Chor */}
              <article
                onClick={() => openGame('makhan')}
                className="group cursor-pointer rounded-2xl border border-amber-300/20 bg-plum/85 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-1 hover:border-amber-300/50 hover:shadow-[0_18px_40px_rgba(0,0,0,0.4)]"
              >
                <div className="aspect-[16/9] w-full overflow-hidden border-b border-amber-300/15 bg-[#1b123b]">
                  <div className="w-full h-full transition-transform duration-300 group-hover:scale-105">
                    <MakhanCardArt />
                  </div>
                </div>
                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  <div className="text-xs text-amber-200/80 mb-1.5">
                    Stealth Puzzle · 3 Levels
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-cream">
                    Makhan Chor
                  </h2>
                  <p className="mt-2 text-sm text-cream-muted leading-relaxed flex-1">
                    Sneak across the courtyard past Yashoda and the Gopis to claim the golden butter pot.
                  </p>
                  <div className="mt-5 pt-4 border-t border-amber-300/10 flex items-center justify-between gap-3">
                    <span className="text-xs text-cream-muted tabular-nums">
                      Cleared: <strong className="text-cream">{stats.makhanLevelsCleared}/3</strong>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openGame('makhan');
                      }}
                      className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-[#1a1033] transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      Play Now
                    </button>
                  </div>
                </div>
              </article>

              {/* Card 2: Bansuri Echo */}
              <article
                onClick={() => openGame('bansuri')}
                className="group cursor-pointer rounded-2xl border border-teal-300/20 bg-plum/85 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-1 hover:border-teal-300/50 hover:shadow-[0_18px_40px_rgba(0,0,0,0.4)]"
              >
                <div className="aspect-[16/9] w-full overflow-hidden border-b border-teal-300/15 bg-[#122b3b]">
                  <div className="w-full h-full transition-transform duration-300 group-hover:scale-105">
                    <BansuriCardArt />
                  </div>
                </div>
                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  <div className="text-xs text-teal-200/85 mb-1.5">
                    Musical Memory · 5 Flute Notes
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-cream">
                    Bansuri Echo
                  </h2>
                  <p className="mt-2 text-sm text-cream-muted leading-relaxed flex-1">
                    Echo the glowing Raas mandala by repeating soothing pentatonic bansuri sequences.
                  </p>
                  <div className="mt-5 pt-4 border-t border-teal-300/10 flex items-center justify-between gap-3">
                    <span className="text-xs text-cream-muted tabular-nums">
                      Best streak: <strong className="text-cream">{stats.bansuriBestStreak}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openGame('bansuri');
                      }}
                      className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-500 whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      Play Now
                    </button>
                  </div>
                </div>
              </article>

              {/* Card 3: Dahi Handi */}
              <article
                onClick={() => openGame('dahi')}
                className="group cursor-pointer rounded-2xl border border-orange-400/20 bg-plum/85 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-1 hover:border-orange-400/50 hover:shadow-[0_18px_40px_rgba(0,0,0,0.4)]"
              >
                <div className="aspect-[16/9] w-full overflow-hidden border-b border-orange-400/15 bg-[#351833]">
                  <div className="w-full h-full transition-transform duration-300 group-hover:scale-105">
                    <DahiHandiCardArt />
                  </div>
                </div>
                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  <div className="text-xs text-orange-200/85 mb-1.5">
                    Timing Stacker · 7 Tiers
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-cream">
                    Dahi Handi
                  </h2>
                  <p className="mt-2 text-sm text-cream-muted leading-relaxed flex-1">
                    Time each sliding tier of Govindas to build the pyramid and smash the hanging pot.
                  </p>
                  <div className="mt-5 pt-4 border-t border-orange-400/10 flex items-center justify-between gap-3">
                    <span className="text-xs text-cream-muted tabular-nums">
                      Best height: <strong className="text-cream">{stats.dahiBestTiers}/7</strong>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openGame('dahi');
                      }}
                      className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-500 whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      Play Now
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </main>

          {/* Quiet Footer */}
          <footer className="w-full max-w-6xl mx-auto px-5 sm:px-8 pb-8 pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-amber-300/10 text-xs text-cream-muted">
            <span>KrishnArcade · Celebrated with sound, stealth, and joy</span>
            <div className="flex items-center gap-3">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 text-cream-muted hover:text-cream transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Scores</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-2">
                  <span>Clear saved scores?</span>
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
          muted={muted}
          onToggleMute={toggleMute}
          onBack={() => setView('hub')}
          onRecordProgress={handleMakhanProgress}
        />
      )}

      {view === 'bansuri' && (
        <BansuriEcho
          bestStreak={stats.bansuriBestStreak}
          muted={muted}
          onToggleMute={toggleMute}
          onBack={() => setView('hub')}
          onRecordRound={handleBansuriRound}
        />
      )}

      {view === 'dahi' && (
        <DahiHandi
          bestScore={stats.dahiBestScore}
          muted={muted}
          onToggleMute={toggleMute}
          onBack={() => setView('hub')}
          onRecordResult={handleDahiResult}
        />
      )}
    </div>
  );
}
