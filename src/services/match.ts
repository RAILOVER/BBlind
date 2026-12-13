import { supabase } from '@/lib/supabase';

export async function findMatch(): Promise<string | null> {
  const { data, error } = await supabase.rpc('find_match');
  if (error) throw error;
  return (data as string | null) ?? null;
}

export async function leaveQueue() {
  const { error } = await supabase.rpc('leave_queue');
  if (error) throw error;
}

export async function endRoom(roomId: string) {
  const { error } = await supabase.rpc('end_room', { p_room: roomId });
  if (error) throw error;
}
