-- ============================================================================
-- Aetheris Chronicles - Initial Schema, RLS, Atomic RPC & Seed Data
-- ============================================================================

-- 1. PROFILES (Data Karakter Pemain)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  level INT NOT NULL DEFAULT 1,
  xp INT NOT NULL DEFAULT 0,
  hp INT NOT NULL DEFAULT 100,
  max_hp INT NOT NULL DEFAULT 100,
  atk INT NOT NULL DEFAULT 15,
  gold BIGINT NOT NULL DEFAULT 50 CHECK (gold >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. ITEMS (Master Data Item)
CREATE TABLE IF NOT EXISTS public.items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('weapon', 'armor', 'material')),
  rarity TEXT NOT NULL CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
  atk_bonus INT NOT NULL DEFAULT 0,
  hp_bonus INT NOT NULL DEFAULT 0,
  base_price INT NOT NULL CHECK (base_price >= 0),
  icon_key TEXT NOT NULL
);

-- 3. MONSTERS (Master Data Monster)
CREATE TABLE IF NOT EXISTS public.monsters (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  zone TEXT NOT NULL,
  hp INT NOT NULL,
  atk INT NOT NULL,
  xp_reward INT NOT NULL,
  gold_min INT NOT NULL,
  gold_max INT NOT NULL,
  drop_table JSONB NOT NULL DEFAULT '[]'::jsonb
);

-- 4. INVENTORY (Tas Pemain)
CREATE TABLE IF NOT EXISTS public.inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES public.items(id) ON DELETE RESTRICT,
  quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  is_equipped BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. MARKETPLACE LISTINGS (Jual Beli Antar Pemain)
