import type { Database } from '@/lib/database.types';
import type { AvatarSpec } from '@/features/avatar/types';
import { supabase } from '@/lib/supabase';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type PublicProfile = Database['public']['Views']['public_profiles']['Row'];
export type ProfileUpdate = Pick<Profile, 'username' | 'bio' | 'avatar'>;
export type OwnProfileUpdate = Partial<Omit<ProfileUpdate, 'avatar'>> & { avatar?: AvatarSpec };

export function isGeneratedUsername(username: string | null | undefined) {
  return !username || /^anon[0-9a-f]{5}$/i.test(username);
}

export async function loadOwnProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return data;
}

export async function loadPublicProfile(userId: string): Promise<PublicProfile | null> {
  const { data, error } = await supabase
    .from('public_profiles')
    .select('id, username, bio, avatar')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateOwnProfile(
  userId: string,
  update: OwnProfileUpdate
): Promise<Profile> {
  const { avatar, ...values } = update;
  const databaseUpdate: Partial<ProfileUpdate> =
    avatar === undefined
      ? values
      : {
          ...values,
          avatar: JSON.parse(JSON.stringify(avatar)) as NonNullable<ProfileUpdate['avatar']>,
        };
  const { data, error } = await supabase
    .from('profiles')
    .update(databaseUpdate)
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function acceptTerms(): Promise<void> {
  const { error } = await supabase.rpc('accept_terms', { p_is_adult: true });
  if (error) throw error;
}
