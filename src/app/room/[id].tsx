import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ChatScreen } from '@/features/chat/ChatScreen';

export default function RoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ChatScreen roomId={id} />;
}
