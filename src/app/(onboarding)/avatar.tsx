import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AvatarEditor } from '@/features/avatar/AvatarEditor';
import { normalizeAvatar, randomAvatar, type AvatarSpec } from '@/features/avatar/types';
import { frenchError } from '@/lib/errors';
import { isGeneratedUsername } from '@/services/profile';
import { useSessionStore } from '@/stores/session';
import { useProfileStore } from '@/stores/profile';
import { useSkinsStore } from '@/stores/skins';
import { Button } from '@/ui/Button';
import { Input } from '@/ui/Input';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { colors } from '@/ui/theme';

export default function AvatarOnboardingScreen() {
  const userId = useSessionStore((state) => state.userId);
  const profile = useProfileStore((state) => state.profile);
  const updateProfile = useProfileStore((state) => state.update);
  const catalog = useSkinsStore((state) => state.catalog);
  const ownedSkinIds = useSkinsStore((state) => state.ownedSkinIds);
  const [username, setUsername] = useState(
    isGeneratedUsername(profile?.username) ? '' : profile?.username ?? ''
  );
  const [avatar, setAvatar] = useState<AvatarSpec>(() => normalizeAvatar(profile?.avatar));
  const [saving, setSaving] = useState(false);
  const { show } = useToast();

  const validUsername = useMemo(
    () => username.trim().length >= 2 && username.trim().length <= 20,
    [username]
  );

  const save = async () => {
    if (!userId || !validUsername) {
      show('Choisis un pseudo de 2 à 20 caractères.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile(userId, { username: username.trim(), avatar });
      router.replace('/(tabs)');
    } catch (error) {
      show(frenchError(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen contentStyle={styles.content}>
      <Text variant="caption" color={colors.muted}>La première impression, à ta façon</Text>
      <Text variant="title" style={styles.title}>Choisis ton avatar.</Text>
      <Text variant="body" color={colors.muted} style={styles.subtitle}>
        Tu pourras toujours le faire évoluer.
      </Text>
      <Text variant="caption" style={styles.label}>Ton pseudo</Text>
      <Input
        value={username}
        onChangeText={setUsername}
        placeholder="Ex. Camille"
        maxLength={20}
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="done"
      />
      <View style={styles.editor}>
        <AvatarEditor
          value={avatar}
          onChange={setAvatar}
          catalog={catalog}
          ownedSkinIds={ownedSkinIds}
          onPremiumPress={() => router.push('/(tabs)/shop')}
        />
      </View>
      <View style={styles.actions}>
        <Button
          title="Aléatoire"
          kind="outline"
          onPress={() => setAvatar(randomAvatar())}
          style={styles.random}
        />
        <Button
          title="Enregistrer mon avatar"
          onPress={save}
          loading={saving}
          disabled={!validUsername}
          style={styles.save}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 24,
    paddingBottom: 24,
  },
  title: {
    marginTop: 8,
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 22,
  },
  label: {
    marginBottom: 8,
  },
  editor: {
    marginTop: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
  },
  random: {
    flex: 0.8,
  },
  save: {
    flex: 1.4,
  },
});
