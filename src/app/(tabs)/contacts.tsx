import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Avatar3D } from '@/features/avatar/Avatar3D';
import { AvatarThumb } from '@/features/avatar/AvatarThumb';
import { DEFAULT_AVATAR, normalizeAvatar } from '@/features/avatar/types';
import { loadContacts, type ContactSummary } from '@/services/contacts';
import { frenchError } from '@/lib/errors';
import { useSessionStore } from '@/stores/session';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { colors } from '@/ui/theme';

function timeLabel(value: string) {
  const date = new Date(value);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export default function ContactsScreen() {
  const userId = useSessionStore((state) => state.userId);
  const [contacts, setContacts] = useState<ContactSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const { show } = useToast();

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (!userId) return undefined;
      setLoading(true);
      void loadContacts(userId)
        .then((items) => {
          if (active) setContacts(items);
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
    }, [show, userId])
  );

  return (
    <Screen contentStyle={styles.content}>
      <Text variant="caption" color={colors.muted}>Les belles rencontres continuent</Text>
      <Text variant="title" style={styles.title}>Tes contacts</Text>
      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={colors.ink} />
        </View>
      ) : contacts.length ? (
        <View style={styles.list}>
          {contacts.map((contact) => {
            const last = contact.latestMessage;
            const preview = last
              ? last.kind === 'reaction'
                ? 'Une réaction'
                : last.body
              : 'Votre conversation commence ici';
            return (
              <Pressable
                key={contact.roomId}
                accessibilityRole="button"
                onPress={() => router.push(`/contact/${contact.roomId}`)}
                style={styles.row}
              >
                <AvatarThumb
                  size={58}
                  spec={normalizeAvatar(contact.profile.avatar)}
                  style={styles.thumb}
                />
                <View style={styles.rowBody}>
                  <View style={styles.rowTop}>
                    <Text variant="body" style={styles.name} numberOfLines={1}>
                      {contact.profile.username ?? 'Contact'}
                    </Text>
                    <Text variant="caption" color={colors.muted}>
                      {last ? timeLabel(last.created_at) : timeLabel(contact.createdAt)}
                    </Text>
                  </View>
                  <Text variant="caption" color={colors.muted} numberOfLines={1}>
                    {preview}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={styles.empty}>
          <View style={styles.emptyArt}>
            <View style={styles.emptyBlob} />
            <Avatar3D spec={DEFAULT_AVATAR} size={156} />
          </View>
          <Text variant="heading" align="center">Les rencontres qui comptent restent.</Text>
          <Text variant="body" color={colors.muted} align="center" style={styles.emptyText}>
            Quand vous choisissez tous les deux de garder le contact, vos conversations apparaissent ici.
          </Text>
          <Button
            title="Lancer une rencontre"
            onPress={() => router.push('/match')}
            style={styles.emptyButton}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 22,
  },
  title: {
    marginTop: 6,
    marginBottom: 20,
  },
  loader: {
    flex: 1,
    minHeight: 280,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  row: {
    minHeight: 86,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  thumb: {
    borderWidth: 1,
    borderColor: colors.line,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: {
    flex: 1,
    fontWeight: '700',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 14,
  },
  emptyArt: {
    width: 220,
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyBlob: {
    position: 'absolute',
    width: 180,
    height: 160,
    borderRadius: 90,
    backgroundColor: colors.pink,
  },
  emptyText: {
    marginTop: 10,
    maxWidth: 300,
  },
  emptyButton: {
    width: '100%',
    marginTop: 24,
  },
});
