export type ItemType = 'weapon' | 'armor' | 'material';
export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type ListingStatus = 'active' | 'sold' | 'cancelled';
export type CombatResultType = 'win' | 'lose';

export interface Profile {
  id: string;
  username: string;
  level: number;
  xp: number;
  hp: number;
  max_hp: number;
  atk: number;
  gold: number;
  updated_at: string;
}

export interface Item {
  id: string;
  name: string;
  type: ItemType;
  rarity: ItemRarity;
  atk_bonus: number;
  hp_bonus: number;
  base_price: number;
  icon_key: string;
}

export interface DropTableEntry {
  item_id: string;
  chance: number;
}

export interface Monster {
  id: string;
  name: string;
  zone: string;
  hp: number;
  atk: number;
  xp_reward: number;
  gold_min: number;
  gold_max: number;
  drop_table: DropTableEntry[];
}

export interface InventoryItem {
  id: string;
  user_id: string;
  item_id: string;
  quantity: number;
  is_equipped: boolean;
  created_at: string;
  item?: Item;
}

export interface MarketplaceListing {
  id: string;
  seller_id: string;
  seller_username?: string;
  item_id: string;
  quantity: number;
  price: number;
  status: ListingStatus;
  created_at: string;
  item?: Item;
}

export interface CombatLog {
  id: string;
  user_id: string;
  monster_id: string;
  monster_name?: string;
  result: CombatResultType;
  reward_gold: number;
  dropped_item_id: string | null;
  dropped_item?: Item | null;
  created_at: string;
}

export interface BuyRpcResponse {
  ok: boolean;
  error?: string;
  item_id?: string;
  quantity?: number;
  price?: number;
}

export const RARITY_CLASSES: Record<ItemRarity, string> = {
  common: 'text-slate-300 border-slate-700 bg-slate-800/40',
  rare: 'text-sky-400 border-sky-500/40 bg-sky-500/10',
  epic: 'text-purple-400 border-purple-500/40 bg-purple-500/10',
  legendary: 'text-amber-400 border-amber-400/50 bg-amber-500/15',
};

export const RARITY_LABELS: Record<ItemRarity, string> = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};
