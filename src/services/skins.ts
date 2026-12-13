import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type Skin = Database['public']['Tables']['skins']['Row'];

export async function loadSkinInventory(userId: string) {
  const [catalogResult, ownedResult] = await Promise.all([
    supabase.from('skins').select('*').order('sort'),
    supabase.from('user_skins').select('skin_id').eq('user_id', userId),
  ]);
  if (catalogResult.error) throw catalogResult.error;
  if (ownedResult.error) throw ownedResult.error;
  return {
    catalog: catalogResult.data,
    ownedSkinIds: ownedResult.data.map((skin) => skin.skin_id),
  };
}
