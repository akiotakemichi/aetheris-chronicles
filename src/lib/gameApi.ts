import type {
  BuyRpcResponse,
  CombatLog,
  InventoryItem,
  Item,
  MarketplaceListing,
  Monster,
  Profile,
} from '../types/db';
import { INITIAL_MARKET_LISTINGS, NPC_PROFILES, SEED_ITEMS, SEED_MONSTERS } from './seed';
import { isSupabaseConfigured, supabase } from './supabase';

const STORAGE_KEY = 'aetheris_chronicles_db_v1';

interface LocalDatabase {
  profiles: Profile[];
  items: Item[];
  monsters: Monster[];
  inventory: Omit<InventoryItem, 'item'>[];
  marketplace_listings: Omit<MarketplaceListing, 'item' | 'seller_username'>[];
  combat_logs: Omit<CombatLog, 'monster_name' | 'dropped_item'>[];
  currentUserId: string;
}

const DEFAULT_USER_ID = 'player-1';

export function xpForNextLevel(level: number): number {
  return 50 + (level - 1) * 45;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createInitialDb(username = 'AetherWalker'): LocalDatabase {
  const player: Profile = {
    id: DEFAULT_USER_ID,
    username,
    level: 1,
    xp: 0,
    hp: 100,
    max_hp: 100,
    atk: 15,
    gold: 50,
    updated_at: new Date().toISOString(),
  };

  return {
    profiles: [player, ...NPC_PROFILES.map((p) => ({ ...p }))],
    items: [...SEED_ITEMS],
    monsters: [...SEED_MONSTERS],
    inventory: [
      {
        id: 'inv-start-1',
        user_id: DEFAULT_USER_ID,
        item_id: 'rusty_sword',
        quantity: 1,
        is_equipped: true,
        created_at: new Date().toISOString(),
      },
      {
        id: 'inv-start-2',
        user_id: DEFAULT_USER_ID,
        item_id: 'slime_gel',
        quantity: 2,
        is_equipped: false,
        created_at: new Date().toISOString(),
      },
    ],
    marketplace_listings: INITIAL_MARKET_LISTINGS.map((l) => ({ ...l })),
    combat_logs: [],
    currentUserId: DEFAULT_USER_ID,
  };
}

function loadLocalDb(): LocalDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const db = createInitialDb();
      saveLocalDb(db);
      return db;
    }
    const parsed = JSON.parse(raw) as LocalDatabase;
    if (!parsed.profiles?.length || !parsed.items?.length) {
      const db = createInitialDb();
      saveLocalDb(db);
      return db;
    }
    return parsed;
  } catch {
    const db = createInitialDb();
    saveLocalDb(db);
    return db;
  }
}

function saveLocalDb(db: LocalDatabase): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export interface GameSnapshot {
  mode: 'supabase' | 'local';
  profile: Profile;
  leaderboard: Profile[];
  items: Item[];
  monsters: Monster[];
  inventory: InventoryItem[];
  listings: MarketplaceListing[];
  combatLogs: CombatLog[];
  bonusAtk: number;
  bonusHp: number;
}

