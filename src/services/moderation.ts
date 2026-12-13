import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type ReportReason = 'harassment' | 'sexual' | 'hate' | 'spam' | 'underage' | 'other';
export type AdminReport = Database['public']['Functions']['admin_list_reports']['Returns'][number];

export async function reportUser(
  reportedId: string,
  roomId: string | null,
  reason: ReportReason,
  details: string
) {
  const { error } = await supabase
    .from('reports')
    .insert({ reported_id: reportedId, room_id: roomId, reason, details });
  if (error) throw error;
}

export async function blockUser(blockedId: string) {
  const { error } = await supabase.from('blocks').insert({ blocked_id: blockedId });
  if (error) throw error;
}

export async function loadBlocks(userId: string) {
  const { data: blocks, error } = await supabase
    .from('blocks')
    .select('blocked_id, created_at')
    .eq('blocker_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  if (blocks.length === 0) return [];
  const ids = blocks.map((block) => block.blocked_id);
  const { data: profiles, error: profilesError } = await supabase
    .from('public_profiles')
    .select('id, username, bio, avatar')
    .in('id', ids);
  if (profilesError) throw profilesError;
  return blocks.map((block) => ({
    ...block,
    profile:
      profiles.find((profile) => profile.id === block.blocked_id) ?? {
        id: block.blocked_id,
        username: 'Compte indisponible',
        bio: null,
        avatar: null,
      },
  }));
}

export async function unblockUser(blockedId: string) {
  const { error } = await supabase.from('blocks').delete().eq('blocked_id', blockedId);
  if (error) throw error;
}

export async function checkAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin');
  if (error) throw error;
  return data;
}

export async function loadReports(): Promise<AdminReport[]> {
  const { data, error } = await supabase.rpc('admin_list_reports');
  if (error) throw error;
  return data;
}

export async function resolveReport(reportId: string, action: 'dismiss' | 'ban') {
  const { error } = await supabase.rpc('admin_resolve_report', {
    p_report: reportId,
    p_action: action,
  });
  if (error) throw error;
}
