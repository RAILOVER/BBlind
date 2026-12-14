import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { AvatarThumb } from '@/features/avatar/AvatarThumb';
import type { AvatarSpec } from '@/features/avatar/types';
import { pressHaptic } from '@/lib/haptics';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/Icons';
import { Text } from '@/ui/Text';
import { colors, radii } from '@/ui/theme';
import type { Photo } from '@/services/photos';

interface RevealPanelProps {
  countdown: number | null;
  visible: boolean;
  loading?: boolean;
  variant: 'mutual' | 'paid' | 'photos';
  partnerName: string;
  ownAvatar: AvatarSpec;
  partnerAvatar: AvatarSpec;
  partnerPhotos: Photo[];
  ownPhotos: Photo[];
  isContact: boolean;
  contactPending: boolean;
  onKeepContact?: () => void;
  onRetryPhotos?: (side: 'partner' | 'own') => Promise<void>;
  onClose: () => void;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function CountdownRing({ countdown }: { countdown: number }) {
  const progress = useSharedValue(Math.max(0, (4 - countdown) / 3));
  const circumference = 2 * Math.PI * 103;
  const circleProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));

  useEffect(() => {
    progress.set(withTiming(Math.max(0, (4 - countdown) / 3), { duration: 920 }));
  }, [countdown, progress]);

  return (
    <Svg width={252} height={252} viewBox="0 0 252 252" style={styles.ring}>
      <Defs>
        <LinearGradient id="revealGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FF5263" />
          <Stop offset="52%" stopColor="#ED1876" />
          <Stop offset="100%" stopColor="#AC0B9E" />
        </LinearGradient>
      </Defs>
      <Circle cx={126} cy={126} r={103} fill="none" stroke="#ECEBF0" strokeWidth={8} />
      <AnimatedCircle
        cx={126}
        cy={126}
        r={103}
        fill="none"
        stroke="url(#revealGradient)"
        strokeWidth={8}
        strokeLinecap="round"
        strokeDasharray={`${circumference} ${circumference}`}
        transform="rotate(-90 126 126)"
        animatedProps={circleProps}
      />
    </Svg>
  );
}

function PhotoShimmer() {
  const shimmerX = useSharedValue(-180);
  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }],
  }));

  useEffect(() => {
    shimmerX.set(withRepeat(withTiming(180, { duration: 1150 }), -1, false));
  }, [shimmerX]);

  return (
    <View style={styles.shimmer}>
      <View style={styles.shimmerBase} />
      <Animated.View style={[styles.shimmerSweep, shimmerStyle]} />
    </View>
  );
}

function PhotoCard({
  photo,
  side,
  onRetry,
}: {
  photo: Photo;
  side: 'partner' | 'own';
  onRetry?: (side: 'partner' | 'own') => Promise<void>;
}) {
  const [attempt, setAttempt] = useState(0);
  const sourceKey = `${photo.signedUrl}-${attempt}`;
  const [imageState, setImageState] = useState<{
    sourceKey: string;
    status: 'loading' | 'loaded' | 'error';
  }>({ sourceKey, status: 'loading' });
  const status = imageState.sourceKey === sourceKey ? imageState.status : 'loading';
  const updateStatus = (nextStatus: 'loading' | 'loaded' | 'error') => {
    setImageState({ sourceKey, status: nextStatus });
  };

  const retry = async () => {
    updateStatus('loading');
    try {
      await onRetry?.(side);
      setAttempt((current) => current + 1);
    } catch {
      updateStatus('error');
    }
  };

  return (
    <View style={styles.photoCard}>
      {status === 'loading' ? <PhotoShimmer /> : null}
      {status === 'error' ? (
        <View style={styles.photoError}>
          <Icon name="photo" size={22} color={colors.muted} />
          <Text variant="caption" color={colors.muted} align="center">Photo indisponible</Text>
          <Pressable accessibilityRole="button" onPress={() => void retry()} style={styles.retryButton}>
            <Text variant="caption" color="#ED1876">Réessayer</Text>
          </Pressable>
        </View>
      ) : (
        <Image
          key={sourceKey}
          source={{ uri: photo.signedUrl }}
          contentFit="cover"
          transition={180}
          cachePolicy="none"
          onLoad={() => updateStatus('loaded')}
          onError={() => updateStatus('error')}
          style={[styles.photo, status !== 'loaded' && styles.hiddenPhoto]}
        />
      )}
    </View>
  );
}

