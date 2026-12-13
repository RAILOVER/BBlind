import React from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { InkBadge, InkButton, InkCard, PaperGrain } from '@/components/InkUI';
import { PersepolisAvatar } from '@/components/PersepolisAvatar';
import { useApp } from '@/store/AppContext';
import { theme } from '@/theme';

export default function ContactsScreen() {
  const { contacts } = useApp();

  return (
    <SafeAreaView style={styles.safe}>
      <PaperGrain />
      <View style={styles.header}>
        <Text style={styles.title}>CONTACTS</Text>
        <InkBadge label={`${contacts.length} POST-REVEAL`} inverted />
      </View>

      {contacts.length === 0 ? (
        <View style={styles.emptyWrap}>
          <InkCard style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>AUCUN CONTACT ENCORE</Text>
            <Text style={styles.emptySub}>
              Après un reveal mutuel 3-2-1 dans le chat anonyme, envoyez-vous une demande d’ajout pour garder la conversation ici.
            </Text>
            <InkButton
              label="Retourner au chat →"
              compact
              onPress={() => router.push('/(tabs)/chat')}
            />
          </InkCard>
        </View>
      ) : (
        <FlatList
          data={contacts}
          keyExtractor={(c) => c.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const firstPhoto = item.partner.photos[0];
            return (
              <Pressable onPress={() => router.push(`/contact/${item.id}`)}>
                <InkCard style={styles.rowCard}>
                  <View style={styles.row}>
                    {firstPhoto ? (
                      <Image
                        source={{ uri: firstPhoto.signedUrl || firstPhoto.localUri }}
                        style={styles.thumb}
                      />
                    ) : (
                      <PersepolisAvatar
                        config={item.partner.avatar}
                        size={58}
                        animated={false}
                      />
                    )}
                    <View style={styles.info}>
                      <Text style={styles.name}>{item.partner.username}</Text>
                      <Text style={styles.lastMsg} numberOfLines={1}>
                        {item.lastMessage || 'Conversation sauvegardée'}
                      </Text>
                    </View>
                    <Text style={styles.arrow}>→</Text>
                  </View>
                </InkCard>
              </Pressable>
            );
          }}
        />
      )}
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
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  emptyCard: {
    gap: 12,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 0.8,
  },
  emptySub: {
    fontSize: 13,
    color: theme.colors.inkMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  list: {
    padding: theme.spacing.lg,
    gap: 12,
  },
  rowCard: {
    padding: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumb: {
    width: 58,
    height: 58,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  lastMsg: {
    fontSize: 13,
    color: theme.colors.inkMuted,
  },
  arrow: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.ink,
  },
});
