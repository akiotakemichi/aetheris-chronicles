import React, { useState } from 'react';
import { Coins, History, MapPin, ShieldAlert, Skull, Sparkles, Sword } from 'lucide-react';
import type { CombatLog, Item, Monster, Profile } from '../types/db';
import { RARITY_CLASSES } from '../types/db';
import { ItemIcon } from './ItemIcon';

interface CombatArenaProps {
  profile: Profile;
  bonusAtk: number;
  bonusHp: number;
  monsters: Monster[];
  items: Item[];
  combatLogs: CombatLog[];
  onFinishCombat: (
    monster: Monster,
    won: boolean,
    remainingPlayerHp: number
  ) => {
    rewardGold: number;
    rewardXp: number;
    leveledUp: boolean;
    droppedItem: Item | null;
  };
}

interface FloatingText {
  id: number;
  text: string;
  target: 'player' | 'monster';
  color: string;
}

interface CombatBanner {
  result: 'WIN' | 'LOSE';
  monsterName: string;
  rewardGold: number;
  rewardXp: number;
  leveledUp: boolean;
  droppedItem: Item | null;
}

export const CombatArena: React.FC<CombatArenaProps> = ({
  profile,
  bonusAtk,
  bonusHp,
  monsters,
  items,
  combatLogs,
  onFinishCombat,
}) => {
  const effectiveAtk = profile.atk + bonusAtk;
  const effectiveMaxHp = profile.max_hp + bonusHp;

  const [selectedId, setSelectedId] = useState<string>(monsters[0]?.id ?? '');
  const selectedMonster = monsters.find((m) => m.id === selectedId) ?? monsters[0];

  const [monsterHp, setMonsterHp] = useState<number>(selectedMonster?.hp ?? 0);
  const [arenaPlayerHp, setArenaPlayerHp] = useState<number>(profile.hp);
  const [inBattle, setInBattle] = useState<boolean>(false);
  const [floats, setFloats] = useState<FloatingText[]>([]);
  const [monsterShake, setMonsterShake] = useState<boolean>(false);
  const [playerShake, setPlayerShake] = useState<boolean>(false);
  const [banner, setBanner] = useState<CombatBanner | null>(null);

  const itemMap = new Map(items.map((i) => [i.id, i]));

  const pushFloat = (text: string, target: 'player' | 'monster', color: string) => {
    const id = Date.now() + Math.random();
    setFloats((prev) => [...prev, { id, text, target, color }]);
    window.setTimeout(() => {
      setFloats((prev) => prev.filter((f) => f.id !== id));
    }, 850);
  };

  const handleSelectMonster = (m: Monster) => {
    setSelectedId(m.id);
    setMonsterHp(m.hp);
    setArenaPlayerHp(profile.hp);
    setInBattle(false);
    setBanner(null);
  };

  const handleAttack = () => {
    if (!selectedMonster) return;

    const currentPlayerHp = inBattle ? arenaPlayerHp : profile.hp;
    const currentMonsterHp = inBattle ? monsterHp : selectedMonster.hp;

    if (!inBattle) {
      setInBattle(true);
      setBanner(null);
    }

    // Player strikes monster with slight variance + critical chance
    const isCrit = Math.random() < 0.18;
    const variance = 0.88 + Math.random() * 0.24;
    const playerDmg = Math.max(1, Math.round(effectiveAtk * variance * (isCrit ? 1.55 : 1)));
    const nextMonsterHp = Math.max(0, currentMonsterHp - playerDmg);

    setMonsterHp(nextMonsterHp);
    setMonsterShake(true);
    window.setTimeout(() => setMonsterShake(false), 360);
    pushFloat(
      isCrit ? `-${playerDmg} CRIT!` : `-${playerDmg}`,
      'monster',
      isCrit ? 'text-amber-300 text-lg font-extrabold' : 'text-rose-300 text-base font-bold'
    );

    if (nextMonsterHp <= 0) {
      const outcome = onFinishCombat(selectedMonster, true, currentPlayerHp);
      setInBattle(false);
      setMonsterHp(selectedMonster.hp);
      setArenaPlayerHp(outcome.leveledUp ? effectiveMaxHp + 20 : currentPlayerHp);
      setBanner({
        result: 'WIN',
        monsterName: selectedMonster.name,
        rewardGold: outcome.rewardGold,
        rewardXp: outcome.rewardXp,
        leveledUp: outcome.leveledUp,
        droppedItem: outcome.droppedItem,
      });
      return;
    }

    // Monster counter-attacks
    const mVar = 0.85 + Math.random() * 0.3;
    const monsterDmg = Math.max(1, Math.round(selectedMonster.atk * mVar));
    const nextPlayerHp = Math.max(0, currentPlayerHp - monsterDmg);

    setArenaPlayerHp(nextPlayerHp);
    setPlayerShake(true);
    window.setTimeout(() => setPlayerShake(false), 360);
    pushFloat(`-${monsterDmg}`, 'player', 'text-rose-500 text-base font-bold');

    if (nextPlayerHp <= 0) {
      onFinishCombat(selectedMonster, false, 0);
      setInBattle(false);
      setMonsterHp(selectedMonster.hp);
      setArenaPlayerHp(Math.max(1, Math.round(effectiveMaxHp * 0.4)));
      setBanner({
        result: 'LOSE',
        monsterName: selectedMonster.name,
        rewardGold: 0,
        rewardXp: 0,
        leveledUp: false,
        droppedItem: null,
      });
    }
  };

  const displayPlayerHp = inBattle ? arenaPlayerHp : profile.hp;
  const displayMonsterHp = inBattle ? monsterHp : selectedMonster?.hp ?? 1;
  const playerHpPct = Math.max(0, Math.min(100, (displayPlayerHp / effectiveMaxHp) * 100));
  const monsterHpPct = selectedMonster
    ? Math.max(0, Math.min(100, (displayMonsterHp / selectedMonster.hp) * 100))
    : 0;

  return (
    <div className="space-y-4">
      {/* Monster Selection */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 shadow-lg backdrop-blur-md">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">Pilih Target Monster</h2>
          <span className="text-xs text-slate-400">5 Zone Bosses & Mobs</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {monsters.map((m) => {
            const active = selectedMonster?.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelectMonster(m)}
                className={`flex min-h-[76px] flex-col items-start justify-between rounded-xl border p-3 text-left transition-all ${
                  active
                    ? 'border-amber-400/70 bg-amber-500/15 shadow-md'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="w-full">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-sm font-semibold text-slate-100">{m.name}</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">{m.zone}</span>
                  </div>
                </div>
                <div className="mt-2 flex w-full items-center justify-between text-[11px]">
                  <span className="text-rose-400">HP {m.hp}</span>
                  <span className="text-amber-400">ATK {m.atk}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Arena */}
      {selectedMonster && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 shadow-lg backdrop-blur-md">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Player Card */}
            <div
              className={`relative rounded-xl border border-slate-800 bg-slate-950/70 p-4 ${
                playerShake ? 'animate-shake border-rose-500/70' : ''
              }`}
            >
              {floats
                .filter((f) => f.target === 'player')
                .map((f) => (
                  <span
                    key={f.id}
                    className={`animate-float-up pointer-events-none absolute left-1/2 top-4 z-10 ${f.color}`}
                  >
                    {f.text}
                  </span>
                ))}
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium uppercase tracking-wider text-sky-400">
                    Petualang
                  </span>
                  <h3 className="text-lg font-bold text-slate-100">{profile.username}</h3>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-amber-400">
                  ATK {effectiveAtk}
                </div>
              </div>
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-400">HP Anda</span>
                  <span className="font-semibold text-slate-200">
                    {displayPlayerHp} / {effectiveMaxHp}
                  </span>
                </div>
                <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-rose-500 transition-all duration-300"
                    style={{ width: `${playerHpPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Monster Card */}
            <div
              className={`relative rounded-xl border border-slate-800 bg-slate-950/70 p-4 ${
                monsterShake ? 'animate-shake border-amber-400/70' : ''
              }`}
            >
              {floats
                .filter((f) => f.target === 'monster')
                .map((f) => (
                  <span
                    key={f.id}
                    className={`animate-float-up pointer-events-none absolute left-1/2 top-4 z-10 ${f.color}`}
                  >
                    {f.text}
                  </span>
                ))}
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium uppercase tracking-wider text-rose-400">
                    {selectedMonster.zone}
                  </span>
                  <h3 className="flex items-center gap-1.5 text-lg font-bold text-slate-100">
                    <Skull className="h-4 w-4 text-rose-400" />
                    {selectedMonster.name}
                  </h3>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-rose-400">
                  ATK {selectedMonster.atk}
                </div>
              </div>
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-400">HP Monster</span>
                  <span className="font-semibold text-slate-200">
                    {displayMonsterHp} / {selectedMonster.hp}
                  </span>
                </div>
                <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-rose-500 transition-all duration-300"
                    style={{ width: `${monsterHpPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Drop table preview */}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400">Potensi Drop:</span>
            {selectedMonster.drop_table.map((d) => {
              const item = itemMap.get(d.item_id);
              if (!item) return null;
              return (
                <span
                  key={d.item_id}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-medium ${RARITY_CLASSES[item.rarity]}`}
                >
                  <ItemIcon iconKey={item.icon_key} className="h-3.5 w-3.5" />
                  {item.name} ({Math.round(d.chance * 100)}%)
                </span>
              );
            })}
            <span className="ml-auto inline-flex items-center gap-1 text-amber-400">
              <Coins className="h-3.5 w-3.5" />
              {selectedMonster.gold_min}–{selectedMonster.gold_max} G
            </span>
          </div>

          {/* Primary Action Button (min tap target h-11) */}
          <div className="mt-4">
            <button
              type="button"
              onClick={handleAttack}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 text-base font-semibold text-slate-950 shadow-lg transition-all hover:bg-amber-400 active:scale-[0.99]"
            >
              <Sword className="h-5 w-5" />
              {inBattle ? `Serang ${selectedMonster.name}!` : `Mulai Duel vs ${selectedMonster.name}`}
            </button>
          </div>

          {/* Combat Outcome Banner */}
          {banner && (
            <div
              className={`mt-4 rounded-xl border p-4 ${
                banner.result === 'WIN'
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-rose-500/40 bg-rose-500/10'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {banner.result === 'WIN' ? (
                    <Sparkles className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <ShieldAlert className="h-5 w-5 text-rose-400" />
                  )}
                  <span
                    className={`text-lg font-extrabold tracking-wide ${
                      banner.result === 'WIN' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {banner.result}
                  </span>
                  <span className="text-sm text-slate-200">
                    {banner.result === 'WIN'
                      ? `mengalahkan ${banner.monsterName}!`
                      : `tumbang oleh ${banner.monsterName}. HP dipulihkan ke 40%.`}
                  </span>
                </div>
                {banner.leveledUp && (
                  <span className="rounded-md border border-sky-400/50 bg-sky-500/20 px-2 py-0.5 text-xs font-bold text-sky-300">
                    LEVEL UP! +20 Max HP, +5 ATK
                  </span>
                )}
              </div>

              {banner.result === 'WIN' && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-md border border-amber-400/40 bg-amber-500/10 px-2 py-1 font-semibold text-amber-400">
                    +{banner.rewardGold} Gold
                  </span>
                  <span className="rounded-md border border-sky-500/40 bg-sky-500/10 px-2 py-1 font-semibold text-sky-400">
                    +{banner.rewardXp} XP
                  </span>
                  {banner.droppedItem ? (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-semibold ${RARITY_CLASSES[banner.droppedItem.rarity]}`}
                    >
                      <ItemIcon iconKey={banner.droppedItem.icon_key} className="h-3.5 w-3.5" />
                      DROP: {banner.droppedItem.name}
                    </span>
                  ) : (
                    <span className="text-slate-400">Tidak ada item yang jatuh.</span>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Recent Combat Logs */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 shadow-lg backdrop-blur-md">
        <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
          <History className="h-4 w-4 text-slate-400" />
          Riwayat Pertarungan
        </h3>
        {combatLogs.length === 0 ? (
          <p className="text-xs text-slate-400">Belum ada pertarungan. Mulai duel untuk mengisi log.</p>
        ) : (
          <div className="space-y-2">
            {combatLogs.slice(0, 8).map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 font-bold uppercase ${
                      log.result === 'win'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {log.result}
                  </span>
                  <span className="font-medium text-slate-200">{log.monster_name}</span>
                </div>
                <div className="flex items-center gap-2">
                  {log.reward_gold > 0 && (
                    <span className="font-semibold text-amber-400">+{log.reward_gold} G</span>
                  )}
                  {log.dropped_item && (
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 ${RARITY_CLASSES[log.dropped_item.rarity]}`}
                    >
                      <ItemIcon iconKey={log.dropped_item.icon_key} className="h-3 w-3" />
                      {log.dropped_item.name}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