function hydrateSnapshot(db: LocalDatabase): GameSnapshot {
  const itemMap = new Map(db.items.map((i) => [i.id, i]));
  const profileMap = new Map(db.profiles.map((p) => [p.id, p]));
  const monsterMap = new Map(db.monsters.map((m) => [m.id, m]));

  const profile = profileMap.get(db.currentUserId) ?? db.profiles[0];

  const inventory: InventoryItem[] = db.inventory
    .filter((inv) => inv.user_id === profile.id)
    .map((inv) => ({ ...inv, item: itemMap.get(inv.item_id) }));

  let bonusAtk = 0;
  let bonusHp = 0;
  for (const inv of inventory) {
    if (inv.is_equipped && inv.item) {
      bonusAtk += inv.item.atk_bonus;
      bonusHp += inv.item.hp_bonus;
    }
  }

  const listings: MarketplaceListing[] = db.marketplace_listings
    .filter((l) => l.status === 'active' || l.seller_id === profile.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((l) => ({
      ...l,
      item: itemMap.get(l.item_id),
      seller_username: profileMap.get(l.seller_id)?.username ?? 'Unknown',
    }));

  const combatLogs: CombatLog[] = db.combat_logs
    .filter((c) => c.user_id === profile.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 25)
    .map((c) => ({
      ...c,
      monster_name: monsterMap.get(c.monster_id)?.name ?? c.monster_id,
      dropped_item: c.dropped_item_id ? itemMap.get(c.dropped_item_id) ?? null : null,
    }));

  const leaderboard = [...db.profiles].sort((a, b) => b.level - a.level || b.gold - a.gold);

  return {
    mode: isSupabaseConfigured ? 'supabase' : 'local',
    profile,
    leaderboard,
    items: db.items,
    monsters: db.monsters,
    inventory,
    listings,
    combatLogs,
    bonusAtk,
    bonusHp,
  };
}

export async function fetchGameSnapshot(): Promise<GameSnapshot> {
  if (isSupabaseConfigured && supabase) {
    try {
      const [{ data: items }, { data: monsters }, { data: profiles }, { data: listings }] =
        await Promise.all([
          supabase.from('items').select('*'),
          supabase.from('monsters').select('*'),
          supabase.from('profiles').select('*').order('level', { ascending: false }),
          supabase.from('marketplace_listings').select('*').order('created_at', { ascending: false }),
        ]);

      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;

      if (userId && items && monsters && profiles) {
        const [{ data: inventory }, { data: combatLogs }] = await Promise.all([
          supabase.from('inventory').select('*').eq('user_id', userId),
          supabase
            .from('combat_logs')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(25),
        ]);

        const currentProfile = profiles.find((p) => p.id === userId) as Profile | undefined;
        if (currentProfile) {
          return hydrateSnapshot({
            profiles: profiles as Profile[],
            items: items as Item[],
            monsters: monsters as Monster[],
            inventory: (inventory ?? []) as Omit<InventoryItem, 'item'>[],
            marketplace_listings: (listings ?? []) as Omit<
              MarketplaceListing,
              'item' | 'seller_username'
            >[],
            combat_logs: (combatLogs ?? []) as Omit<CombatLog, 'monster_name' | 'dropped_item'>[],
            currentUserId: userId,
          });
        }
      }
    } catch {
      // Fallback to local engine if Supabase session or tables are unavailable
    }
  }

  return hydrateSnapshot(loadLocalDb());
}

/**
 * Atomic RPC mirror: public.buy_marketplace_item(p_listing_id, p_buyer_id)
 */
export async function buyMarketplaceItem(
  listingId: string,
  buyerId: string
): Promise<{ result: BuyRpcResponse; snapshot: GameSnapshot }> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc('buy_marketplace_item', {
        p_listing_id: listingId,
        p_buyer_id: buyerId,
      });
      if (!error && data) {
        const snapshot = await fetchGameSnapshot();
        return { result: data as BuyRpcResponse, snapshot };
      }
    } catch {
      // Fall through to local atomic execution
    }
  }

  const db = loadLocalDb();
  const listing = db.marketplace_listings.find(
    (l) => l.id === listingId && l.status === 'active'
  );
  if (!listing) {
    return {
      result: { ok: false, error: 'Listing tidak ditemukan atau sudah terjual.' },
      snapshot: hydrateSnapshot(db),
    };
  }
  if (listing.seller_id === buyerId) {
    return {
      result: { ok: false, error: 'Tidak bisa membeli barang sendiri.' },
      snapshot: hydrateSnapshot(db),
    };
  }
  const buyer = db.profiles.find((p) => p.id === buyerId);
  const seller = db.profiles.find((p) => p.id === listing.seller_id);
  if (!buyer || buyer.gold < listing.price) {
    return {
      result: { ok: false, error: 'Gold tidak cukup.' },
      snapshot: hydrateSnapshot(db),
    };
  }

  // Atomic state transfer
  buyer.gold -= listing.price;
  buyer.updated_at = new Date().toISOString();
  if (seller) {
    seller.gold += listing.price;
    seller.updated_at = new Date().toISOString();
  }

  db.inventory.push({
    id: uid('inv'),
    user_id: buyerId,
    item_id: listing.item_id,
    quantity: listing.quantity,
    is_equipped: false,
    created_at: new Date().toISOString(),
  });

  listing.status = 'sold';
  saveLocalDb(db);

  return {
    result: {
      ok: true,
      item_id: listing.item_id,
      quantity: listing.quantity,
      price: listing.price,
    },
    snapshot: hydrateSnapshot(db),
  };
}

