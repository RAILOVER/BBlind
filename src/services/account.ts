import { supabase } from '@/lib/supabase';

export async function saveEmailAccount(email: string) {
  const { data, error } = await supabase.auth.updateUser({ email: email.trim() });
  if (error) throw error;
  return data.user;
}

export async function redeemReferral(code: string) {
  const { error } = await supabase.rpc('redeem_referral', { p_code: code.trim() });
  if (error) throw error;
}

export async function deleteAccount(userId: string) {
  const { data: photos, error: photosError } = await supabase
    .from('photos')
    .select('storage_path')
    .eq('user_id', userId);
  if (photosError) throw photosError;
  if (photos.length) {
    const { error: storageError } = await supabase.storage
      .from('photos')
      .remove(photos.map((photo) => photo.storage_path));
    if (storageError) throw storageError;
  }
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
  const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
  if (signOutError) throw signOutError;
}
