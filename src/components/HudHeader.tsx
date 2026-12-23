import React from 'react';
import { Coins, Database, Heart, Shield, Sword, Sparkles } from 'lucide-react';
import type { Profile } from '../types/db';
import { xpForNextLevel } from '../lib/gameApi';

interface HudHeaderProps {
  profile: Profile;
  bonusAtk: number;
  bonusHp: number;
  mode: 'supabase' | 'local';
  onRest: () => void;
}

export const HudHeader: React.FC<HudHeaderProps> = ({
  profile,
  bonusAtk,
  bonusHp,
  mode,
  onRest,
}) => {
  const effectiveMaxHp = profile.max_hp + bonusHp;
  const effectiveAtk = profile.atk + bonusAtk;
  const hpPct = Math.max(0, Math.min(100, (profile.hp / effectiveMaxHp) * 100));
  const nextXp = xpForNextLevel(profile.level);
  const xpPct = Math.max(0, Math.min(100, (profile.xp / nextXp) * 100));
  const needsHeal = profile.hp < effectiveMaxHp;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto max-w-5xl px-3 py-3 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-400">
              <Sword className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-wide text-slate-100 sm:text-base">
                  {profile.username}
                </h1>
                <span className="rounded-md border border-sky-500/40 bg-sky-500/10 px-1.5 py-0.5 text-xs font-semibold text-sky-400">
                  Lv. {profile.level}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Database className="h-3 w-3" />
                <span>{mode === 'supabase' ? 'Supabase Connected' : 'Local Demo DB (Schema Identik)'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/75 px-3 py-1.5 text-sm font-semibold text-amber-400">
              <Coins className="h-4 w-4" />
              <span>{profile.gold.toLocaleString('id-ID')}</span>
            </div>
            <button
              type="button"
              onClick={onRest}
              disabled={!needsHeal}
              className={`h-11 rounded-lg px-3 text-xs font-semibold transition-all ${
                needsHeal
                  ? 'border border-rose-500/40 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 active:scale-95'
                  : 'cursor-not-allowed border border-slate-800 bg-slate-900/40 text-slate-500'
              }`}
              title="Pulihkan HP penuh"
            >
              Istirahat
            </button>
          </div>
        </div>

        {/* Stat Bars */}
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center">
          {/* HP Bar */}
          <div className="sm:col-span-5">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 font-medium text-rose-400">
                <Heart className="h-3.5 w-3.5" /> HP
              </span>
              <span className="text-slate-300">
                {profile.hp} / {effectiveMaxHp}
                {bonusHp > 0 && <span className="ml-1 text-emerald-400">(+{bonusHp})</span>}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-rose-500 transition-all duration-300"
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          {/* XP Bar */}
          <div className="sm:col-span-5">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 font-medium text-sky-400">
                <Sparkles className="h-3.5 w-3.5" /> XP
              </span>
              <span className="text-slate-300">
                {profile.xp} / {nextXp}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-sky-400 transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>

          {/* Effective ATK */}
          <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/75 px-3 py-1.5 text-xs sm:col-span-2 sm:justify-center sm:gap-1.5">
            <span className="flex items-center gap-1 text-slate-400">
              <Shield className="h-3.5 w-3.5 text-amber-400" /> ATK
            </span>
            <span className="font-bold text-slate-100">
              {effectiveAtk}
              {bonusAtk > 0 && <span className="ml-1 font-normal text-amber-400">(+{bonusAtk})</span>}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
