import React, { useState } from 'react';
import { Coins, Lock, Store, User, XCircle } from 'lucide-react';
import type { ItemRarity, MarketplaceListing, Profile } from '../types/db';
import { RARITY_CLASSES, RARITY_LABELS } from '../types/db';
import { ItemIcon } from './ItemIcon';

interface MarketplacePanelProps {
  profile: Profile;
  listings: MarketplaceListing[];
  onBuy: (listingId: string) => Promise<{ ok: boolean; error?: string }>;
  onCancel: (listingId: string) => void;
}

export const MarketplacePanel: React.FC<MarketplacePanelProps> = ({
  profile,
  listings,
  onBuy,
  onCancel,
}) => {
  const [rarityFilter, setRarityFilter] = useState<ItemRarity | 'all'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const visibleListings = listings.filter((l) => {
    if (l.status !== 'active') return false;
    if (rarityFilter !== 'all' && l.item?.rarity !== rarityFilter) return false;
    return true;
  });

  const handleBuy = async (listing: MarketplaceListing) => {
    setBusyId(listing.id);
    setToast(null);
    const res = await onBuy(listing.id);
    setBusyId(null);
    if (res.ok) {
      setToast({
        type: 'ok',
        msg: `Berhasil membeli ${listing.item?.name ?? listing.item_id} seharga ${listing.price} Gold!`,
      });
    } else {
      setToast({
        type: 'err',
        msg: res.error ?? 'Transaksi gagal.',
      });
    }
  };

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 shadow-lg backdrop-blur-md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-100">
            <Store className="h-5 w-5 text-amber-400" />
            Marketplace Antar Pemain
          </h2>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
            <Lock className="h-3 w-3 text-emerald-400" />
            Menggunakan transaksi atomik{' '}
            <code className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[10px] text-emerald-300">
              buy_marketplace_item
            </code>
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'common', 'rare', 'epic', 'legendary'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRarityFilter(r)}
              className={`h-9 rounded-lg border px-2.5 text-xs font-medium capitalize transition-all ${
                rarityFilter === r
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-300'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
              }`}
            >
              {r === 'all' ? 'Semua' : r}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div
          className={`mb-3 rounded-lg border px-3 py-2 text-xs font-medium ${
            toast.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {visibleListings.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">
          Tidak ada listing aktif untuk filter ini.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleListings.map((l) => {
            const item = l.item;
            if (!item) return null;
            const isOwn = l.seller_id === profile.id;
            const canAfford = profile.gold >= l.price;

            return (
              <div
                key={l.id}
                className={`flex flex-col justify-between rounded-xl border p-3.5 ${RARITY_CLASSES[item.rarity]}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-current/25 bg-slate-950/60">
                        <ItemIcon iconKey={item.icon_key} className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-100">{item.name}</h3>
                        <p className="text-[11px] uppercase tracking-wider opacity-80">
                          {RARITY_LABELS[item.rarity]} · x{l.quantity}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    {item.atk_bonus > 0 && (
                      <span className="rounded bg-slate-950/60 px-2 py-0.5 text-amber-300">
                        +{item.atk_bonus} ATK
                      </span>
                    )}
                    {item.hp_bonus > 0 && (
                      <span className="rounded bg-slate-950/60 px-2 py-0.5 text-rose-300">
                        +{item.hp_bonus} HP
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded bg-slate-950/60 px-2 py-0.5 text-slate-300">
                      <User className="h-3 w-3" /> {isOwn ? 'Anda' : l.seller_username}
                    </span>
                  </div>
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-sm font-bold text-amber-400">
                    <Coins className="h-4 w-4" />
                    <span>{l.price.toLocaleString('id-ID')}</span>
                  </div>

                  {isOwn ? (
                    <button
                      type="button"
                      onClick={() => onCancel(l.id)}
                      className="flex h-11 items-center justify-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Batalkan
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === l.id || !canAfford}
                      onClick={() => handleBuy(l)}
                      className={`h-11 min-w-[96px] rounded-lg px-4 text-xs font-semibold transition-all ${
                        canAfford
                          ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 active:scale-95'
                          : 'cursor-not-allowed border border-slate-700 bg-slate-900/70 text-slate-500'
                      }`}
                    >
                      {busyId === l.id ? 'Memproses...' : canAfford ? 'Beli' : 'Gold Kurang'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
