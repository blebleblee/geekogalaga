import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, RotateCcw } from 'lucide-react';
import { ENEMY_CATALOG, ENEMY_ORDER } from '../game/catalog';
import type { KillsByType, ScoreEntry } from '../game/types';
import { ProductLogoSvg } from './ProductLogoSvg';

interface ScoreDashboardProps {
  scores: ScoreEntry[];
  lifetimeKills: KillsByType;
  onResetScores: () => boolean;
  onPlayNow: () => void;
  highlightId?: string | null;
}

type SortField = 'score' | 'wave' | 'accuracy' | 'longhornsDefeated';

export const ScoreDashboard: React.FC<ScoreDashboardProps> = ({
  scores,
  lifetimeKills,
  onResetScores,
  onPlayNow,
  highlightId = null,
}) => {
  const [sortField, setSortField] = useState<SortField>('score');
  const [sortAsc, setSortAsc] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'personal'>('all');
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetFailed, setResetFailed] = useState(false);

  const personalScores = useMemo(
    () => scores.filter((s) => !s.isSeeded),
    [scores],
  );

  const visibleScores = useMemo(() => {
    const base = filterMode === 'personal' ? personalScores : scores;
    return [...base].sort((a, b) => {
      const diff = a[sortField] - b[sortField];
      return sortAsc ? diff : -diff;
    });
  }, [scores, personalScores, filterMode, sortField, sortAsc]);

  const topScore = scores[0]?.score ?? 0;
  const personalBest = personalScores.reduce((max, s) => Math.max(max, s.score), 0);
  const highestWave = scores.reduce((max, s) => Math.max(max, s.wave), 0);
  const totalLonghorns = lifetimeKills.longhorn;

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        game: 'Geeko Galaga',
        scores,
        lifetimeKills,
      },
      null,
      2,
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'geeko-galaga-scores.json';
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortAsc ? (
      <ArrowUp className="inline h-3.5 w-3.5 ml-1 text-[#30BA78]" aria-hidden="true" />
    ) : (
      <ArrowDown className="inline h-3.5 w-3.5 ml-1 text-[#30BA78]" aria-hidden="true" />
    );
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-arcade text-lg sm:text-xl leading-snug text-[#FFD700] drop-shadow-[3px_3px_0_#020306] text-balance">
            HIGH SCORE TABLE
          </h1>
          <p className="mt-2 text-sm text-[#9BB5AA]">
            Local arcade leaderboard saved offline on this device. Beat the rival cluster records to claim #1.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="retro-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
            Export JSON
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="retro-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#9BB5AA] hover:border-[#FF5555] hover:text-[#FF8080] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset Board
            </button>
          ) : (
            <div className="flex items-center gap-2 border-2 border-[#FF4D4D] bg-[#210A0E] px-3 py-1.5 font-mono text-xs">
              <span className="text-red-200 whitespace-nowrap">Clear personal runs?</span>
              <button
                type="button"
                onClick={() => {
                  const reset = onResetScores();
                  setResetFailed(!reset);
                  if (reset) setConfirmReset(false);
                }}
                className="border border-red-300 bg-red-600 px-2.5 py-1 font-bold text-white hover:bg-red-500 whitespace-nowrap cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  setResetFailed(false);
                }}
                className="px-2 py-1 text-[#C2D6CD] hover:text-white whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {resetFailed && <p role="alert" className="mt-2 text-sm text-red-300">Could not reset the board. Try again.</p>}

      {/* 4-column Retro Arcade KPI strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="retro-panel p-4">
          <div className="font-mono text-xs text-[#9BB5AA]">Arcade Record</div>
          <div className="mt-1.5 font-arcade text-base sm:text-lg tabular-nums text-[#FFD700]">
            {topScore.toLocaleString()}
          </div>
          <div className="mt-1.5 font-mono text-xs text-[#7D9B8E]">
            {scores[0]?.callsign ?? '—'} · Stage {scores[0]?.wave ?? 0}
          </div>
        </div>

        <div className="retro-panel p-4">
          <div className="font-mono text-xs text-[#9BB5AA]">Personal Best</div>
          <div className="mt-1.5 font-arcade text-base sm:text-lg tabular-nums text-[#4ADE80]">
            {personalBest.toLocaleString()}
          </div>
          <div className="mt-1.5 font-mono text-xs text-[#7D9B8E]">
            {personalScores.length} recorded {personalScores.length === 1 ? 'run' : 'runs'}
          </div>
        </div>

        <div className="retro-panel p-4">
          <div className="font-mono text-xs text-[#9BB5AA]">Deepest Sector</div>
          <div className="mt-1.5 font-arcade text-base sm:text-lg tabular-nums text-[#38BDF8]">
            STAGE {highestWave}
          </div>
          <div className="mt-1.5 font-mono text-xs text-[#7D9B8E]">Boss raid every 3rd stage</div>
        </div>

        <div className="retro-panel p-4">
          <div className="font-mono text-xs text-[#9BB5AA]">Longhorns Slain</div>
          <div className="mt-1.5 font-arcade text-base sm:text-lg tabular-nums text-[#FF5555]">
            {totalLonghorns.toLocaleString()}
          </div>
          <div className="mt-1.5 font-mono text-xs text-[#7D9B8E]">Personal lifetime kills</div>
        </div>
      </div>

      {/* Filter bar & table */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 border-2 border-[#24473E] bg-[#070B13] p-1 w-fit">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-3.5 py-1.5 font-mono text-xs font-bold uppercase transition-colors whitespace-nowrap cursor-pointer ${
              filterMode === 'all'
                ? 'bg-[#30BA78] text-[#040B08]'
                : 'text-[#9BB5AA] hover:text-[#E9F3EE]'
            }`}
          >
            All Scores ({scores.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('personal')}
            className={`px-3.5 py-1.5 font-mono text-xs font-bold uppercase transition-colors whitespace-nowrap cursor-pointer ${
              filterMode === 'personal'
                ? 'bg-[#30BA78] text-[#040B08]'
                : 'text-[#9BB5AA] hover:text-[#E9F3EE]'
            }`}
          >
            My Runs ({personalScores.length})
          </button>
        </div>

        <div className="font-mono text-xs text-[#7D9B8E]">
          Click column headers to sort rankings
        </div>
      </div>

      <div className="retro-panel mt-3 overflow-x-auto">
        {visibleScores.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-[#C2D6CD]">
              No personal runs recorded yet. Launch a sortie to enter the scoreboard.
            </p>
            <button
              type="button"
              onClick={onPlayNow}
              className="retro-btn-primary mt-4 px-5 py-2.5 font-mono text-xs font-extrabold uppercase tracking-wider cursor-pointer"
            >
              Start Game
            </button>
          </div>
        ) : (
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-2 border-[#24473E] bg-[#060911] font-mono text-xs font-bold text-[#FFD700]">
                <th className="px-4 py-3.5 w-14">Rank</th>
                <th className="px-4 py-3.5">Pilot</th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort('score')}
                    className="hover:text-[#E9F3EE] whitespace-nowrap cursor-pointer"
                  >
                    Score{renderSortIcon('score')}
                  </button>
                </th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort('wave')}
                    className="hover:text-[#E9F3EE] whitespace-nowrap cursor-pointer"
                  >
                    Wave{renderSortIcon('wave')}
                  </button>
                </th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort('accuracy')}
                    className="hover:text-[#E9F3EE] whitespace-nowrap cursor-pointer"
                  >
                    Accuracy{renderSortIcon('accuracy')}
                  </button>
                </th>
                <th className="px-4 py-3.5">Max Combo</th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort('longhornsDefeated')}
                    className="hover:text-[#E9F3EE] whitespace-nowrap cursor-pointer"
                  >
                    Longhorns{renderSortIcon('longhornsDefeated')}
                  </button>
                </th>
                <th className="px-4 py-3.5 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#162924]">
              {visibleScores.map((entry, idx) => {
                const isHighlight = highlightId !== null && entry.id === highlightId;
                const rankColor =
                  idx === 0
                    ? 'text-[#FFD700] font-bold'
                    : idx === 1
                      ? 'text-[#E2E8F0] font-bold'
                      : idx === 2
                        ? 'text-[#FB923C] font-bold'
                        : 'text-[#8FAEA1]';
                return (
                  <tr
                    key={entry.id}
                    className={
                      isHighlight
                        ? 'bg-[#30BA78]/16'
                        : 'hover:bg-[#111B2B]/80 transition-colors'
                    }
                  >
                    <td className={`px-4 py-3 font-mono tabular-nums ${rankColor}`}>
                      #{idx + 1}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-[#F1F8F4]">
                      {entry.callsign}
                      {entry.isSeeded && (
                        <span className="ml-2 font-sans text-xs font-normal text-[#799488]">
                          · Rival
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold tabular-nums text-[#4ADE80]">
                      {entry.score.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#E9F3EE]">
                      {entry.wave}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#C2D6CD]">
                      {entry.accuracy}%
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#C2D6CD]">
                      x{entry.maxCombo}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#FF6B6B]">
                      {entry.longhornsDefeated}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#799488]">
                      {new Date(entry.dateIso).toLocaleDateString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Personal Lifetime Bug Eliminations by Product */}
      <div className="mt-10">
        <h2 className="font-arcade text-sm text-[#4ADE80]">
          PERSONAL BUG ELIMINATIONS
        </h2>
        <p className="mt-1.5 font-mono text-xs text-[#9BB5AA]">
          Cumulative count across all saved personal runs on this device.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {ENEMY_ORDER.map((type) => {
            const def = ENEMY_CATALOG[type];
            return (
              <div
                key={type}
                className="retro-panel flex flex-col items-center p-3.5 text-center"
              >
                <ProductLogoSvg kind={type} size={38} />
                <div className="mt-2 font-mono text-xs font-bold text-[#E9F3EE]">{def.name}</div>
                <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#FFD700]">
                  {lifetimeKills[type].toLocaleString()}
                </div>
                <div className="font-mono text-[11px] text-[#7D9B8E]">{def.tier}</div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
