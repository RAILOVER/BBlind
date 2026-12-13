import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AvatarEditor } from '@/features/avatar/AvatarEditor';
import { normalizeAvatar, randomAvatar, type AvatarSpec } from '@/features/avatar/types';
import { frenchError } from '@/lib/errors';
import { useSessionStore } from '@/stores/session';
import { useProfileStore } from '@/stores/profile';
import { useSkinsStore } from '@/stores/skins';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/Icons';
import { Input } from '@/ui/Input';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { colors } from '@/ui/theme';

export default function EditAvatarScreen() {
  const userId = useSessionStore((state) => state.userId);
  const profile = useProfileStore((state) => state.profile);
  const updateProfile = useProfileStore((state) => state.update);
  const catalog = useSkinsStore((state) => state.catalog);
  const ownedSkinIds = useSkinsStore((state) => state.ownedSkinIds);
  const [username, setUsername] = useState(profile?.username ?? '');
  const [avatar, setAvatar] = useState<AvatarSpec>(() => normalizeAvatar(profile?.avatar));
  const [saving, setSaving] = useState(false);
  const { show } = useToast();

  const save = async () => {
    if (!userId || username.trim().length < 2 || username.trim().length > 20) {
      show('Le pseudo doit contenir entre 2 et 20 caractères.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile(userId, { username: username.trim(), avatar });
      router.back();
    } catch (error) {
      show(frenchError(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Icon name="close" size={19} />
        </Pressable>
        <Text variant="heading">Modifier mon avatar</Text>
        <View style={styles.spacer} />
      </View>
      <Text variant="caption" color={colors.muted}>Ton pseudo et ton style, toujours modifiables.</Text>
      <Text variant="caption" style={styles.usernameLabel}>Ton pseudo</Text>
      <Input
        value={username}
        onChangeText={setUsername}
        placeholder="Ton pseudo"
        maxLength={20}
        autoCapitalize="words"
        autoCorrect={false}
      />
      <AvatarEditor
        value={avatar}
        onChange={setAvatar}
        catalog={catalog}
        ownedSkinIds={ownedSkinIds}
        onPremiumPress={() => router.push('/(tabs)/shop')}
      />
      <View style={styles.actions}>
        <Button title="Aléatoire" kind="outline" onPress={() => setAvatar(randomAvatar())} style={styles.random} />
        <Button title="Enregistrer" onPress={() => void save()} loading={saving} style={styles.save} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  back: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  spacer: {
    width: 40,
  },
  usernameLabel: {
    marginTop: 18,
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  random: {
    flex: 0.8,
  },
  save: {
    flex: 1.3,
  },
});
