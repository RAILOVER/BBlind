import React from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';

export function PhoneFrame({ children }: React.PropsWithChildren) {
  const { width, height } = useWindowDimensions();
  const framed = Platform.OS === 'web' && width > 520;

  if (!framed) return <View style={styles.full}>{children}</View>;

  return (
    <View style={styles.desktop}>
      <View style={[styles.device, { height: Math.min(height - 36, 860) }]}>
        <View style={styles.screen}>
          <View style={styles.island} />
          <View style={styles.content}>{children}</View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  full: {
    flex: 1,
  },
  desktop: {
    flex: 1,
    backgroundColor: '#F4F3F6',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
  },
  device: {
    width: 412,
    maxWidth: '94%',
    padding: 8,
    borderRadius: 52,
    borderWidth: 1,
    borderColor: '#D2D0D7',
    backgroundColor: '#E8E7EC',
    shadowColor: '#25222D',
    shadowOpacity: 0.18,
    shadowRadius: 34,
    shadowOffset: { width: 0, height: 18 },
    elevation: 12,
  },
  screen: {
    flex: 1,
    borderRadius: 43,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingTop: 34,
    paddingBottom: 10,
  },
  island: {
    position: 'absolute',
    zIndex: 100,
    alignSelf: 'center',
    top: 9,
    width: 102,
    height: 28,
    borderRadius: 20,
    backgroundColor: '#111118',
  },
});
