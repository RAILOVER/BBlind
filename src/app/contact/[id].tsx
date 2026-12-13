import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { InkButton, PaperGrain } from '@/components/InkUI';
import { useApp } from '@/store/AppContext';
import { theme } from '@/theme';

export default function ContactDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { contacts, user, sendContactMessage } = useApp();
  const [draft, setDraft] = useState('');

  const contact = contacts.find((c) => c.id === id);

  if (!contact || !user) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.notFound}>Contact introuvable.</Text>
          <InkButton label="← Retour" compact onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  const handleSend = async () => {
    if (!draft.trim()) return;
    const text = draft;
    setDraft('');
    const res = await sendContactMessage(contact.id, text);
    if (res.flagged) {
      Alert.alert('Filtre actif', 'Certains mots ont été masqués.');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <PaperGrain />
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <View style={styles.headerMid}>
          <Text style={styles.name}>{contact.partner.username}</Text>
          <Text style={styles.sub}>{contact.partner.bio}</Text>
        </View>
      </View>

      {contact.partner.photos.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.photosBar}
          style={styles.photosScroll}
        >
          {contact.partner.photos.map((p) => (
            <Image
              key={p.id}
              source={{ uri: p.signedUrl || p.localUri }}
              style={styles.photo}
            />
          ))}
        </ScrollView>
      )}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          data={contact.messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const mine = item.senderId === user.id;
            return (
              <View style={[styles.bubble, mine ? styles.mine : styles.other]}>
                <Text style={[styles.bubbleText, mine && styles.mineText]}>
                  {item.body}
                </Text>
              </View>
            );
          }}
        />

        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Message..."
            placeholderTextColor={theme.colors.inkFaint}
            onSubmitEditing={handleSend}
            style={styles.input}
          />
          <InkButton label="Envoyer" compact onPress={handleSend} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.paper,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  notFound: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.white,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.paperAlt,
  },
  backText: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  headerMid: {
    flex: 1,
  },
  name: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  sub: {
    fontSize: 12,
    color: theme.colors.inkMuted,
  },
  photosScroll: {
    maxHeight: 112,
    backgroundColor: '#161722',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  photosBar: {
    padding: 10,
    gap: 10,
  },
  photo: {
    width: 74,
    height: 90,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.colors.accent,
  },
  list: {
    padding: theme.spacing.md,
    gap: 10,
  },
  bubble: {
    maxWidth: '80%',
    paddingVertical: 11,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: theme.colors.accent,
    borderBottomRightRadius: 6,
  },
  other: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderBottomLeftRadius: 6,
  },
  bubbleText: {
    fontSize: 14,
    color: theme.colors.ink,
  },
  mineText: {
    color: theme.colors.white,
  },
  composer: {
    flexDirection: 'row',
    gap: 8,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.white,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: theme.colors.ink,
    backgroundColor: theme.colors.paperAlt,
  },
});
