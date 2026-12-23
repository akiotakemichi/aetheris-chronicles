import type { Item, Monster, Profile, MarketplaceListing } from '../types/db';

// Exact seed data mirroring supabase/migrations/001_initial_schema.sql
export const SEED_ITEMS: Item[] = [
  { id: 'slime_gel', name: 'Slime Gel', type: 'material', rarity: 'common', atk_bonus: 0, hp_bonus: 0, base_price: 5, icon_key: 'droplet' },
  { id: 'goblin_ear', name: 'Goblin Ear', type: 'material', rarity: 'common', atk_bonus: 0, hp_bonus: 0, base_price: 10, icon_key: 'skull' },
  { id: 'rusty_sword', name: 'Rusty Blade', type: 'weapon', rarity: 'common', atk_bonus: 6, hp_bonus: 0, base_price: 25, icon_key: 'sword' },
  { id: 'leather_vest', name: 'Leather Vest', type: 'armor', rarity: 'common', atk_bonus: 0, hp_bonus: 25, base_price: 30, icon_key: 'shield' },
  { id: 'iron_saber', name: 'Iron Saber', type: 'weapon', rarity: 'rare', atk_bonus: 14, hp_bonus: 0, base_price: 85, icon_key: 'sword' },
  { id: 'shadow_cloak', name: 'Shadow Cloak', type: 'armor', rarity: 'rare', atk_bonus: 2, hp_bonus: 60, base_price: 110, icon_key: 'shield' },
  { id: 'void_essence', name: 'Void Essence', type: 'material', rarity: 'epic', atk_bonus: 0, hp_bonus: 0, base_price: 150, icon_key: 'sparkles' },
  { id: 'obsidian_blade', name: 'Obsidian Blade', type: 'weapon', rarity: 'epic', atk_bonus: 30, hp_bonus: 10, base_price: 320, icon_key: 'flame' },
  { id: 'aether_plate', name: 'Aetheris Plate', type: 'armor', rarity: 'legendary', atk_bonus: 5, hp_bonus: 160, base_price: 750, icon_key: 'crown' },
  { id: 'dragon_fang', name: 'Dragonfang Edge', type: 'weapon', rarity: 'legendary', atk_bonus: 58, hp_bonus: 25, base_price: 1200, icon_key: 'zap' },
];

export const SEED_MONSTERS: Monster[] = [
  {
    id: 'forest_slime',
    name: 'Forest Slime',
    zone: 'Whispering Woods',
    hp: 45,
    atk: 6,
    xp_reward: 15,
    gold_min: 5,
    gold_max: 12,
    drop_table: [
      { item_id: 'slime_gel', chance: 0.65 },
      { item_id: 'rusty_sword', chance: 0.1 },
    ],
  },
  {
    id: 'goblin_scout',
    name: 'Goblin Scout',
    zone: 'Whispering Woods',
    hp: 85,
    atk: 12,
    xp_reward: 30,
    gold_min: 12,
    gold_max: 24,
    drop_table: [
      { item_id: 'goblin_ear', chance: 0.55 },
      { item_id: 'leather_vest', chance: 0.12 },
    ],
  },
  {
    id: 'crypt_knight',
    name: 'Crypt Knight',
    zone: 'Ashen Ruins',
    hp: 160,
    atk: 22,
    xp_reward: 65,
    gold_min: 28,
    gold_max: 52,
    drop_table: [
      { item_id: 'iron_saber', chance: 0.2 },
      { item_id: 'shadow_cloak', chance: 0.12 },
    ],
  },
  {
    id: 'void_wraith',
    name: 'Void Wraith',
    zone: 'Eclipse Cavern',
    hp: 290,
    atk: 38,
    xp_reward: 125,
    gold_min: 60,
    gold_max: 110,
    drop_table: [
      { item_id: 'void_essence', chance: 0.35 },
      { item_id: 'obsidian_blade', chance: 0.1 },
    ],
  },
  {
    id: 'aether_dragon',
    name: 'Aetheris Wyrm',
    zone: 'Obsidian Peak',
    hp: 650,
    atk: 62,
    xp_reward: 320,
    gold_min: 180,
    gold_max: 340,
    drop_table: [
      { item_id: 'aether_plate', chance: 0.12 },
      { item_id: 'dragon_fang', chance: 0.07 },
    ],
  },
];

export const NPC_PROFILES: Profile[] = [
  { id: 'npc-kaelen', username: 'Kaelen_Vanguard', level: 8, xp: 190, hp: 240, max_hp: 240, atk: 42, gold: 840, updated_at: new Date().toISOString() },
  { id: 'npc-lyra', username: 'Lyra_Shadow', level: 6, xp: 110, hp: 180, max_hp: 180, atk: 34, gold: 520, updated_at: new Date().toISOString() },
  { id: 'npc-theron', username: 'Theron_Forge', level: 4, xp: 60, hp: 145, max_hp: 145, atk: 24, gold: 310, updated_at: new Date().toISOString() },
];

export const INITIAL_MARKET_LISTINGS: Omit<MarketplaceListing, 'item' | 'seller_username'>[] = [
  { id: 'mkt-1', seller_id: 'npc-theron', item_id: 'rusty_sword', quantity: 1, price: 25, status: 'active', created_at: new Date().toISOString() },
  { id: 'mkt-2', seller_id: 'npc-theron', item_id: 'leather_vest', quantity: 1, price: 32, status: 'active', created_at: new Date().toISOString() },
  { id: 'mkt-3', seller_id: 'npc-lyra', item_id: 'iron_saber', quantity: 1, price: 85, status: 'active', created_at: new Date().toISOString() },
  { id: 'mkt-4', seller_id: 'npc-lyra', item_id: 'shadow_cloak', quantity: 1, price: 115, status: 'active', created_at: new Date().toISOString() },
  { id: 'mkt-5', seller_id: 'npc-kaelen', item_id: 'void_essence', quantity: 2, price: 260, status: 'active', created_at: new Date().toISOString() },
  { id: 'mkt-6', seller_id: 'npc-kaelen', item_id: 'obsidian_blade', quantity: 1, price: 320, status: 'active', created_at: new Date().toISOString() },
  { id: 'mkt-7', seller_id: 'npc-kaelen', item_id: 'aether_plate', quantity: 1, price: 750, status: 'active', created_at: new Date().toISOString() },
  { id: 'mkt-8', seller_id: 'npc-kaelen', item_id: 'dragon_fang', quantity: 1, price: 1200, status: 'active', created_at: new Date().toISOString() },
];
