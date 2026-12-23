import React from 'react';
import { Coins, RotateCcw, ShieldCheck, Trophy } from 'lucide-react';
import type { Profile } from '../types/db';

interface LeaderboardPanelProps {
  leaderboard: Profile[];
  currentUserId: string;
  onReset: () => void;
}

export const LeaderboardPanel: React.FC<LeaderboardPanelProps> = ({
  leaderboard,
  currentUserId,
  onReset,
}) => {
  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 shadow-lg backdrop-blur-md">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-100">
            <Trophy className="h-5 w-5 text-amber-400" />
            Peringkat Petualang
          </h2>
          <button
            type="button"
            onClick={onReset}
            className="flex h-10 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/70 px-3 text-xs font-medium text-slate-300 hover:border-rose-500/40 hover:text-rose-300"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo DB
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Username</th>
                <th className="py-2 pr-3">Level</th>
                <th className="py-2 pr-3">ATK</th>
                <th className="py-2 text-right">Gold</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {leaderboard.map((p, idx) => {
                const isMe = p.id === currentUserId;
                return (
                  <tr
                    key={p.id}
                    className={isMe ? 'bg-amber-500/10 font-semibold text-amber-100' : 'text-slate-200'}
                  >
                    <td className="py-2.5 pr-3 text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 pr-3">
                      {p.username}{' '}
                      {isMe && (
                        <span className="ml-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                          Anda
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-sky-400">Lv. {p.level}</td>
                    <td className="py-2.5 pr-3">{p.atk}</td>
                    <td className="py-2.5 text-right text-amber-400">
                      <span className="inline-flex items-center gap-1">
                        <Coins className="h-3.5 w-3.5" /> {p.gold.toLocaleString('id-ID')}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 shadow-lg backdrop-blur-md">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-100">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          Skema Database & RLS Aktif
        </h3>
        <div className="grid grid-cols-1 gap-2 text-xs text-slate-300 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <p className="font-semibold text-slate-100">6 Tabel PostgreSQL</p>
            <p className="mt-1 text-slate-400">
              profiles, items (10), monsters (5), inventory, marketplace_listings, combat_logs
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <p className="font-semibold text-slate-100">Keamanan & Atomic RPC</p>
            <p className="mt-1 text-slate-400">
              RLS aktif di semua tabel. Pembelian marketplace memakai{' '}
              <code className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[11px] text-emerald-300">
                buy_marketplace_item
              </code>{' '}
              (row lock).
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
