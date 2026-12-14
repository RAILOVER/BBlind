import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { deleteOwnPhoto, loadOwnPhotos, uploadOwnPhoto, type Photo } from '@/services/photos';
import { frenchError } from '@/lib/errors';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/Icons';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { colors } from '@/ui/theme';

interface PhotoManagerProps {
  userId: string;
  mode?: 'card' | 'inline';
  onPhotoAdded?: (photo: Photo) => void | Promise<void>;
}

export function PhotoManager({ userId, mode = 'card', onPhotoAdded }: PhotoManagerProps) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const { show } = useToast();

  useEffect(() => {
    let active = true;
    void loadOwnPhotos(userId)
      .then((items) => {
        if (active) setPhotos(items);
      })
      .catch((error) => {
        if (active) show(frenchError(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [show, userId]);

  const addPhoto = async () => {
    if (photos.length >= 3) {
      show('Tu peux ajouter jusqu’à 3 photos.');
      return;
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      });
      if (result.canceled || !result.assets[0]) return;
      setBusy(true);
      const uploaded = await uploadOwnPhoto(userId, result.assets[0], photos);
      setPhotos((current) => [...current, uploaded].sort((left, right) => left.position - right.position));
      show('Photo ajoutée. Elle reste privée jusqu’au reveal.');
      await onPhotoAdded?.(uploaded);
    } catch (error) {
      show(frenchError(error));
    } finally {
      setBusy(false);
    }
  };

  const removePhoto = async (photo: Photo) => {
    setBusy(true);
    try {
      await deleteOwnPhoto(userId, photo);
      setPhotos((current) => current.filter((item) => item.id !== photo.id));
      show('Photo supprimée.');
    } catch (error) {
      show(frenchError(error));
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'inline') {
    return (
      <View style={styles.inline}>
        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator color={colors.ink} />
          </View>
        ) : (
          <>
            {photos.length ? (
              <View style={styles.inlinePhotos}>
                {photos.map((photo) => (
                  <Image
                    key={photo.id}
                    source={{ uri: photo.signedUrl }}
                    contentFit="cover"
                    style={styles.inlinePhoto}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.inlineEmpty}>
                <Icon name="photo" size={24} color="#A5A3AE" />
                <Text variant="caption" color={colors.muted} align="center">
                  Ta photo restera privée jusqu’au reveal mutuel.
                </Text>
              </View>
            )}
            <Button
              title={photos.length ? 'Ajouter une photo' : 'Choisir une photo'}
              kind="gradient"
              onPress={addPhoto}
              loading={busy}
              disabled={photos.length >= 3}
              style={styles.inlineButton}
            />
          </>
        )}
      </View>
    );
  }

  return (
    <Card style={styles.card}>
      <View style={styles.heading}>
        <View>
          <Text variant="heading">Tes photos privées</Text>
          <Text variant="caption" color={colors.muted} style={styles.subheading}>
            Visibles uniquement après un reveal mutuel
          </Text>
        </View>
        <Text variant="caption" color={colors.muted}>{photos.length}/3</Text>
      </View>
      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={colors.ink} />
        </View>
      ) : (
        <View style={styles.photoGrid}>
          {[0, 1, 2].map((position) => {
            const photo = photos.find((item) => item.position === position);
            if (!photo) {
              return (
                <Pressable
                  key={`slot-${position}`}
                  accessibilityRole="button"
                  onPress={() => void addPhoto()}
                  disabled={busy || photos.length >= 3}
                  style={styles.addPhoto}
                >
                  {busy ? (
                    <ActivityIndicator color={colors.ink} />
                  ) : (
                    <>
                      <View style={styles.addIcon}><Icon name="plus" size={22} /></View>
                      <Text variant="caption" color={colors.muted}>Ajouter</Text>
                    </>
                  )}
                </Pressable>
              );
            }
            return (
              <View key={photo.id} style={styles.photoWrap}>
                <Image source={{ uri: photo.signedUrl }} contentFit="cover" style={styles.photo} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Supprimer la photo"
                  disabled={busy}
                  onPress={() => void removePhoto(photo)}
                  style={styles.remove}
                >
                  <Icon name="close" size={15} color="#FFFFFF" />
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
      <Button
        title="Choisir une photo"
        kind="outline"
        compact
        onPress={addPhoto}
        loading={busy}
        disabled={photos.length >= 3}
        style={styles.pickButton}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 18,
    padding: 18,
    shadowOpacity: 0.045,
  },
  inline: {
    width: '100%',
    marginTop: 14,
  },
  inlinePhotos: {
    flexDirection: 'row',
    gap: 8,
  },
  inlinePhoto: {
    width: 72,
    height: 90,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  inlineEmpty: {
    minHeight: 92,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.surface,
  },
  inlineButton: {
    marginTop: 12,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  subheading: {
    marginTop: 4,
  },
  loader: {
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 16,
  },
  photoWrap: {
    width: '31%',
    aspectRatio: 0.76,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  remove: {
    position: 'absolute',
    right: 6,
    top: 6,
    width: 27,
    height: 27,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(17,17,24,0.6)',
  },
  addPhoto: {
    width: '31%',
    aspectRatio: 0.76,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#D8D6DE',
    backgroundColor: colors.surface,
  },
  addIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
  },
  pickButton: {
    marginTop: 14,
  },
});
