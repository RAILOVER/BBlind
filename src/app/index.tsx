import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useSessionStore } from '@/stores/session';
import { useProfileStore } from '@/stores/profile';
import { isGeneratedUsername } from '@/services/profile';

export default function IndexRoute() {
  const sessionReady = useSessionStore((state) => state.ready);
  const userId = useSessionStore((state) => state.userId);
  const profile = useProfileStore((state) => state.profile);
  const loading = useProfileStore((state) => state.loading);

  if (!sessionReady || loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' }}>
        <ActivityIndicator color="#111118" />
      </View>
    );
  }
  if (!userId || !profile || !profile.terms_accepted_at) {
    return <Redirect href="/(onboarding)/welcome" />;
  }
  if (isGeneratedUsername(profile.username)) {
    return <Redirect href="/(onboarding)/avatar" />;
  }
  return <Redirect href="/(tabs)" />;
}
