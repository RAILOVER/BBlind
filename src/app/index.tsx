import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useApp } from '@/store/AppContext';
import { theme } from '@/theme';

export default function IndexScreen() {
  const { hydrated, waitlistEnabled, user } = useApp();

  if (!hydrated) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator color={theme.colors.ink} size="large" />
      </View>
    );
  }

  if (waitlistEnabled) {
    return <Redirect href="/waitlist" />;
  }

  if (!user) {
    return <Redirect href="/auth" />;
  }

  return <Redirect href="/(tabs)/chat" />;
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.paper,
  },
});