export function createMarketListing(
  inventoryId: string,
  price: number
): { ok: boolean; error?: string; snapshot: GameSnapshot } {
  const db = loadLocalDb();
  const invIdx = db.inventory.findIndex(
    (i) => i.id === inventoryId && i.user_id === db.currentUserId
  );
  if (invIdx === -1) {
    return { ok: false, error: 'Item tidak ditemukan di tas.', snapshot: hydrateSnapshot(db) };
  }
  const inv = db.inventory[invIdx];
  if (inv.is_equipped) {
    return {
      ok: false,
      error: 'Lepas item terlebih dahulu sebelum menjual.',
      snapshot: hydrateSnapshot(db),
    };
  }
  if (!Number.isFinite(price) || price <= 0) {
    return { ok: false, error: 'Harga harus lebih dari 0 Gold.', snapshot: hydrateSnapshot(db) };
  }

  db.marketplace_listings.push({
    id: uid('mkt'),
    seller_id: db.currentUserId,
    item_id: inv.item_id,
    quantity: 1,
    price: Math.floor(price),
    status: 'active',
    created_at: new Date().toISOString(),
  });

  if (inv.quantity > 1) {
    inv.quantity -= 1;
  } else {
    db.inventory.splice(invIdx, 1);
  }

  saveLocalDb(db);
  return { ok: true, snapshot: hydrateSnapshot(db) };
}

export function cancelMarketListing(listingId: string): GameSnapshot {
  const db = loadLocalDb();
  const listing = db.marketplace_listings.find(
    (l) => l.id === listingId && l.seller_id === db.currentUserId && l.status === 'active'
  );
  if (listing) {
    listing.status = 'cancelled';
    const existing = db.inventory.find(
      (i) => i.user_id === db.currentUserId && i.item_id === listing.item_id && !i.is_equipped
    );
    if (existing) {
      existing.quantity += listing.quantity;
    } else {
      db.inventory.push({
        id: uid('inv'),
        user_id: db.currentUserId,
        item_id: listing.item_id,
        quantity: listing.quantity,
        is_equipped: false,
        created_at: new Date().toISOString(),
      });
    }
    saveLocalDb(db);
  }
  return hydrateSnapshot(db);
}

export function toggleEquipItem(inventoryId: string): GameSnapshot {
  const db = loadLocalDb();
  const itemMap = new Map(db.items.map((i) => [i.id, i]));
  const target = db.inventory.find(
    (i) => i.id === inventoryId && i.user_id === db.currentUserId
  );
  if (!target) return hydrateSnapshot(db);
  const targetMeta = itemMap.get(target.item_id);
  if (!targetMeta || targetMeta.type === 'material') return hydrateSnapshot(db);

  if (target.is_equipped) {
    target.is_equipped = false;
  } else {
    // Unequip other items of the same slot (weapon / armor)
    for (const inv of db.inventory) {
      if (inv.user_id !== db.currentUserId) continue;
      const meta = itemMap.get(inv.item_id);
      if (meta && meta.type === targetMeta.type) {
        inv.is_equipped = false;
      }
    }
    target.is_equipped = true;
  }

  saveLocalDb(db);
  return hydrateSnapshot(db);
}

