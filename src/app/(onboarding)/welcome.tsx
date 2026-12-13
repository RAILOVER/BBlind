import React, { useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Avatar3D } from '@/features/avatar/Avatar3D';
import { DEFAULT_AVATAR } from '@/features/avatar/types';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { colors } from '@/ui/theme';

const slides = [
  {
    title: 'Parle d’abord.\nRévèle ensuite.',
    subtitle: 'Chat anonyme. Zéro caméra.',
  },
  {
    title: 'Ton avatar,\npas ton visage.',
    subtitle: 'Fais connaissance avec tes mots, sans pression.',
  },
  {
    title: 'Reveal 3-2-1.',
    subtitle: 'Seulement si vous êtes deux à le vouloir.',
  },
];

export default function WelcomeScreen() {
  const { width } = useWindowDimensions();
  const scroll = useRef<ScrollViewInstance>(null);
  const [pageWidth, setPageWidth] = useState(0);
  const [activePage, setActivePage] = useState(0);

  const advance = () => {
    if (activePage < slides.length - 1) {
      const next = activePage + 1;
      setActivePage(next);
      scroll.current?.scrollTo({ x: pageWidth * next, animated: true });
      return;
    }
    router.push('/(onboarding)/rules');
  };

  return (
    <Screen
      scroll={false}
      contentStyle={{ flex: 1, paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0 }}
    >
      <View style={styles.brand}>
        <Image source={require('../../../assets/logo-mark.png')} style={styles.mark} contentFit="contain" />
        <Text variant="heading">BBlind</Text>
      </View>
      <View
        style={styles.pager}
        onLayout={(event) => setPageWidth(event.nativeEvent.layout.width)}
      >
        <ScrollView
          ref={scroll}
          horizontal
          pagingEnabled
          scrollEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(event) => {
            const page = Math.round(event.nativeEvent.contentOffset.x / (pageWidth || width));
            setActivePage(Math.max(0, Math.min(slides.length - 1, page)));
          }}
        >
          {slides.map((slide, index) => (
            <View key={slide.title} style={[styles.page, { width: pageWidth || width }]}>
              <View style={styles.art}>
                <View style={styles.blob} />
                {index === activePage ? <Avatar3D spec={DEFAULT_AVATAR} size={244} /> : null}
                {index === 2 ? (
                  <View style={styles.countdownCard}>
                    <Text variant="caption" color="#FFFFFF">3 · 2 · 1</Text>
                  </View>
                ) : null}
              </View>
              <Text variant="display" align="center" style={styles.title}>
                {slide.title}
              </Text>
              <Text variant="body" color={colors.muted} align="center" style={styles.subtitle}>
                {slide.subtitle}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>
      <View style={styles.footer}>
        <View style={styles.dots}>
          {slides.map((slide, index) => (
            <View
              key={slide.title}
              style={[styles.dot, activePage === index && styles.dotActive]}
            />
          ))}
        </View>
        <Button
          title={activePage === 0 ? 'Commencer' : 'Continuer'}
          onPress={advance}
          style={styles.button}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
  },
  mark: {
    width: 25,
    height: 25,
  },
  pager: {
    flex: 1,
  },
  page: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 4,
  },
  art: {
    width: '100%',
    height: 320,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blob: {
    position: 'absolute',
    width: 260,
    height: 230,
    borderRadius: 130,
    backgroundColor: colors.pink,
    transform: [{ rotate: '-7deg' }],
  },
  countdownCard: {
    position: 'absolute',
    right: 20,
    bottom: 28,
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    maxWidth: 320,
    marginTop: 10,
  },
  subtitle: {
    marginTop: 12,
    maxWidth: 300,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 12,
    gap: 20,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 4,
    backgroundColor: '#D9D7DE',
  },
  dotActive: {
    width: 20,
    backgroundColor: colors.ink,
  },
  button: {
    width: '100%',
  },
});
