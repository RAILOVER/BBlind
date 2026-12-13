import React from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon, type IconName } from '@/ui/Icons';
import { colors } from '@/ui/theme';

const tabIcons: Record<string, IconName> = {
  index: 'home',
  contacts: 'people',
  shop: 'shop',
  profile: 'profile',
};

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: {
          fontFamily: 'JakartaSemibold',
          fontSize: 11,
          marginTop: 2,
        },
        tabBarStyle: {
          height: 72,
          paddingTop: 9,
          paddingBottom: 8,
          backgroundColor: colors.background,
          borderTopColor: colors.line,
          borderTopWidth: 1,
        },
        tabBarIcon: ({ focused, color }) => (
          <View style={{ alignItems: 'center', height: 31 }}>
            <Icon name={tabIcons[route.name]} size={21} color={color ? String(color) : colors.muted} />
            {focused ? (
              <LinearGradient
                colors={colors.brand}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ width: 5, height: 5, borderRadius: 3, marginTop: 3 }}
              />
            ) : null}
          </View>
        ),
      })}
    >
      <Tabs.Screen name="index" options={{ title: 'Accueil' }} />
      <Tabs.Screen name="contacts" options={{ title: 'Contacts' }} />
      <Tabs.Screen name="shop" options={{ title: 'Boutique' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil' }} />
    </Tabs>
  );
}
