import React from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { InkBadge, InkButton, InkCard, PaperGrain } from '@/components/InkUI';
import { AvatarCreator } from '@/components/AvatarCreator';
import { useApp } from '@/store/AppContext';
import { theme } from '@/theme';

export default function ProfileScreen() {
  const {
    user,
    updateProfile,
    addPrivatePhoto,
    removePrivatePhoto,
    waitlistEnabled,
    setWaitlistEnabled,
    reports,
    signOut,
  } = useApp();

  if (!user) return null;

  const pendingReports = reports.filter((r) => r.status === 'pending').length;

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.75,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      await addPrivatePhoto(res.assets[0].uri);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <PaperGrain />
      <View style={styles.header}>
        <Text style={styles.title}>PROFIL</Text>
        <InkBadge label={user.username} inverted />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <InkCard style={styles.card}>
          <Text style={styles.sectionTitle}>ÉDITEUR D’AVATAR</Text>
          <AvatarCreator
            value={user.avatar}
            ownedSkinIds={user.ownedSkinIds}
            onChange={(avatar) => updateProfile({ avatar })}
            onLockedSkinPress={() => router.push('/(tabs)/shop')}
          />
        </InkCard>

        <InkCard style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>PHOTOS PRIVÉES ({user.photos.length}/3)</Text>
            <InkBadge label="INVISIBLES AVANT REVEAL" />
          </View>
          <View style={styles.photosRow}>
            {[0, 1, 2].map((slot) => {
              const p = user.photos[slot];
              if (p) {
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => removePrivatePhoto(p.id)}
                    style={styles.photoSlot}
                  >
                    <Image
                      source={{ uri: p.signedUrl || p.localUri }}
                      style={styles.photoImg}
                    />
                    <View style={styles.removeTag}>
                      <Text style={styles.removeTagText}>✕</Text>
                    </View>
                  </Pressable>
                );
              }
              return (
                <Pressable key={slot} onPress={pickPhoto} style={styles.photoEmpty}>
                  <Text style={styles.plus}>+</Text>
                </Pressable>
              );
            })}
          </View>
        </InkCard>

        <InkCard style={styles.card}>
          <Text style={styles.sectionTitle}>WAITLIST & PARRAINAGE</Text>
          <Text style={styles.desc}>
            Code : {user.referralCode} • {user.referralCount} filleul(s)
          </Text>
          <View style={styles.rowBetween}>
            <Text style={styles.switchLabel}>Feature flag : Mode Waitlist</Text>
            <Switch
              value={waitlistEnabled}
              onValueChange={(v) => {
                setWaitlistEnabled(v);
                if (v) router.push('/waitlist');
              }}
              trackColor={{ false: theme.colors.borderLight, true: theme.colors.ink }}
              thumbColor={theme.colors.paper}
            />
          </View>
          <InkButton
            label="Ouvrir l’écran Waitlist / Parrainage"
            variant="secondary"
            compact
            onPress={() => router.push('/waitlist')}
          />
        </InkCard>

        <InkCard style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>MODÉRATION ADMIN (APP STORE)</Text>
            <InkBadge label={`${pendingReports} EN ATTENTE`} inverted={pendingReports > 0} />
          </View>
          <InkButton
            label="Ouvrir la file de modération"
            variant="secondary"
            compact
            onPress={() => router.push('/moderation')}
          />
        </InkCard>

        <InkButton
          label="Déconnexion"
          variant="ghost"
          onPress={async () => {
            await signOut();
            router.replace('/auth');
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.paper,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.lg,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.ink,
    backgroundColor: theme.colors.white,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 1,
  },
  content: {
    padding: theme.spacing.lg,
    gap: 14,
    paddingBottom: 40,
  },
  card: {
    gap: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 1,
  },
  desc: {
    fontSize: 13,
    color: theme.colors.inkMuted,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  photosRow: {
    flexDirection: 'row',
    gap: 10,
  },
  photoSlot: {
    flex: 1,
    aspectRatio: 0.78,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.ink,
    overflow: 'hidden',
    position: 'relative',
  },
  photoEmpty: {
    flex: 1,
    aspectRatio: 0.78,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.colors.ink,
    backgroundColor: theme.colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  removeTag: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: theme.colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeTagText: {
    color: theme.colors.paper,
    fontSize: 11,
    fontWeight: '900',
  },
  plus: {
    fontSize: 24,
    fontWeight: '900',
    color: theme.colors.ink,
  },
});