CREATE TABLE IF NOT EXISTS public.marketplace_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES public.items(id) ON DELETE RESTRICT,
  quantity INT NOT NULL CHECK (quantity > 0),
  price BIGINT NOT NULL CHECK (price > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'sold', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. COMBAT LOGS (Riwayat Pertarungan)
CREATE TABLE IF NOT EXISTS public.combat_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  monster_id TEXT NOT NULL REFERENCES public.monsters(id),
  result TEXT NOT NULL CHECK (result IN ('win', 'lose')),
  reward_gold INT NOT NULL DEFAULT 0,
  dropped_item_id TEXT REFERENCES public.items(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Catatan: Perubahan sensitif (gold, xp, combat, transaksi) dilakukan lewat
-- server-side API (service_role) atau fungsi SECURITY DEFINER di bawah.
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monsters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.combat_logs ENABLE ROW LEVEL SECURITY;

-- Public read untuk master data
CREATE POLICY "Items readable by all" ON public.items FOR SELECT USING (true);
CREATE POLICY "Monsters readable by all" ON public.monsters FOR SELECT USING (true);

-- Profiles: semua bisa lihat publik (leaderboard), hanya server yang ubah
CREATE POLICY "Profiles readable by all" ON public.profiles FOR SELECT USING (true);

-- Inventory: hanya pemilik yang bisa melihat
CREATE POLICY "Users view own inventory" ON public.inventory
  FOR SELECT USING (auth.uid() = user_id);

-- Marketplace: semua bisa lihat listing aktif
CREATE POLICY "Active listings readable by all" ON public.marketplace_listings
  FOR SELECT USING (status = 'active' OR auth.uid() = seller_id);

-- Combat logs: hanya pemilik yang bisa melihat
CREATE POLICY "Users view own combat logs" ON public.combat_logs
  FOR SELECT USING (auth.uid() = user_id);

-- ============================================================================
-- ATOMIC RPC: BUY MARKETPLACE ITEM (Mencegah race condition & duplikasi item)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.buy_marketplace_item(p_listing_id UUID, p_buyer_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_listing public.marketplace_listings%ROWTYPE;
  v_buyer_gold BIGINT;
BEGIN
  -- Kunci baris listing agar tidak bisa dibeli 2 orang bersamaan
  SELECT * INTO v_listing
  FROM public.marketplace_listings
  WHERE id = p_listing_id AND status = 'active'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Listing tidak ditemukan atau sudah terjual.');
  END IF;

  IF v_listing.seller_id = p_buyer_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Tidak bisa membeli barang sendiri.');
  END IF;

  -- Kunci saldo pembeli
  SELECT gold INTO v_buyer_gold
  FROM public.profiles
  WHERE id = p_buyer_id
  FOR UPDATE;

  IF v_buyer_gold < v_listing.price THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Gold tidak cukup.');
  END IF;

  -- Pindahkan gold
  UPDATE public.profiles SET gold = gold - v_listing.price WHERE id = p_buyer_id;
  UPDATE public.profiles SET gold = gold + v_listing.price WHERE id = v_listing.seller_id;

  -- Tambahkan item ke inventory pembeli
  INSERT INTO public.inventory (user_id, item_id, quantity)
  VALUES (p_buyer_id, v_listing.item_id, v_listing.quantity);

  -- Tandai listing terjual
  UPDATE public.marketplace_listings SET status = 'sold' WHERE id = p_listing_id;

  RETURN jsonb_build_object(
    'ok', true,
    'item_id', v_listing.item_id,
    'quantity', v_listing.quantity,
    'price', v_listing.price
  );
END;
$$;

-- ============================================================================
-- SEED DATA: 10 ITEMS & 5 MONSTERS
-- ============================================================================
INSERT INTO public.items (id, name, type, rarity, atk_bonus, hp_bonus, base_price, icon_key) VALUES
  ('slime_gel', 'Slime Gel', 'material', 'common', 0, 0, 5, 'droplet'),
  ('goblin_ear', 'Goblin Ear', 'material', 'common', 0, 0, 10, 'skull'),
  ('rusty_sword', 'Rusty Blade', 'weapon', 'common', 6, 0, 25, 'sword'),
  ('leather_vest', 'Leather Vest', 'armor', 'common', 0, 25, 30, 'shield'),
  ('iron_saber', 'Iron Saber', 'weapon', 'rare', 14, 0, 85, 'sword'),
  ('shadow_cloak', 'Shadow Cloak', 'armor', 'rare', 2, 60, 110, 'shield'),
  ('void_essence', 'Void Essence', 'material', 'epic', 0, 0, 150, 'sparkles'),
  ('obsidian_blade', 'Obsidian Blade', 'weapon', 'epic', 30, 10, 320, 'flame'),
  ('aether_plate', 'Aetheris Plate', 'armor', 'legendary', 5, 160, 750, 'crown'),
  ('dragon_fang', 'Dragonfang Edge', 'weapon', 'legendary', 58, 25, 1200, 'zap')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.monsters (id, name, zone, hp, atk, xp_reward, gold_min, gold_max, drop_table) VALUES
  (
    'forest_slime', 'Forest Slime', 'Whispering Woods', 45, 6, 15, 5, 12,
    '[{"item_id":"slime_gel","chance":0.65},{"item_id":"rusty_sword","chance":0.10}]'::jsonb
  ),
  (
    'goblin_scout', 'Goblin Scout', 'Whispering Woods', 85, 12, 30, 12, 24,
    '[{"item_id":"goblin_ear","chance":0.55},{"item_id":"leather_vest","chance":0.12}]'::jsonb
  ),
  (
    'crypt_knight', 'Crypt Knight', 'Ashen Ruins', 160, 22, 65, 28, 52,
    '[{"item_id":"iron_saber","chance":0.20},{"item_id":"shadow_cloak","chance":0.12}]'::jsonb
  ),
  (
    'void_wraith', 'Void Wraith', 'Eclipse Cavern', 290, 38, 125, 60, 110,
    '[{"item_id":"void_essence","chance":0.35},{"item_id":"obsidian_blade","chance":0.10}]'::jsonb
  ),
  (
    'aether_dragon', 'Aetheris Wyrm', 'Obsidian Peak', 650, 62, 320, 180, 340,
    '[{"item_id":"aether_plate","chance":0.12},{"item_id":"dragon_fang","chance":0.07}]'::jsonb
  )
ON CONFLICT (id) DO NOTHING;