export function recordCombatOutcome(
  monster: Monster,
  won: boolean,
  remainingPlayerHp: number
): {
  snapshot: GameSnapshot;
  rewardGold: number;
  rewardXp: number;
  leveledUp: boolean;
  droppedItem: Item | null;
} {
  const db = loadLocalDb();
  const player = db.profiles.find((p) => p.id === db.currentUserId)!;
  const itemMap = new Map(db.items.map((i) => [i.id, i]));

  let bonusHp = 0;
  for (const inv of db.inventory) {
    if (inv.user_id === player.id && inv.is_equipped) {
      bonusHp += itemMap.get(inv.item_id)?.hp_bonus ?? 0;
    }
  }
  const effectiveMaxHp = player.max_hp + bonusHp;

  let rewardGold = 0;
  let rewardXp = 0;
  let leveledUp = false;
  let droppedItem: Item | null = null;

  if (won) {
    rewardGold =
      monster.gold_min + Math.floor(Math.random() * (monster.gold_max - monster.gold_min + 1));
    rewardXp = monster.xp_reward;
    player.gold += rewardGold;
    player.xp += rewardXp;

    while (player.xp >= xpForNextLevel(player.level)) {
      player.xp -= xpForNextLevel(player.level);
      player.level += 1;
      player.max_hp += 20;
      player.atk += 5;
      leveledUp = true;
    }

    player.hp = leveledUp
      ? player.max_hp + bonusHp
      : Math.max(1, Math.min(effectiveMaxHp, Math.round(remainingPlayerHp)));

    // Roll drop table
    for (const drop of monster.drop_table) {
      if (Math.random() <= drop.chance) {
        droppedItem = itemMap.get(drop.item_id) ?? null;
        if (droppedItem) {
          if (droppedItem.type === 'material') {
            const stack = db.inventory.find(
              (i) => i.user_id === player.id && i.item_id === droppedItem!.id
            );
            if (stack) {
              stack.quantity += 1;
            } else {
              db.inventory.push({
                id: uid('inv'),
                user_id: player.id,
                item_id: droppedItem.id,
                quantity: 1,
                is_equipped: false,
                created_at: new Date().toISOString(),
              });
            }
          } else {
            db.inventory.push({
              id: uid('inv'),
              user_id: player.id,
              item_id: droppedItem.id,
              quantity: 1,
              is_equipped: false,
              created_at: new Date().toISOString(),
            });
          }
          break; // 1 drop per combat log row matches schema dropped_item_id
        }
      }
    }
  } else {
    player.hp = Math.max(1, Math.round(effectiveMaxHp * 0.4));
  }

  player.updated_at = new Date().toISOString();

  db.combat_logs.push({
    id: uid('log'),
    user_id: player.id,
    monster_id: monster.id,
    result: won ? 'win' : 'lose',
    reward_gold: rewardGold,
    dropped_item_id: droppedItem?.id ?? null,
    created_at: new Date().toISOString(),
  });

  saveLocalDb(db);
  return {
    snapshot: hydrateSnapshot(db),
    rewardGold,
    rewardXp,
    leveledUp,
    droppedItem,
  };
}

export function restAtCamp(costGold = 0): GameSnapshot {
  const db = loadLocalDb();
  const player = db.profiles.find((p) => p.id === db.currentUserId)!;
  const itemMap = new Map(db.items.map((i) => [i.id, i]));
  let bonusHp = 0;
  for (const inv of db.inventory) {
    if (inv.user_id === player.id && inv.is_equipped) {
      bonusHp += itemMap.get(inv.item_id)?.hp_bonus ?? 0;
    }
  }
  if (player.gold >= costGold) {
    player.gold -= costGold;
    player.hp = player.max_hp + bonusHp;
    player.updated_at = new Date().toISOString();
    saveLocalDb(db);
  }
  return hydrateSnapshot(db);
}

export function resetLocalProgress(username?: string): GameSnapshot {
  const db = createInitialDb(username || 'AetherWalker');
  saveLocalDb(db);
  return hydrateSnapshot(db);
}
