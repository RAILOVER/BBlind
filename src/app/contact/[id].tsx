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
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.ink,
    backgroundColor: theme.colors.white,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.paper,
  },
  backText: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  headerMid: {
    flex: 1,
  },
  name: {
    fontSize: 17,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  sub: {
    fontSize: 12,
    color: theme.colors.inkMuted,
  },
  photosScroll: {
    maxHeight: 112,
    backgroundColor: theme.colors.ink,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.ink,
  },
  photosBar: {
    padding: 10,
    gap: 10,
  },
  photo: {
    width: 74,
    height: 90,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.colors.paper,
  },
  list: {
    padding: theme.spacing.md,
    gap: 10,
  },
  bubble: {
    maxWidth: '82%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.ink,
  },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: theme.colors.ink,
  },
  other: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.white,
  },
  bubbleText: {
    fontSize: 14,
    color: theme.colors.ink,
  },
  mineText: {
    color: theme.colors.paper,
  },
  composer: {
    flexDirection: 'row',
    gap: 8,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.white,
    borderTopWidth: 2,
    borderTopColor: theme.colors.ink,
  },
  input: {
    flex: 1,
    borderWidth: 2,
    borderColor: theme.colors.ink,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: theme.colors.ink,
    backgroundColor: theme.colors.paper,
  },
});
