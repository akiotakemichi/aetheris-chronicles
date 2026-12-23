import React, { useState } from 'react';
import { Backpack, CheckCircle2, Coins, Tag } from 'lucide-react';
import type { InventoryItem } from '../types/db';
import { RARITY_CLASSES, RARITY_LABELS } from '../types/db';
import { ItemIcon } from './ItemIcon';

interface InventoryPanelProps {
  inventory: InventoryItem[];
  onToggleEquip: (inventoryId: string) => void;
  onListForSale: (inventoryId: string, price: number) => { ok: boolean; error?: string };
}

export const InventoryPanel: React.FC<InventoryPanelProps> = ({
  inventory,
  onToggleEquip,
  onListForSale,
}) => {
  const [sellingId, setSellingId] = useState<string | null>(null);
  const [priceInput, setPriceInput] = useState<string>('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const handleOpenSell = (inv: InventoryItem) => {
    setSellingId(inv.id);
    setPriceInput(String(inv.item?.base_price ?? 10));
    setFeedback(null);
  };

  const handleConfirmSell = (invId: string) => {
    const parsed = Number(priceInput);
    const res = onListForSale(invId, parsed);
    if (res.ok) {
      setSellingId(null);
      setFeedback({ type: 'ok', msg: 'Item berhasil dipasang di Marketplace!' });
    } else {
      setFeedback({ type: 'err', msg: res.error ?? 'Gagal memasang item.' });
    }
  };

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 shadow-lg backdrop-blur-md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-100">
          <Backpack className="h-5 w-5 text-amber-400" />
          Tas Pemain
        </h2>
        <span className="text-xs text-slate-400">{inventory.length} Slot Terpakai</span>
      </div>

      {feedback && (
        <div
          className={`mb-3 rounded-lg border px-3 py-2 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {inventory.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">
          Tas kosong. Kalahkan monster di Arena atau beli gear di Marketplace.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {inventory.map((inv) => {
            const item = inv.item;
            if (!item) return null;
            const isEquipable = item.type === 'weapon' || item.type === 'armor';
            const isSelling = sellingId === inv.id;

            return (
              <div
                key={inv.id}
                className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all ${RARITY_CLASSES[item.rarity]}`}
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
                          {RARITY_LABELS[item.rarity]} · {item.type}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-md bg-slate-950/70 px-2 py-0.5 text-xs font-semibold text-slate-200">
                      x{inv.quantity}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-200">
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
                    <span className="inline-flex items-center gap-1 rounded bg-slate-950/60 px-2 py-0.5 text-amber-400">
                      <Coins className="h-3 w-3" /> {item.base_price} G
                    </span>
                    {inv.is_equipped && (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> Terpakai
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions (min tap target h-11) */}
                <div className="mt-3 space-y-2">
                  {isSelling ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        value={priceInput}
                        onChange={(e) => setPriceInput(e.target.value)}
                        className="h-11 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                        placeholder="Harga Gold"
                      />
                      <button
                        type="button"
                        onClick={() => handleConfirmSell(inv.id)}
                        className="h-11 shrink-0 rounded-lg bg-amber-500 px-3 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                      >
                        Pasang
                      </button>
                      <button
                        type="button"
                        onClick={() => setSellingId(null)}
                        className="h-11 shrink-0 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs text-slate-300"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      {isEquipable && (
                        <button
                          type="button"
                          onClick={() => onToggleEquip(inv.id)}
                          className={`h-11 flex-1 rounded-lg text-xs font-semibold transition-all ${
                            inv.is_equipped
                              ? 'border border-slate-600 bg-slate-900/90 text-slate-200 hover:bg-slate-800'
                              : 'bg-slate-950/90 text-slate-100 hover:bg-slate-900'
                          }`}
                        >
                          {inv.is_equipped ? 'Lepas' : 'Pakai'}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={inv.is_equipped}
                        onClick={() => handleOpenSell(inv)}
                        className={`flex h-11 items-center justify-center gap-1 rounded-lg px-3 text-xs font-semibold transition-all ${
                          isEquipable ? 'flex-1' : 'w-full'
                        } ${
                          inv.is_equipped
                            ? 'cursor-not-allowed border border-slate-800 bg-slate-950/40 text-slate-500'
                            : 'border border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                        }`}
                      >
                        <Tag className="h-3.5 w-3.5" /> Jual
                      </button>
                    </div>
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
