import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type Room = Database['public']['Tables']['rooms']['Row'];
export type Message = Database['public']['Tables']['messages']['Row'];
export type Reaction = 'happy' | 'laugh' | 'love' | 'shock' | 'wink';

export async function loadRoom(roomId: string): Promise<Room> {
  const { data, error } = await supabase.from('rooms').select('*').eq('id', roomId).single();
  if (error) throw error;
  return data;
}

export async function loadMessages(roomId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return data;
}

export async function sendMessage(roomId: string, body: string, kind: 'text' | 'reaction' = 'text') {
  const { data, error } = await supabase
    .from('messages')
    .insert({ room_id: roomId, body, kind })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function requestReveal(roomId: string): Promise<Room> {
  const { data, error } = await supabase.rpc('request_reveal', { p_room: roomId });
  if (error) throw error;
  return data as Room;
}

export async function requestContact(roomId: string): Promise<Room> {
  const { data, error } = await supabase.rpc('request_contact', { p_room: roomId });
  if (error) throw error;
  return data as Room;
}

export async function removeContact(roomId: string) {
  const { error } = await supabase.rpc('remove_contact', { p_room: roomId });
  if (error) throw error;
}

export async function consumeRevealCredit(roomId: string) {
  const { error } = await supabase.rpc('use_reveal_credit', { p_room: roomId });
  if (error) throw error;
}
