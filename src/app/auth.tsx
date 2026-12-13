import React, { useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { BBlindLogo } from '@/components/BBlindLogo';
import { InkBadge, InkButton, InkCard, PaperGrain } from '@/components/InkUI';
import { AvatarCreator } from '@/components/AvatarCreator';
import { DEFAULT_AVATAR } from '@/data/skins';
import { useApp } from '@/store/AppContext';
import { theme } from '@/theme';
import { AvatarConfig } from '@/types';

export default function AuthScreen() {
  const {
    signInWithEmail,
    signInWithProvider,
    updateProfile,
    addPrivatePhoto,
    removePrivatePhoto,
    setWaitlistEnabled,
    user,
  } = useApp();

  const [step, setStep] = useState<'login' | 'setup'>(user ? 'setup' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState(user?.username ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatar, setAvatar] = useState<AvatarConfig>(user?.avatar ?? DEFAULT_AVATAR);
  const [loading, setLoading] = useState(false);

  const handleEmailAuth = async () => {
    if (!email.trim() || !email.includes('@')) {
      Alert.alert('Email requis', 'Entre ton adresse email pour continuer.');
      return;
    }
    if (password.length < 4) {
      Alert.alert('Mot de passe trop court', 'Choisis au moins 4 caractères.');
      return;
    }
    setLoading(true);
    try {
      await signInWithEmail(email, password, username);
      setStep('setup');
    } catch (e: any) {
      Alert.alert('Erreur', e?.message ?? 'Connexion impossible.');
    } finally {
      setLoading(false);
    }
  };

  const handleProvider = async (provider: 'apple' | 'google') => {
    setLoading(true);
    try {
      await signInWithProvider(provider);
      setStep('setup');
    } finally {
      setLoading(false);
    }
  };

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

  const addDemoPhoto = async () => {
    const demoUrls = [
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=600&q=80&sat=-100',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600&q=80&sat=-100',
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=600&q=80&sat=-100',
    ];
    const idx = user?.photos.length ?? 0;
    await addPrivatePhoto(demoUrls[idx % demoUrls.length]);
  };

  const finishOnboarding = async () => {
    await updateProfile({
      username: username.trim() || user?.username || 'Anonyme',
      bio: bio.trim() || 'Parle-moi avant le reveal.',
      avatar,
    });
    router.replace('/(tabs)/chat');
  };

  if (step === 'login') {
    return (
      <SafeAreaView style={styles.safe}>
        <PaperGrain />
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.topRow}>
            <BBlindLogo size="md" />
            <Pressable
              onPress={() => {
                setWaitlistEnabled(true);
                router.replace('/waitlist');
              }}
            >
              <InkBadge label="WAITLIST" />
            </Pressable>
          </View>

          <Text style={styles.title}>CHAT ANONYME.{'\n'}ZERO CAMÉRA.</Text>
          <Text style={styles.sub}>
            Discute derrière ton avatar illustré noir & blanc. Vos vraies photos restent verrouillées jusqu’au reveal mutuel 3-2-1.
          </Text>

          <InkCard style={styles.card}>
            <Text style={styles.label}>EMAIL</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="toi@exemple.com"
              placeholderTextColor={theme.colors.inkFaint}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />
            <Text style={styles.label}>MOT DE PASSE</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={theme.colors.inkFaint}
              secureTextEntry
              style={styles.input}
            />
            <InkButton
              label="Continuer par email"
              onPress={handleEmailAuth}
              loading={loading}
            />

            <View style={styles.orRow}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>OU</Text>
              <View style={styles.orLine} />
            </View>

            <InkButton
              label="Continuer avec Apple"
              variant="secondary"
              onPress={() => handleProvider('apple')}
              disabled={loading}
            />
            <InkButton
              label="Continuer avec Google"
              variant="secondary"
              onPress={() => handleProvider('google')}
              disabled={loading}
            />
          </InkCard>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <PaperGrain />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <BBlindLogo size="sm" />
          <InkBadge label="PROFIL & AVATAR" inverted />
        </View>

        <InkCard style={styles.card}>
          <Text style={styles.sectionTitle}>1. TON IDENTITÉ ANONYME</Text>
          <Text style={styles.label}>PSEUDO</Text>
          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder="ex: EncreNoire"
            placeholderTextColor={theme.colors.inkFaint}
            style={styles.input}
          />
          <Text style={styles.label}>BIO COURTE</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            placeholder="Un film, une passion, un sujet..."
            placeholderTextColor={theme.colors.inkFaint}
            style={styles.input}
          />
        </InkCard>

        <InkCard style={styles.card}>
          <View style={styles.photoHeader}>
            <Text style={styles.sectionTitle}>2. PHOTOS PRIVÉES (1 À 3)</Text>
            <InkBadge label="VERROUILLÉES" />
          </View>
          <Text style={styles.photoHint}>
            Stockées dans un coffre privé Supabase Storage. Jamais visibles avant un reveal mutuel (ou un reveal unilatéral payant).
          </Text>

          <View style={styles.photosRow}>
            {[0, 1, 2].map((slot) => {
              const photo = user?.photos[slot];
              if (photo) {
                return (
                  <Pressable
                    key={photo.id}
                    onPress={() => removePrivatePhoto(photo.id)}
                    style={styles.photoSlot}
                  >
                    <Image
                      source={{ uri: photo.signedUrl || photo.localUri }}
                      style={styles.photoImg}
                    />
                    <View style={styles.removeTag}>
                      <Text style={styles.removeTagText}>✕</Text>
                    </View>
                  </Pressable>
                );
              }
              return (
                <Pressable key={slot} onPress={pickPhoto} style={styles.photoSlotEmpty}>
                  <Text style={styles.plusText}>+</Text>
                  <Text style={styles.slotLabel}>Photo {slot + 1}</Text>
                </Pressable>
              );
            })}
          </View>

          {(user?.photos.length ?? 0) < 3 && (
            <InkButton
              label="+ Ajouter une photo démo N&B"
              variant="ghost"
              compact
              onPress={addDemoPhoto}
            />
          )}
        </InkCard>

        <InkCard style={styles.card}>
          <Text style={styles.sectionTitle}>3. CRÉE TON AVATAR ILLUSTRÉ</Text>
          <AvatarCreator
            value={avatar}
            ownedSkinIds={user?.ownedSkinIds ?? []}
            onChange={setAvatar}
            onLockedSkinPress={() =>
              Alert.alert(
                'Skin verrouillé',
                'Tu pourras le débloquer dans la Boutique ou via le parrainage Waitlist !'
              )
            }
          />
        </InkCard>

        <InkButton label="Entrer dans BBlind →" onPress={finishOnboarding} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.paper,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
    paddingBottom: 48,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    color: theme.colors.ink,
    lineHeight: 34,
  },
  sub: {
    fontSize: 14,
    color: theme.colors.inkMuted,
    lineHeight: 20,
  },
  card: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 1,
    marginTop: 4,
  },
  input: {
    borderWidth: 2,
    borderColor: theme.colors.ink,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: theme.colors.ink,
    backgroundColor: theme.colors.paper,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 6,
  },
  orLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: theme.colors.borderLight,
  },
  orText: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.inkMuted,
  },
  photoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  photoHint: {
    fontSize: 12,
    color: theme.colors.inkMuted,
    lineHeight: 17,
  },
  photosRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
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
  photoSlotEmpty: {
    flex: 1,
    aspectRatio: 0.78,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.colors.ink,
    backgroundColor: theme.colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  removeTag: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeTagText: {
    color: theme.colors.paper,
    fontSize: 12,
    fontWeight: '900',
  },
  plusText: {
    fontSize: 26,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  slotLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.inkMuted,
  },
});
