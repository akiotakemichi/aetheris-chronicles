import React, { useEffect, useState } from 'react';
import { Backpack, Store, Sword, Trophy } from 'lucide-react';
import {
  buyMarketplaceItem,
  cancelMarketListing,
  createMarketListing,
  fetchGameSnapshot,
  recordCombatOutcome,
  resetLocalProgress,
  restAtCamp,
  toggleEquipItem,
  type GameSnapshot,
} from './lib/gameApi';
import type { Monster } from './types/db';
import { HudHeader } from './components/HudHeader';
import { CombatArena } from './components/CombatArena';
import { InventoryPanel } from './components/InventoryPanel';
import { MarketplacePanel } from './components/MarketplacePanel';
import { LeaderboardPanel } from './components/LeaderboardPanel';

type TabKey = 'combat' | 'inventory' | 'market' | 'leaderboard';

export const App: React.FC = () => {
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [tab, setTab] = useState<TabKey>('combat');

  useEffect(() => {
    void fetchGameSnapshot().then(setSnapshot);
  }, []);

  if (!snapshot) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        Memuat Aetheris Chronicles...
      </div>
    );
  }

  const handleFinishCombat = (monster: Monster, won: boolean, remainingPlayerHp: number) => {
    const res = recordCombatOutcome(monster, won, remainingPlayerHp);
    setSnapshot(res.snapshot);
    return {
      rewardGold: res.rewardGold,
      rewardXp: res.rewardXp,
      leveledUp: res.leveledUp,
      droppedItem: res.droppedItem,
    };
  };

  const handleToggleEquip = (inventoryId: string) => {
    setSnapshot(toggleEquipItem(inventoryId));
  };

  const handleListForSale = (inventoryId: string, price: number) => {
    const res = createMarketListing(inventoryId, price);
    setSnapshot(res.snapshot);
    return { ok: res.ok, error: res.error };
  };

  const handleBuy = async (listingId: string) => {
    const res = await buyMarketplaceItem(listingId, snapshot.profile.id);
    setSnapshot(res.snapshot);
    return { ok: res.result.ok, error: res.result.error };
  };

  const handleCancel = (listingId: string) => {
    setSnapshot(cancelMarketListing(listingId));
  };

  const handleRest = () => {
    setSnapshot(restAtCamp(0));
  };

  const handleReset = () => {
    setSnapshot(resetLocalProgress(snapshot.profile.username));
  };

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'combat', label: 'Arena', icon: <Sword className="h-4 w-4" /> },
    { key: 'inventory', label: `Tas (${snapshot.inventory.length})`, icon: <Backpack className="h-4 w-4" /> },
    {
      key: 'market',
      label: `Market (${snapshot.listings.filter((l) => l.status === 'active').length})`,
      icon: <Store className="h-4 w-4" />,
    },
    { key: 'leaderboard', label: 'Rank', icon: <Trophy className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <HudHeader
        profile={snapshot.profile}
        bonusAtk={snapshot.bonusAtk}
        bonusHp={snapshot.bonusHp}
        mode={snapshot.mode}
        onRest={handleRest}
      />

      <main className="mx-auto max-w-5xl px-3 pb-24 pt-4 sm:px-4 sm:pb-10">
        {/* Desktop / Tablet Navigation Tabs */}
        <nav className="mb-4 hidden grid-cols-4 gap-2 rounded-xl border border-slate-800 bg-slate-900/75 p-1.5 backdrop-blur-md sm:grid">
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`flex h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-all ${
                  active
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-slate-100'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            );
          })}
        </nav>

        {tab === 'combat' && (
          <CombatArena
            profile={snapshot.profile}
            bonusAtk={snapshot.bonusAtk}
            bonusHp={snapshot.bonusHp}
            monsters={snapshot.monsters}
            items={snapshot.items}
            combatLogs={snapshot.combatLogs}
            onFinishCombat={handleFinishCombat}
          />
        )}

        {tab === 'inventory' && (
          <InventoryPanel
            inventory={snapshot.inventory}
            onToggleEquip={handleToggleEquip}
            onListForSale={handleListForSale}
          />
        )}

        {tab === 'market' && (
          <MarketplacePanel
            profile={snapshot.profile}
            listings={snapshot.listings}
            onBuy={handleBuy}
            onCancel={handleCancel}
          />
        )}

        {tab === 'leaderboard' && (
          <LeaderboardPanel
            leaderboard={snapshot.leaderboard}
            currentUserId={snapshot.profile.id}
            onReset={handleReset}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation (min tap target h-11) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-slate-800 bg-slate-950/95 px-2 py-2 backdrop-blur-md sm:hidden">
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`flex h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-semibold transition-all ${
                active ? 'bg-amber-500/20 text-amber-400' : 'text-slate-400'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default App;
