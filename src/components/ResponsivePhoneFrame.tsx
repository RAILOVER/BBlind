import React from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { theme } from '@/theme';

export function ResponsivePhoneFrame({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const showPhoneFrame = Platform.OS === 'web' && width > 520;

  if (!showPhoneFrame) {
    return <View style={styles.full}>{children}</View>;
  }

  const frameWidth = Math.min(396, width - 32);
  const frameHeight = Math.min(844, Math.max(620, height - 36));

  return (
    <View style={styles.desktopBg}>
      <View
        style={[
          styles.bezel,
          { width: frameWidth + 16, height: frameHeight + 16 },
        ]}
      >
        <View style={[styles.screen, { width: frameWidth, height: frameHeight }]}>
          {/* Simulated iOS status bar + Dynamic Island */}
          <View style={styles.statusBar} pointerEvents="none">
            <Text style={styles.statusTime}>9:41</Text>
            <View style={styles.dynamicIsland} />
            <View style={styles.statusIcons}>
              <View style={styles.signalDot} />
              <View style={styles.battery}>
                <View style={styles.batteryFill} />
              </View>
            </View>
          </View>

          <View style={styles.appContent}>{children}</View>

          {/* Home indicator */}
          <View style={styles.homeIndicatorWrap} pointerEvents="none">
            <View style={styles.homeIndicator} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  full: {
    flex: 1,
    backgroundColor: theme.colors.paper,
  },
  desktopBg: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECEAF2',
    padding: 16,
  },
  bezel: {
    borderRadius: 54,
    backgroundColor: '#14151E',
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#11131A',
    shadowOffset: { width: 0, height: 24 },
    shadowOpacity: 0.24,
    shadowRadius: 48,
    elevation: 16,
  },
  screen: {
    borderRadius: 46,
    overflow: 'hidden',
    backgroundColor: theme.colors.paper,
  },
  statusBar: {
    height: 38,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.paper,
  },
  statusTime: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  dynamicIsland: {
    width: 96,
    height: 24,
    borderRadius: 999,
    backgroundColor: '#0E0F14',
  },
  statusIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  signalDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.ink,
  },
  battery: {
    width: 22,
    height: 11,
    borderRadius: 3.5,
    borderWidth: 1.5,
    borderColor: theme.colors.ink,
    padding: 1.5,
    justifyContent: 'center',
  },
  batteryFill: {
    flex: 1,
    borderRadius: 1.5,
    backgroundColor: theme.colors.ink,
  },
  appContent: {
    flex: 1,
    overflow: 'hidden',
  },
  homeIndicatorWrap: {
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.white,
  },
  homeIndicator: {
    width: 120,
    height: 4.5,
    borderRadius: 999,
    backgroundColor: 'rgba(17, 19, 26, 0.22)',
  },
});
