import spaceBackdrop from './assets/images/geeko_space_backdrop_1796556964984.jpg';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { BugDossierView } from './components/BugDossierView';
import { DocsAndMobileView } from './components/DocsAndMobileView';
import { GalagaArena } from './components/GalagaArena';
import { GameLogo } from './components/GameLogo';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ScoreDashboard } from './components/ScoreDashboard';
import { clearScoreboard, loadScoreboard, saveScoreEntry } from './game/scoring';
import type { KillsByType } from './game/types';

type AppTab = 'play' | 'scores' | 'dossier' | 'docs';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('play');
  const [{ scores, lifetimeKills }, setScoreboard] = useState(() => loadScoreboard());
  const [highlightScoreId, setHighlightScoreId] = useState<string | null>(null);
  const [backdropFailed, setBackdropFailed] = useState(false);

  const topHighScore = scores[0]?.score ?? 0;

  const handleSaveScore = (payload: {
    callsign: string;
    score: number;
    wave: number;
    accuracy: number;
    maxCombo: number;
    longhornsDefeated: number;
    killsByType: KillsByType;
    durationSeconds: number;
  }) => {
    const result = saveScoreEntry(payload);
    if (!result.persisted) return null;
    setScoreboard({ scores: result.scores, lifetimeKills: result.lifetimeKills });
    setHighlightScoreId(result.entry.id);
    return { rank: result.rank, id: result.entry.id };
  };

  const handleResetScores = () => {
    if (!clearScoreboard()) return false;
    setScoreboard(loadScoreboard());
    setHighlightScoreId(null);
    return true;
  };

  const navItems: Array<{ id: AppTab; label: string; shortLabel: string }> = [
    { id: 'play', label: 'Play', shortLabel: 'Play' },
    { id: 'scores', label: 'Scores', shortLabel: 'Scores' },
    { id: 'dossier', label: 'Bug Dossier', shortLabel: 'Dossier' },
    { id: 'docs', label: 'Mobile & Docs', shortLabel: 'Docs' },
  ];

  const isPlayLock = activeTab === 'play';

  return (
    <div
      className={`relative bg-[#05060B] text-[#E9F3EE] flex flex-col overflow-x-clip ${
        isPlayLock ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* Atmospheric Retro Space & Arcade Grid Backdrop Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        {!backdropFailed && (
          <img
            src={spaceBackdrop}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="h-full w-full object-cover opacity-30 saturate-125"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#04060D]/88 via-[#060A14]/82 to-[#04060B]/96" />
        <div className="absolute inset-0 retro-bg-grid" />
        <div className="absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(48,186,120,0.14),transparent_70%)]" />
      </div>

      {/* Strict 3-Zone Retro Arcade Marquee Header */}
      <header className="sticky top-0 z-30 shrink-0 border-b-2 border-[#2A5448] bg-[#070B13]/95 shadow-[0_4px_0_0_rgba(2,3,6,0.9)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 sm:gap-8 px-2.5 py-1.5 sm:px-6 sm:py-2">
          {/* Zone 1: Retro Brand Crest & Single-Line Arcade Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('play')}
            className="group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFD700] transition-opacity hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Geeko Galaga Home"
          >
            <GameLogo variant="header" />
          </button>

          {/* Zone 2: Clean Single-Line Retro Arcade Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-2.5 sm:gap-7 overflow-visible font-mono text-[11px] sm:text-sm font-bold tracking-wide"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#FFD700]'
                      : 'text-[#9BB5AA] hover:text-[#F1F8F4]'
                  }`}
                >
                  <span className="sm:hidden">{item.shortLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[3px] bg-[#FFD700] shadow-[0_0_8px_rgba(255,215,0,0.75)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton
              fallbackAction={() => setActiveTab(activeTab === 'docs' ? 'play' : 'docs')}
              fallbackLabel={activeTab === 'docs' ? 'Play' : 'Install'}
            />
          </div>
        </div>
      </header>

      <main className={`relative z-10 flex-1 ${isPlayLock ? 'min-h-0 flex flex-col overflow-hidden' : ''}`}>
        <div className={activeTab === 'play' ? 'flex-1 min-h-0 flex flex-col overflow-hidden' : 'hidden'}>
          <GalagaArena
            isActive={activeTab === 'play'}
            topHighScore={topHighScore}
            onSaveScore={handleSaveScore}
            onOpenScores={(id) => {
              if (id) setHighlightScoreId(id);
              setActiveTab('scores');
            }}
          />
        </div>

        {activeTab === 'scores' && (
          <ScoreDashboard
            scores={scores}
            lifetimeKills={lifetimeKills}
            onResetScores={handleResetScores}
            onPlayNow={() => setActiveTab('play')}
            highlightId={highlightScoreId}
          />
        )}

        {activeTab === 'dossier' && (
          <BugDossierView onPlayNow={() => setActiveTab('play')} />
        )}

        {activeTab === 'docs' && (
          <DocsAndMobileView onPlayNow={() => setActiveTab('play')} />
        )}
      </main>

      {!isPlayLock && (
        <footer className="relative z-10 shrink-0 border-t-2 border-[#1B332D] bg-[#060910] py-4 px-4 sm:px-6">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 font-mono text-xs text-[#79998C]">
            <span>Geeko Galaga · Retro Coin-Op Arcade Edition</span>
            <span>High scores saved locally on this device</span>
          </div>
        </footer>
      )}

      <OfflineIndicator />
    </div>
  );
}
