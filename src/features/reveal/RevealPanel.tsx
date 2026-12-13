import React, { useEffect } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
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
  partnerPhotos: Photo[];
  ownPhotos: Photo[];
  isContact: boolean;
  contactPending: boolean;
  onKeepContact?: () => void;
  onClose: () => void;
}

function PhotoStrip({ title, photos, emptyText }: { title: string; photos: Photo[]; emptyText: string }) {
  return (
    <View style={styles.column}>
      <Text variant="caption" color={colors.muted} style={styles.photoTitle}>{title}</Text>
      {photos.length ? (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
          {photos.map((photo) => (
            <Image
              key={photo.id}
              source={{ uri: photo.signedUrl }}
              contentFit="cover"
              transition={180}
              style={styles.photo}
            />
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
  partnerPhotos,
  ownPhotos,
  isContact,
  contactPending,
  onKeepContact,
  onClose,
}: RevealPanelProps) {
  const scale = useSharedValue(0.82);
  const counterStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const showCounter = countdown !== null && countdown > 0;
  const modalVisible = visible || showCounter;

  useEffect(() => {
    if (showCounter) {
      scale.set(0.72);
      scale.set(withSpring(1, { damping: 11, stiffness: 150 }));
    }
  }, [countdown, scale, showCounter]);

  return (
    <Modal transparent visible={modalVisible} animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, showCounter && styles.countdownOverlay]}>
        {showCounter ? (
          <View style={styles.counterWrap}>
            <Text variant="heading" color="#FFFFFF" align="center" style={styles.counterLabel}>
              Vous vous révélez ensemble
            </Text>
            <Animated.Text style={[styles.counter, counterStyle]}>{countdown}</Animated.Text>
          </View>
        ) : (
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
                />
                {variant !== 'paid' ? (
                  <PhotoStrip title="Toi" photos={ownPhotos} emptyText="Aucune photo ajoutée" />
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
        )}
      </View>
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
  countdownOverlay: {
    backgroundColor: 'rgba(17,17,24,0.82)',
  },
  counterWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  counterLabel: {
    maxWidth: 280,
  },
  counter: {
    color: '#FFFFFF',
    fontFamily: 'JakartaExtraBold',
    fontSize: 112,
    lineHeight: 122,
    letterSpacing: -4,
  },
  panel: {
    width: '100%',
    maxWidth: 390,
    padding: 22,
    borderRadius: radii.card,
    backgroundColor: '#FFFFFF',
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
  photo: {
    width: 145,
    height: 230,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: colors.surface,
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
});
