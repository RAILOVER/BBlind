import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  loadMessages,
  loadRoom,
  type Message,
  type Reaction,
  type Room,
} from '@/services/chat';
import { loadPublicProfile, type PublicProfile } from '@/services/profile';

interface ActiveReaction {
  senderId: string;
  mood: Reaction;
}

function mergeMessages(current: Message[], incoming: Message[]) {
  const byId = new Map([...incoming, ...current].map((message) => [message.id, message]));
  return [...byId.values()].sort(
    (left, right) => Date.parse(right.created_at) - Date.parse(left.created_at)
  );
}

export function useRoom(roomId: string, userId: string) {
  const [room, setRoom] = useState<Room | null>(null);
  const [partner, setPartner] = useState<PublicProfile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [reaction, setReaction] = useState<ActiveReaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [clock, setClock] = useState<{ deadline: number | null; now: number }>({
    deadline: null,
    now: 0,
  });
  const reactionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!roomId || !userId) return;
    let active = true;

    const initialize = async () => {
      const [roomResult, messagesResult] = await Promise.all([
        loadRoom(roomId),
        loadMessages(roomId),
      ]);
      if (!active) return;
      setRoom(roomResult);
      setMessages(messagesResult);
      const partnerId = roomResult.user_a === userId ? roomResult.user_b : roomResult.user_a;
      const profile = await loadPublicProfile(partnerId);
      if (active) setPartner(profile);
      setLoading(false);
    };

    void initialize().catch((loadError) => {
      if (active) {
        setError(loadError);
        setLoading(false);
      }
    });

    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        (payload) => setRoom(payload.new as Room)
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` },
        (payload) => {
          const message = payload.new as Message;
          setMessages((current) => mergeMessages(current, [message]));
          if (message.kind === 'reaction') {
            const mood = message.body as Reaction;
            setReaction({ senderId: message.sender_id, mood });
            if (reactionTimer.current) clearTimeout(reactionTimer.current);
            reactionTimer.current = setTimeout(() => setReaction(null), 2500);
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      if (reactionTimer.current) clearTimeout(reactionTimer.current);
      void supabase.removeChannel(channel);
    };
  }, [roomId, userId]);

  const deadline = room?.revealed_at ? Date.parse(room.revealed_at) : null;
  useEffect(() => {
    if (deadline === null || !Number.isFinite(deadline)) return;
    let interval: ReturnType<typeof setInterval> | null = null;
    const updateClock = () => {
      const current = Date.now();
      setClock({ deadline, now: current });
      if (current >= deadline && interval !== null) {
        clearInterval(interval);
        interval = null;
      }
    };
    const initialTick = setTimeout(updateClock, 0);
    if (deadline <= Date.now()) return () => clearTimeout(initialTick);
    interval = setInterval(updateClock, 200);
    return () => {
      clearTimeout(initialTick);
      if (interval !== null) clearInterval(interval);
    };
  }, [deadline]);

  const appendMessage = useCallback((message: Message) => {
    setMessages((current) => mergeMessages(current, [message]));
  }, []);

  const countdown =
    deadline !== null && Number.isFinite(deadline) && clock.deadline === deadline
      ? Math.max(0, Math.ceil((deadline - clock.now) / 1000))
      : null;

  return {
    room,
    partner,
    messages,
    reaction,
    loading,
    error,
    countdown,
    appendMessage,
    updateRoom: setRoom,
  };
}
