import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ChatScreen } from '@/features/chat/ChatScreen';

export default function ContactChatScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  return <ChatScreen roomId={roomId} contactMode />;
}
