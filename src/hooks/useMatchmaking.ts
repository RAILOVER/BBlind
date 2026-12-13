import { useCallback, useEffect, useRef, useState } from 'react';
import { findMatch, leaveQueue } from '@/services/match';

export function useMatchmaking() {
  const [roomId, setRoomId] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<unknown>(null);
  const activeRef = useRef(true);
  const inFlightRef = useRef(false);
  const startedAtRef = useRef(0);

  useEffect(() => {
    activeRef.current = true;
    inFlightRef.current = false;
    startedAtRef.current = Date.now();

    const poll = async () => {
      if (!activeRef.current || inFlightRef.current) return;
      inFlightRef.current = true;
      try {
        const matchedRoom = await findMatch();
        if (activeRef.current) setError(null);
        if (activeRef.current && matchedRoom) {
          activeRef.current = false;
          setRoomId(matchedRoom);
        }
      } catch (matchError) {
        if (activeRef.current) setError(matchError);
      } finally {
        inFlightRef.current = false;
      }
    };

    void poll();
    const pollTimer = setInterval(() => void poll(), 3000);
    const elapsedTimer = setInterval(
      () => setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000)),
      1000
    );

    return () => {
      activeRef.current = false;
      clearInterval(pollTimer);
      clearInterval(elapsedTimer);
      void leaveQueue().catch(() => undefined);
    };
  }, []);

  const cancel = useCallback(async () => {
    activeRef.current = false;
    await leaveQueue();
  }, []);

  return { roomId, elapsed, error, cancel };
}
