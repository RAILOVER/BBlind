import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

function parseEnv(content) {
  return Object.fromEntries(
    content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'))
      .map((line) => {
        const separator = line.indexOf('=');
        if (separator < 0) return [line, ''];
        const key = line.slice(0, separator).trim();
        const value = line.slice(separator + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
        return [key, value];
      })
  );
}

const localEnv = parseEnv(await readFile(resolve(root, '.env'), 'utf8'));
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? localEnv.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? localEnv.EXPO_PUBLIC_SUPABASE_ANON_KEY;
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env.');
}

const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

const oneOf = (items) => items[Math.floor(Math.random() * items.length)];
const avatar = {
  skin: oneOf(['porcelain', 'light', 'warm', 'tan', 'brown', 'deep']),
  hairStyle: oneOf(['long', 'bob', 'short', 'buzz', 'ponytail', 'bun', 'curls', 'spiky', 'wavy_long', 'pigtails']),
  hairColor: oneOf(['black', 'dark_brown', 'brown', 'ginger', 'blonde', 'pink', 'lilac', 'blue']),
  top: oneOf(['tee', 'hoodie', 'sweater', 'shirt', 'jacket']),
  topColor: oneOf(['white', 'cream', 'black', 'navy', 'sage', 'sky', 'coral', 'magenta', 'lilac', 'mustard']),
  bottom: oneOf(['jeans', 'joggers', 'shorts', 'skirt']),
  bottomColor: oneOf(['white', 'cream', 'black', 'navy', 'sage', 'sky', 'coral', 'magenta', 'lilac', 'mustard']),
  hat: oneOf(['none', 'bucket', 'beanie', 'cap_back', 'cap_front', 'beret']),
  glasses: oneOf(['none', 'round', 'square', 'sunglasses']),
  eyes: oneOf(['round', 'sleepy', 'sparkle', 'lashes']),
  facing: oneOf(['left', 'right', 'front']),
};

const replies = [
  'Ça me fait plaisir de te rencontrer.',
  'Tu aimes faire quoi pendant ton temps libre ?',
  'J’aime bien prendre le temps de discuter comme ça.',
  'C’est une jolie façon de commencer la journée.',
  'Raconte-moi quelque chose qui t’a fait sourire récemment.',
];
const reactionKinds = ['happy', 'laugh', 'love', 'shock', 'wink'];

let userId = null;
let activeRoomId = null;
let roomChannel = null;
let pollTimer = null;
let polling = false;
let shuttingDown = false;
const receivedMessageIds = new Set();
const replyTimers = new Set();

function logError(label, error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`${label}: ${message}`);
}

async function initialize() {
  const { data: auth, error: authError } = await supabase.auth.signInAnonymously();
  if (authError) throw authError;
  if (!auth.user) throw new Error('Anonymous sign-in returned no user.');
  userId = auth.user.id;

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ username: 'Léa (bot)', avatar })
    .eq('id', userId);
  if (profileError) throw profileError;

  const { error: termsError } = await supabase.rpc('accept_terms', { p_is_adult: true });
  if (termsError) throw termsError;

  const photo = await readFile(resolve(root, 'scripts/bot-photo.jpg'));
  const photoPath = `${userId}/${randomUUID()}.jpg`;
  const { error: uploadError } = await supabase.storage.from('photos').upload(photoPath, photo, {
    contentType: 'image/jpeg',
    upsert: false,
  });
  if (uploadError) throw uploadError;

  const { error: photoError } = await supabase
    .from('photos')
    .insert({ position: 0, storage_path: photoPath });
  if (photoError) {
    await supabase.storage.from('photos').remove([photoPath]);
    throw photoError;
  }

  console.info('Bot prêt·e. En attente d’une rencontre.');
}

function queueReply(message, roomId) {
  if (message.sender_id === userId || message.kind !== 'text' || receivedMessageIds.has(message.id)) {
    return;
  }
  receivedMessageIds.add(message.id);
  const timer = setTimeout(async () => {
    replyTimers.delete(timer);
    if (shuttingDown || activeRoomId !== roomId) return;
    const { error } = await supabase
      .from('messages')
      .insert({ room_id: roomId, body: oneOf(replies), kind: 'text' });
    if (error) {
      logError('Réponse non envoyée', error);
      return;
    }
    if (Math.random() < 0.35 && activeRoomId === roomId) {
      const reactionTimer = setTimeout(async () => {
        replyTimers.delete(reactionTimer);
        if (shuttingDown || activeRoomId !== roomId) return;
        const { error: reactionError } = await supabase.from('messages').insert({
          room_id: roomId,
          body: oneOf(reactionKinds),
          kind: 'reaction',
        });
        if (reactionError) logError('Réaction non envoyée', reactionError);
      }, 700);
      replyTimers.add(reactionTimer);
    }
  }, 1000 + Math.floor(Math.random() * 1000));
  replyTimers.add(timer);
}

async function leaveRoom() {
  const channel = roomChannel;
  roomChannel = null;
  activeRoomId = null;
  if (channel) await supabase.removeChannel(channel);
}

async function processRoom(room) {
  if (shuttingDown || room.id !== activeRoomId) return;
  if (room.status !== 'active') {
    await leaveRoom();
    return;
  }

  const isUserA = room.user_a === userId;
  const ownReveal = isUserA ? room.reveal_a : room.reveal_b;
  const partnerReveal = isUserA ? room.reveal_b : room.reveal_a;
  const ownContact = isUserA ? room.contact_a : room.contact_b;

  if (partnerReveal && !ownReveal) {
    const { error } = await supabase.rpc('request_reveal', { p_room: room.id });
    if (error && !String(error).includes('already')) logError('Reveal non demandé', error);
  }
  if (room.revealed_at && Date.parse(room.revealed_at) <= Date.now() && !ownContact) {
    const { error } = await supabase.rpc('request_contact', { p_room: room.id });
    if (error && !String(error).includes('already')) logError('Contact non demandé', error);
  }
}

async function enterRoom(roomId) {
  if (activeRoomId === roomId) return;
  await leaveRoom();
  activeRoomId = roomId;
  receivedMessageIds.clear();
  roomChannel = supabase
    .channel(`bot-room:${roomId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` },
      ({ new: message }) => queueReply(message, roomId)
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
      ({ new: room }) => void processRoom(room)
    )
    .subscribe((status) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.warn(`Room realtime ${status.toLowerCase()}; reconnecting automatically.`);
      }
    });

  const { data: room, error } = await supabase.from('rooms').select('*').eq('id', roomId).single();
  if (error) {
    logError('Room introuvable', error);
    await leaveRoom();
    return;
  }
  console.info('Une rencontre commence.');
  await processRoom(room);
}

async function pollMatch() {
  if (shuttingDown || activeRoomId || polling) return;
  polling = true;
  try {
    const { data: roomId, error } = await supabase.rpc('find_match');
    if (error) throw error;
    if (roomId) await enterRoom(roomId);
  } catch (error) {
    logError('Recherche de rencontre', error);
  } finally {
    polling = false;
  }
}

async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  if (pollTimer) clearInterval(pollTimer);
  for (const timer of replyTimers) clearTimeout(timer);
  replyTimers.clear();
  try {
    await leaveRoom();
    await supabase.rpc('leave_queue');
    console.info('Bot arrêté. La file d’attente a été quittée.');
  } catch (error) {
    logError('Arrêt du bot', error);
  } finally {
    process.exit(0);
  }
}

process.once('SIGINT', () => void shutdown());
process.once('SIGTERM', () => void shutdown());

await initialize();
await pollMatch();
pollTimer = setInterval(() => void pollMatch(), 3000);