function PhotoStrip({
  title,
  photos,
  emptyText,
  side,
  onRetry,
}: {
  title: string;
  photos: Photo[];
  emptyText: string;
  side: 'partner' | 'own';
  onRetry?: (side: 'partner' | 'own') => Promise<void>;
}) {
  return (
    <View style={styles.column}>
      <Text variant="caption" color={colors.muted} style={styles.photoTitle}>{title}</Text>
      {photos.length ? (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
          {photos.map((photo) => (
            <PhotoCard key={photo.id} photo={photo} side={side} onRetry={onRetry} />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.emptyPhoto}>
          <Icon name="photo" size={24} color="#A5A3AE" />
          <Text variant="caption" color={colors.muted} align="center">{emptyText}</Text>
        </View>
      )}
    </View>
  );
}

export function RevealPanel({
  countdown,
  visible,
  loading = false,
  variant,
  partnerName,
  ownAvatar,
  partnerAvatar,
  partnerPhotos,
  ownPhotos,
  isContact,
  contactPending,
  onKeepContact,
  onRetryPhotos,
  onClose,
}: RevealPanelProps) {
  const scale = useSharedValue(0.82);
  const lastTick = useRef<number | null>(null);
  const counterStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const showCounter = countdown !== null && countdown > 0;
  const modalVisible = visible || showCounter;

  useEffect(() => {
    if (!showCounter || countdown === null) {
      lastTick.current = null;
      return;
    }
    scale.set(0.72);
    scale.set(withSpring(1, { damping: 11, stiffness: 150 }));
    if (lastTick.current !== countdown) {
      pressHaptic();
      lastTick.current = countdown;
    }
  }, [countdown, scale, showCounter]);

  const retryPhotos = async (side: 'partner' | 'own') => {
    await onRetryPhotos?.(side);
  };

  return (
    <Modal transparent visible={modalVisible} animationType="fade" onRequestClose={onClose}>
      {showCounter ? (
        <View style={styles.countdownOverlay}>
          <BlurView
            intensity={76}
            tint="light"
            experimentalBlurMethod="dimezisBlurViewSdk31Plus"
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.countdownSurface}>
            <Text variant="title" align="center" style={styles.countdownTitle}>Reveal mutuel</Text>
            <Text variant="caption" color={colors.muted} align="center" style={styles.countdownHint}>
              Vos photos se dévoilent ensemble
            </Text>
            <View style={styles.countdownStage}>
              <View style={[styles.countdownAvatar, styles.ownCountdownAvatar]}>
                <AvatarThumb spec={ownAvatar} size={62} />
              </View>
              <View style={styles.countdownRing}>
                <CountdownRing countdown={countdown} />
                <Animated.Text style={[styles.counter, counterStyle]}>{countdown}</Animated.Text>
              </View>
              <View style={[styles.countdownAvatar, styles.partnerCountdownAvatar]}>
                <AvatarThumb spec={partnerAvatar} size={62} />
              </View>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
          <View style={styles.panel}>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.close}>
              <Icon name="close" size={19} color={colors.muted} />
            </Pressable>
            <Text variant="title" style={styles.title}>
              {variant === 'paid' ? 'Un premier aperçu.' : 'Le moment est venu.'}
            </Text>
            <Text variant="body" color={colors.muted} style={styles.subtitle}>
              {variant === 'paid'
                ? `Une photo de ${partnerName}.`
                : variant === 'photos'
                  ? `Vos photos avec ${partnerName}.`
                  : 'Vos photos, révélées en même temps.'}
            </Text>
            {loading ? (
              <View style={styles.loading}>
                <ActivityIndicator color={colors.ink} />
              </View>
            ) : (
              <View style={styles.photosRow}>
                <PhotoStrip
                  title={partnerName}
                  photos={partnerPhotos}
                  emptyText="Pas encore de photo"
                  side="partner"
                  onRetry={retryPhotos}
                />
                {variant !== 'paid' ? (
                  <PhotoStrip
                    title="Toi"
                    photos={ownPhotos}
                    emptyText="Aucune photo ajoutée"
                    side="own"
                    onRetry={retryPhotos}
                  />
                ) : null}
              </View>
            )}
            {variant === 'mutual' && onKeepContact ? (
              isContact ? (
                <View style={styles.contactStatus}>
                  <Icon name="heart" size={18} color="#ED1876" />
                  <Text variant="caption">Vous êtes en contact.</Text>
                </View>
              ) : (
                <Button
                  title={contactPending ? `En attente de ${partnerName}…` : 'Garder le contact'}
                  onPress={onKeepContact}
                  disabled={contactPending || loading}
                  style={styles.contactButton}
                />
              )
            ) : null}
          </View>
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'rgba(17,17,24,0.56)',
  },
  panel: {
    width: '100%',
    maxWidth: 390,
    padding: 22,
    borderColor: '#ECEBF0',
    borderWidth: 1,
    borderRadius: radii.card,
    backgroundColor: 'rgba(255,255,255,1)',
    opacity: 1,
    overflow: 'hidden',
    elevation: 16,
  },
  close: {
    position: 'absolute',
    top: 17,
    right: 17,
    zIndex: 2,
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: colors.surface,
  },
  title: {
    maxWidth: 290,
    marginTop: 4,
    paddingRight: 24,
  },
  subtitle: {
    marginTop: 8,
  },
  photosRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  column: {
    flex: 1,
    minWidth: 0,
  },
  photoTitle: {
    marginBottom: 8,
  },
  photoCard: {
    position: 'relative',
    width: 145,
    height: 230,
    marginRight: 8,
    overflow: 'hidden',
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  photo: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.surface,
  },
  hiddenPhoto: {
    opacity: 0,
  },
  shimmer: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    backgroundColor: '#EAE8EE',
  },
  shimmerBase: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#ECEAF0',
  },
  shimmerSweep: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 100,
    backgroundColor: 'rgba(255,255,255,0.55)',
    transform: [{ skewX: '-18deg' }],
  },
  photoError: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: colors.surface,
  },
  retryButton: {
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  emptyPhoto: {
    height: 230,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  loading: {
    height: 230,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactButton: {
    marginTop: 20,
  },
  contactStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 18,
    padding: 13,
    borderRadius: 18,
    backgroundColor: '#FFF1F5',
  },
  countdownOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.72)',
  },
  countdownSurface: {
    width: '100%',
    maxWidth: 390,
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 26,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  countdownTitle: {
    fontSize: 28,
    lineHeight: 34,
  },
  countdownHint: {
    marginTop: 6,
  },
  countdownStage: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0,
    marginTop: 16,
  },
  countdownAvatar: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 36,
  },
  ownCountdownAvatar: {
    backgroundColor: '#FFE4EE',
  },
  partnerCountdownAvatar: {
    backgroundColor: '#F1F0F4',
  },
  countdownRing: {
    width: 252,
    height: 252,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: -8,
  },
  ring: {
    position: 'absolute',
  },
  counter: {
    color: colors.ink,
    fontFamily: 'JakartaExtraBold',
    fontSize: 112,
    lineHeight: 122,
    letterSpacing: -4,
  },
});
