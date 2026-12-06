import React from 'react';
import { ENEMY_CATALOG, ENEMY_ORDER } from '../game/catalog';
import { GameLogo } from './GameLogo';
import { ProductLogoSvg } from './ProductLogoSvg';

interface BugDossierViewProps {
  onPlayNow: () => void;
}

export const BugDossierView: React.FC<BugDossierViewProps> = ({ onPlayNow }) => {
  const scouts = ENEMY_ORDER.filter((t) => ENEMY_CATALOG[t].tier === 'Scout');
  const heavies = ENEMY_ORDER.filter((t) => ENEMY_CATALOG[t].tier === 'Heavy');
  const boss = ENEMY_CATALOG.longhorn;

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-arcade text-lg sm:text-xl leading-snug text-[#FFD700] drop-shadow-[3px_3px_0_#020306] text-balance">
            STARFIGHTER &amp; BUG DOSSIER
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#9BB5AA]">
            Know every threat before entering the cluster. Scouts break easily, heavy platform products pack shields and tracking fire, and Longhorn is the apex dreadnought.
          </p>
        </div>

        <button
          type="button"
          onClick={onPlayNow}
          className="retro-btn-primary px-5 py-2.5 font-mono text-xs font-extrabold uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
        >
          Play Now
        </button>
      </div>

      {/* Player Ship Spotlight with Retro Crest */}
      <div className="retro-panel mt-8 p-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <GameLogo variant="spotlight" className="shrink-0" />
          <div className="flex-1">
            <div className="font-mono text-xs font-bold text-[#90EBCD]">
              Player Craft · SUSE-Inspired Chameleon Interceptor
            </div>
            <h2 className="mt-1.5 font-arcade text-sm sm:text-base text-[#4ADE80]">
              GEEKO STARFIGHTER
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#C2D6CD]">
              Agile emerald starfighter armed with twin plasma fangs. Catch bright glowing parachute supply pods (Rapid Fire, Shield, and +1 Life) dropped by heavy bugs, or rescue a Longhorn-captured ship to unlock{' '}
              <strong className="text-[#FFD700]">Dual Geeko Twin-Fighter Mode</strong> with quad-cannon salvos.
            </p>
          </div>
        </div>
      </div>

      {/* Tier 1: Scouts */}
      <div className="mt-10">
        <h2 className="font-arcade text-xs sm:text-sm text-[#38BDF8]">
          01. SCOUT BUGS — SMALLEST &amp; EASIEST
        </h2>
        <p className="mt-1.5 text-sm text-[#9BB5AA]">
          Compact front-line swarms. One clean hit clears them from formation.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {scouts.map((type) => {
            const def = ENEMY_CATALOG[type];
            return (
              <div key={type} className="retro-panel flex gap-4 p-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center border-2 border-[#1B342D] bg-[#05080F]">
                  <ProductLogoSvg kind={type} size={42} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-mono text-base font-bold text-[#F1F8F4]">{def.name}</h3>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#FFD700]">
                      {def.formationPoints} / {def.divingPoints} pts
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-[#7D9B8E]">
                    HP: {def.baseHp} · Threat: Low · Tier: {def.tier}
                  </div>
                  <p className="mt-2 text-sm text-[#C2D6CD]">{def.description}</p>
                  <p className="mt-1.5 font-mono text-xs text-[#9BB5AA]">Attack: {def.attackPattern}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tier 2: Heavy Bugs */}
      <div className="mt-10">
        <h2 className="font-arcade text-xs sm:text-sm text-[#4ADE80]">
          02. HEAVY PLATFORM BUGS — DANGEROUS
        </h2>
        <p className="mt-1.5 text-sm text-[#9BB5AA]">
          Multi-hit command units with spread salvos, tracking lasers, and zero-trust shielding.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {heavies.map((type) => {
            const def = ENEMY_CATALOG[type];
            return (
              <div key={type} className="retro-panel flex gap-4 p-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center border-2 border-[#1B342D] bg-[#05080F]">
                  <ProductLogoSvg kind={type} size={44} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-mono text-base font-bold text-[#F1F8F4]">{def.name}</h3>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#FFD700]">
                      {def.formationPoints} / {def.divingPoints} pts
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-[#7D9B8E]">
                    HP: {def.baseHp}
                    {def.baseShield > 0 ? ` + ${def.baseShield} Shield` : ''} · Threat: High
                  </div>
                  <p className="mt-2 text-sm text-[#C2D6CD]">{def.description}</p>
                  <p className="mt-1.5 font-mono text-xs text-[#9BB5AA]">Attack: {def.attackPattern}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tier 3: Longhorn Apex Boss */}
      <div className="mt-10">
        <h2 className="font-arcade text-xs sm:text-sm text-[#FF5555]">
          03. APEX THREAT — LONGHORN (THE WORST)
        </h2>
        <div className="mt-4 border-2 border-[#FF4D4D] bg-[#19090D] p-6 shadow-[4px_4px_0_0_#020306]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center border-2 border-[#FF4D4D]/70 bg-[#05080F]">
              <ProductLogoSvg kind="longhorn" size={62} />
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-arcade text-sm sm:text-base text-[#FFFFFF]">{boss.name}</h3>
                <span className="font-mono text-sm font-bold tabular-nums text-[#FFD700]">
                  {boss.formationPoints.toLocaleString()} – {boss.divingPoints.toLocaleString()}+ pts
                </span>
              </div>
              <div className="mt-1.5 font-mono text-xs text-[#FCA5A5]">
                Commander HP: {boss.baseHp} + {boss.baseShield} Shield · Raid Boss Stage (Every 3rd Stage): 26+ HP
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[#F2DCDC]">
                {boss.description}
              </p>
              <p className="mt-2 font-mono text-xs text-[#FDE68A]">
                Signature Arsenal: {boss.attackPattern}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
