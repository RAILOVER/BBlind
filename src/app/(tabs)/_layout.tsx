import React from 'react';
import { Tabs } from 'expo-router';
import { Text, StyleSheet } from 'react-native';
import { theme } from '@/theme';
import { useApp } from '@/store/AppContext';

function TabGlyph({ label, focused }: { label: string; focused: boolean }) {
  return (
    <Text style={[styles.glyph, focused && styles.glyphFocused]}>
      {label}
    </Text>
  );
}

export default function TabsLayout() {
  const { contacts } = useApp();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.paper,
          borderTopWidth: 2.5,
          borderTopColor: theme.colors.ink,
          height: 68,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: theme.colors.ink,
        tabBarInactiveTintColor: theme.colors.inkFaint,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '900',
          letterSpacing: 0.6,
          textTransform: 'uppercase',
        },
      }}
    >
      <Tabs.Screen
        name="chat"
        options={{
          title: 'Chat',
          tabBarIcon: ({ focused }) => <TabGlyph label="◉" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="contacts"
        options={{
          title: 'Contacts',
          tabBarBadge: contacts.length > 0 ? contacts.length : undefined,
          tabBarBadgeStyle: {
            backgroundColor: theme.colors.ink,
            color: theme.colors.paper,
            fontSize: 10,
            fontWeight: '900',
          },
          tabBarIcon: ({ focused }) => <TabGlyph label="✦" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: 'Boutique',
          tabBarIcon: ({ focused }) => <TabGlyph label="◈" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ focused }) => <TabGlyph label="◐" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  glyph: {
    fontSize: 20,
    color: theme.colors.inkFaint,
    fontWeight: '900',
  },
  glyphFocused: {
    color: theme.colors.ink,
  },
});
