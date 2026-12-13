import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';
import type { PublicProfile } from './profile';

export type Contact = Database['public']['Tables']['contacts']['Row'];
export interface ContactSummary {
  roomId: string;
  profile: PublicProfile;
  latestMessage: Database['public']['Tables']['messages']['Row'] | null;
  createdAt: string;
}

export async function loadContacts(userId: string): Promise<ContactSummary[]> {
  const { data: contacts, error } = await supabase
    .from('contacts')
    .select('*')
    .or(`user_a.eq.${userId},user_b.eq.${userId}`)
    .order('created_at', { ascending: false });
  if (error) throw error;
  if (contacts.length === 0) return [];

  const partnerIds = contacts.map((contact) =>
    contact.user_a === userId ? contact.user_b : contact.user_a
  );
  const { data: profiles, error: profileError } = await supabase
    .from('public_profiles')
    .select('id, username, bio, avatar')
    .in('id', partnerIds);
  if (profileError) throw profileError;

  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  return Promise.all(
    contacts.map(async (contact) => {
      const partnerId = contact.user_a === userId ? contact.user_b : contact.user_a;
      const { data: latestMessage, error: messageError } = await supabase
        .from('messages')
        .select('*')
        .eq('room_id', contact.room_id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (messageError) throw messageError;
      return {
        roomId: contact.room_id,
        profile: profileById.get(partnerId) ?? {
          id: partnerId,
          username: 'Contact',
          bio: null,
          avatar: null,
        },
        latestMessage,
        createdAt: contact.created_at,
      };
    })
  );
}
