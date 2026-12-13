import React from 'react';
import { Tabs } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { theme } from '@/theme';
import { useApp } from '@/store/AppContext';

function ChatIcon({ color, focused }: { color: string; focused: boolean }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M20 11.5C20 15.64 16.42 19 12 19C10.7 19 9.47 18.71 8.38 18.19L4 19.5L5.2 15.63C4.44 14.43 4 13.01 4 11.5C4 7.36 7.58 4 12 4C16.42 4 20 7.36 20 11.5Z"
        fill={focused ? color : 'none'}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function HeartIcon({ color, focused }: { color: string; focused: boolean }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 20.2C12 20.2 4 15.1 4 9.3C4 6.6 6.1 4.5 8.7 4.5C10.3 4.5 11.4 5.3 12 6.4C12.6 5.3 13.7 4.5 15.3 4.5C17.9 4.5 20 6.6 20 9.3C20 15.1 12 20.2 12 20.2Z"
        fill={focused ? color : 'none'}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ShopIcon({ color, focused }: { color: string; focused: boolean }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3L14.3 9.2L20.5 11.5L14.3 13.8L12 20L9.7 13.8L3.5 11.5L9.7 9.2L12 3Z"
        fill={focused ? color : 'none'}
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ProfileIcon({ color, focused }: { color: string; focused: boolean }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Circle
        cx={12}
        cy={8}
        r={3.8}
        fill={focused ? color : 'none'}
        stroke={color}
        strokeWidth={2}
      />
      <Path
        d="M5 19.5C5.6 16.4 8.4 14.5 12 14.5C15.6 14.5 18.4 16.4 19 19.5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export default function TabsLayout() {
  const { contacts } = useApp();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.white,
          borderTopWidth: 1,
          borderTopColor: theme.colors.border,
          height: 68,
          paddingBottom: 10,
          paddingTop: 8,
          shadowColor: '#11131A',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.04,
          shadowRadius: 12,
          elevation: 8,
        },
        tabBarActiveTintColor: theme.colors.accent,
        tabBarInactiveTintColor: theme.colors.inkFaint,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 0.1,
        },
      }}
    >
      <Tabs.Screen
        name="chat"
        options={{
          title: 'Chat',
          tabBarIcon: ({ focused }) => (
            <ChatIcon
              color={focused ? theme.colors.accent : theme.colors.inkFaint}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="contacts"
        options={{
          title: 'Matchs',
          tabBarBadge: contacts.length > 0 ? contacts.length : undefined,
          tabBarBadgeStyle: {
            backgroundColor: theme.colors.accent,
            color: theme.colors.white,
            fontSize: 10,
            fontWeight: '800',
          },
          tabBarIcon: ({ focused }) => (
            <HeartIcon
              color={focused ? theme.colors.accent : theme.colors.inkFaint}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: 'Boutique',
          tabBarIcon: ({ focused }) => (
            <ShopIcon
              color={focused ? theme.colors.accent : theme.colors.inkFaint}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ focused }) => (
            <ProfileIcon
              color={focused ? theme.colors.accent : theme.colors.inkFaint}
              focused={focused}
            />
          ),
        }}
      />
    </Tabs>
  );
}
