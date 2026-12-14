import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ChatScreen } from '@/features/chat/ChatScreen';

export default function RoomScreen() {
  const { id, venue } = useLocalSearchParams<{ id: string; venue?: string }>();
  const venueOverride =
    venue === 'park' || venue === 'plane' || venue === 'dinner' ? venue : undefined;
  return <ChatScreen roomId={id} venueOverride={venueOverride} />;
}
