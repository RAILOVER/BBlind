import React, { useRef, useState } from 'react';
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
import { router } from 'expo-router';
import { BBlindLogo } from '@/components/BBlindLogo';
import { InkBadge, InkButton, InkCard, PaperGrain } from '@/components/InkUI';
import { PersepolisAvatar } from '@/components/PersepolisAvatar';
import { RevealCountdownModal } from '@/components/RevealCountdownModal';
import { ReportModal } from '@/components/ReportModal';
import { useApp } from '@/store/AppContext';
import { theme } from '@/theme';
import { AvatarReaction } from '@/types';

const REACTIONS: { key: AvatarReaction; label: string }[] = [
  { key: 'wave', label: 'HEY' },
  { key: 'laugh', label: 'HAHA' },
  { key: 'love', label: '♥' },
  { key: 'shock', label: '?!' },
  { key: 'cool', label: 'COOL' },
];

export default function ChatScreen() {
  const {
    user,
    isSearchingMatch,
    activeRoom,
    myReaction,
    partnerReaction,
    startMatchmaking,
    cancelMatchmaking,
    nextMatch,
    sendMessage,
    sendReaction,
    requestReveal,
    completeCountdown,
    purchaseUnilateralReveal,
    sendFriendRequest,
    reportUser,
    blockUser,
  } = useApp();

  const [draft, setDraft] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [payingReveal, setPayingReveal] = useState(false);
  const listRef = useRef<FlatList>(null);

  if (!user) {
    return (
      <SafeAreaView style={styles.safe}>
        <PaperGrain />
        <View style={styles.centerBox}>
          <BBlindLogo size="md" />
          <InkButton label="Se connecter" onPress={() => router.replace('/auth')} />
        </View>
      </SafeAreaView>
    );
  }

  const handleSend = async () => {
    if (!draft.trim()) return;
    const text = draft;
    setDraft('');
    const res = await sendMessage(text);
    if (res.flagged) {
      Alert.alert(
        'Filtre de modération',
        'Certains mots ont été masqués automatiquement pour garder BBlind respectueux.'
      );
    }
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const handlePaidReveal = async () => {
    setPayingReveal(true);
    try {
      const res = await purchaseUnilateralReveal();
      if (!res.success) {
        Alert.alert('Achat non finalisé', res.error ?? 'Réessaie plus tard.');
      }
    } finally {
      setPayingReveal(false);
    }
  };

  // LOBBY / MATCHMAKING QUEUE
  if (!activeRoom) {
    return (
      <SafeAreaView style={styles.safe}>
        <PaperGrain />
        <View style={styles.lobby}>
          <View style={styles.lobbyHeader}>
            <BBlindLogo size="sm" />
            <InkBadge label="ALÉATOIRE PUR" />
          </View>

          <InkCard style={styles.lobbyCard}>
            <PersepolisAvatar
              config={user.avatar}
              size={156}
              reaction={isSearchingMatch ? 'wave' : 'idle'}
              label={user.username}
            />

            {isSearchingMatch ? (
              <View style={styles.searchBox}>
                <Text style={styles.lobbyTitle}>RECHERCHE EN COURS...</Text>
                <Text style={styles.lobbySub}>
                  Appairage aléatoire en temps réel avec un utilisateur en ligne.
                </Text>
                <InkButton
                  label="Annuler la file"
                  variant="secondary"
                  onPress={cancelMatchmaking}
                />
              </View>
            ) : (
              <View style={styles.searchBox}>
                <Text style={styles.lobbyTitle}>PRÊT POUR UN MATCH ?</Text>
                <Text style={styles.lobbySub}>
                  Aucune caméra. Discute via ton avatar, appuie sur Next à tout moment, ou déclenche le reveal 3-2-1.
                </Text>
                <InkButton
                  label="Lancer un chat anonyme"
                  onPress={() => startMatchmaking()}
                />
              </View>
            )}
          </InkCard>
        </View>
      </SafeAreaView>
    );
  }

  const partner = activeRoom.partner;
  const isRevealed = activeRoom.revealStatus === 'revealed';
  const showSinglePaidPhoto = !isRevealed && activeRoom.paidSinglePhotoRevealed;

  return (
    <SafeAreaView style={styles.safe}>
      <PaperGrain />

      {/* Top Action Bar */}
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <Text style={styles.partnerName}>{partner.username}</Text>
          <Text style={styles.partnerStatus}>
            {isRevealed ? 'PHOTOS RÉVÉLÉES' : 'ANONYME • EN LIGNE'}
          </Text>
        </View>
        <View style={styles.topActions}>
          <Pressable
            onPress={() => setReportOpen(true)}
            style={styles.iconBtn}
            accessibilityLabel="Signaler"
          >
            <Text style={styles.iconBtnText}>⚑</Text>
          </Pressable>
          <InkButton
            label="Next →"
            variant="secondary"
            compact
            onPress={nextMatch}
          />
        </View>
      </View>

      {/* Dual Animated Avatars Stage */}
      <View style={styles.stage}>
        <PersepolisAvatar
          config={user.avatar}
          size={92}
          reaction={myReaction}
          label="Toi"
        />
        <View style={styles.vsColumn}>
          <Text style={styles.vsText}>VS</Text>
          <InkButton
            label={
              isRevealed
                ? 'Révélé ✓'
                : activeRoom.revealStatus === 'requested_by_me'
                  ? 'En attente...'
                  : 'Reveal 3-2-1'
            }
            variant={isRevealed ? 'secondary' : 'primary'}
            compact
            disabled={isRevealed || activeRoom.revealStatus === 'requested_by_me'}
            onPress={requestReveal}
          />
          {!isRevealed && !activeRoom.paidSinglePhotoRevealed && (
            <Pressable
              onPress={handlePaidReveal}
              disabled={payingReveal}
              style={styles.paidRevealPill}
            >
              <Text style={styles.paidRevealText}>
                {payingReveal ? 'Achat...' : '1 photo • 0,99 €'}
              </Text>
            </Pressable>
          )}
        </View>
        <PersepolisAvatar
          config={partner.avatar}
          size={92}
          reaction={partnerReaction}
          label={partner.username}
        />
      </View>

      {/* Revealed Photos Strip (Mutual Reveal OR Paid Unilateral Single Photo) */}
      {(isRevealed || showSinglePaidPhoto) && (
        <View style={styles.revealPanel}>
          <View style={styles.revealHeader}>
            <Text style={styles.revealTitle}>
              {isRevealed
                ? `REVEAL MUTUEL — ${partner.username.toUpperCase()}`
                : 'APERÇU PAYANT (1 PHOTO)'}
            </Text>
            {isRevealed && !activeRoom.isMutualContact && (
              <InkButton
                label={
                  activeRoom.friendRequestSentByMe
                    ? 'Demande envoyée...'
                    : '+ Ajouter contact'
                }
                variant="inverted"
                compact
                disabled={activeRoom.friendRequestSentByMe}
                onPress={sendFriendRequest}
              />
            )}
            {activeRoom.isMutualContact && (
              <InkBadge label="CONTACT AJOUTÉ ✓" />
            )}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.revealPhotos}>
            {(isRevealed ? partner.photos : partner.photos.slice(0, 1)).map((p) => (
              <Image
                key={p.id}
                source={{ uri: p.signedUrl || p.localUri }}
                style={styles.revealedImg}
              />
            ))}
          </ScrollView>
        </View>
      )}

      {/* Messages List */}
      <KeyboardAvoidingView
        style={styles.chatArea}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={10}
      >
        <FlatList
          ref={listRef}
          data={activeRoom.messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.messagesList}
          renderItem={({ item }) => {
            const mine = item.senderId === user.id;
            return (
              <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
                <Text style={[styles.bubbleText, mine && styles.bubbleTextMine]}>
                  {item.body}
                </Text>
              </View>
            );
          }}
        />

        {/* Quick Avatar Reactions */}
        <View style={styles.reactionsBar}>
          {REACTIONS.map((r) => (
            <Pressable
              key={r.key}
              onPress={() => sendReaction(r.key)}
              style={styles.reactionChip}
            >
              <Text style={styles.reactionChipText}>{r.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Composer */}
        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Écris un message anonyme..."
            placeholderTextColor={theme.colors.inkFaint}
            onSubmitEditing={handleSend}
            returnKeyType="send"
            style={styles.input}
          />
          <InkButton label="Envoyer" compact onPress={handleSend} />
        </View>
      </KeyboardAvoidingView>

      {/* 3-2-1 Animated Countdown */}
      <RevealCountdownModal
        visible={activeRoom.revealStatus === 'countdown'}
        onComplete={completeCountdown}
      />

      {/* Report & Block Modal */}
      <ReportModal
        visible={reportOpen}
        username={partner.username}
        onClose={() => setReportOpen(false)}
        onSubmit={async (reason, details, alsoBlock) => {
          await reportUser({
            reportedUserId: partner.id,
            reportedUsername: partner.username,
            roomId: activeRoom.roomId,
            reason,
            details,
          });
          if (alsoBlock) {
            await blockUser(partner.id);
            Alert.alert('Utilisateur bloqué', `${partner.username} a été signalé et bloqué.`);
          } else {
            Alert.alert('Signalement envoyé', 'Merci, notre équipe de modération va examiner ce cas.');
          }
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.paper,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    padding: 24,
  },
  lobby: {
    flex: 1,
    padding: theme.spacing.lg,
    justifyContent: 'space-between',
  },
  lobbyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lobbyCard: {
    alignItems: 'center',
    gap: 18,
    marginVertical: 'auto',
  },
  searchBox: {
    width: '100%',
    gap: 10,
    alignItems: 'center',
  },
  lobbyTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  lobbySub: {
    fontSize: 13,
    color: theme.colors.inkMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.ink,
    backgroundColor: theme.colors.white,
  },
  topLeft: {
    gap: 2,
  },
  partnerName: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  partnerStatus: {
    fontSize: 10,
    fontWeight: '800',
    color: theme.colors.inkMuted,
    letterSpacing: 0.8,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.paper,
  },
  iconBtnText: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  stage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.ink,
    backgroundColor: theme.colors.paperAlt,
  },
  vsColumn: {
    alignItems: 'center',
    gap: 6,
    flex: 1,
    paddingHorizontal: 8,
  },
  vsText: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.inkMuted,
    letterSpacing: 2,
  },
  paidRevealPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: theme.colors.ink,
    backgroundColor: theme.colors.white,
  },
  paidRevealText: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 0.4,
  },
  revealPanel: {
    backgroundColor: theme.colors.ink,
    padding: 12,
    gap: 10,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.ink,
  },
  revealHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  revealTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.paper,
    letterSpacing: 1,
    flex: 1,
  },
  revealPhotos: {
    gap: 10,
  },
  revealedImg: {
    width: 84,
    height: 108,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.paper,
  },
  chatArea: {
    flex: 1,
  },
  messagesList: {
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
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: theme.colors.ink,
  },
  bubbleOther: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.white,
  },
  bubbleText: {
    fontSize: 14,
    color: theme.colors.ink,
    lineHeight: 20,
  },
  bubbleTextMine: {
    color: theme.colors.paper,
  },
  reactionsBar: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    borderTopWidth: 1.5,
    borderTopColor: theme.colors.borderLight,
    backgroundColor: theme.colors.paper,
  },
  reactionChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: theme.colors.ink,
    backgroundColor: theme.colors.white,
  },
  reactionChipText: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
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
    fontSize: 14,
    color: theme.colors.ink,
    backgroundColor: theme.colors.paper,
  },
});
