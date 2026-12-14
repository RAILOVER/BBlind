import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  ImageBackground,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar3D } from '@/features/avatar/Avatar3D';
import {
  normalizeAvatar,
  type AvatarMood,
  type AvatarReactionMood,
} from '@/features/avatar/types';
import { PhotoManager } from '@/features/profile/PhotoManager';
import { useRoom } from '@/hooks/useRoom';
import { frenchError } from '@/lib/errors';
import { useSessionStore } from '@/stores/session';
import { useProfileStore } from '@/stores/profile';
import { endRoom } from '@/services/match';
import {
  blockUser,
  reportUser,
  type ReportReason,
} from '@/services/moderation';
import {
  removeContact,
  requestContact,
  requestReveal,
  consumeRevealCredit,
  sendMessage,
  type Message,
} from '@/services/chat';
import {
  loadOwnPhotos,
  loadVisiblePhotos,
  type Photo,
} from '@/services/photos';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { Icon } from '@/ui/Icons';
import { Input } from '@/ui/Input';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { colors, radii } from '@/ui/theme';
import { RevealPanel } from '@/features/reveal/RevealPanel';

interface ChatScreenProps {
  roomId: string;
  contactMode?: boolean;
  venueOverride?: RoomVenue;
}

const reactions: { mood: 'happy' | 'laugh' | 'love' | 'shock' | 'wink'; emoji: string; label: string }[] = [
  { mood: 'happy', emoji: '😊', label: 'Sourire' },
  { mood: 'laugh', emoji: '😂', label: 'Rire' },
  { mood: 'love', emoji: '❤️', label: 'Cœur' },
  { mood: 'shock', emoji: '😮', label: 'Surprise' },
  { mood: 'wink', emoji: '😉', label: 'Clin d’œil' },
];

function avatarMoodForReaction(mood: AvatarReactionMood): AvatarMood {
  if (mood === 'shock') return 'surprised';
  if (mood === 'wink') return 'happy';
  return mood;
}

const reportReasons: { value: ReportReason; label: string }[] = [
  { value: 'harassment', label: 'Harcèlement' },
  { value: 'sexual', label: 'Contenu sexuel' },
  { value: 'hate', label: 'Haine' },
  { value: 'spam', label: 'Spam' },
  { value: 'underage', label: 'Mineur·e' },
  { value: 'other', label: 'Autre' },
];

type RoomVenue = 'park' | 'plane' | 'dinner';

const venueImages: Record<RoomVenue, number> = {
  park: require('../../../assets/venues/park.png'),
  plane: require('../../../assets/venues/plane.png'),
  dinner: require('../../../assets/venues/dinner.png'),
};

const roomStageLayout = {
  park: { zoom: 1.65, verticalOffset: 0.28 },
  plane: { zoom: 1.65, verticalOffset: 0.32 },
  dinner: { zoom: 1.65, verticalOffset: 0.18 },
} satisfies Record<RoomVenue, { zoom: number; verticalOffset: number }>;

type DialogAction = 'next' | 'leave' | 'block' | 'remove' | null;
type RevealVariant = 'mutual' | 'paid' | 'photos';

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function venueForRoom(roomId: string): RoomVenue {
  const venues: RoomVenue[] = ['park', 'plane', 'dinner'];
  const hash = [...roomId].reduce((value, character) => value + character.charCodeAt(0), 0);
  return venues[hash % venues.length];
}

function formatElapsed(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const remainder = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function MessageBubble({
  item,
  own,
  grouped,
  showTime,
}: {
  item: Message;
  own: boolean;
  grouped: boolean;
  showTime: boolean;
}) {
  return (
    <View style={[styles.messageRow, own && styles.messageRowOwn, grouped && styles.messageGrouped]}>
      {own ? (
        <LinearGradient
          colors={colors.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.bubble, styles.bubbleOwn]}
        >
          <Text variant="body" color="#FFFFFF">{item.body}</Text>
        </LinearGradient>
      ) : (
        <View style={[styles.bubble, styles.bubblePartner]}>
          <Text variant="body">{item.body}</Text>
        </View>
      )}
      {showTime ? (
        <Text variant="caption" color="#A3A1AC" style={own ? styles.timeOwn : styles.timePartner}>
          {formatTime(item.created_at)}
        </Text>
      ) : null}
    </View>
  );
}

function Sheet({
  visible,
  children,
  onClose,
}: React.PropsWithChildren<{ visible: boolean; onClose: () => void }>) {
  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.sheetOverlay} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function ChatScreen({
  roomId,
  contactMode = false,
  venueOverride,
}: ChatScreenProps) {
  const userId = useSessionStore((state) => state.userId);
  const profile = useProfileStore((state) => state.profile);
  const refreshProfile = useProfileStore((state) => state.load);
  const insets = useSafeAreaInsets();
  const { show } = useToast();
  const {
    room,
    partner,
    messages,
    reaction,
    loading,
    error,
    countdown,
    appendMessage,
    updateRoom,
  } = useRoom(roomId, userId ?? '');
  const [draft, setDraft] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>('harassment');
  const [details, setDetails] = useState('');
  const [dialog, setDialog] = useState<DialogAction>(null);
  const [busy, setBusy] = useState(false);
  const [revealVariant, setRevealVariant] = useState<RevealVariant>('mutual');
  const [revealVisible, setRevealVisible] = useState(false);
  const [photoGateVisible, setPhotoGateVisible] = useState(false);
  const [revealLoading, setRevealLoading] = useState(false);
  const [partnerPhotos, setPartnerPhotos] = useState<Photo[]>([]);
  const [ownPhotos, setOwnPhotos] = useState<Photo[]>([]);
  const [loadedRevealAt, setLoadedRevealAt] = useState<string | null>(null);
  const [micEnabled, setMicEnabled] = useState(true);
  const [stageNow, setStageNow] = useState(0);

  useEffect(() => {
    if (contactMode) return;
    const timer = setInterval(() => setStageNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [contactMode]);

  const partnerId = room
    ? room.user_a === userId
      ? room.user_b
      : room.user_a
    : null;
  const partnerName = partner?.username ?? 'Cette personne';
  const ownAvatar = normalizeAvatar(profile?.avatar);
  const partnerAvatar = normalizeAvatar(partner?.avatar);
  const isBotPartner = Boolean(partner?.username?.toLowerCase().includes('(bot)'));
  const roomPartnerAvatar = isBotPartner
    ? {
        ...partnerAvatar,
        hairStyle: 'bob' as const,
        skin:
          partnerAvatar.skin === ownAvatar.skin
            ? ownAvatar.skin === 'peach'
              ? 'wheat'
              : 'peach'
            : partnerAvatar.skin,
        hairColor:
          partnerAvatar.hairColor === ownAvatar.hairColor
            ? ownAvatar.hairColor === 'ink'
              ? 'copper'
              : 'ink'
            : partnerAvatar.hairColor,
      }
    : partnerAvatar;
  const ownRequestedReveal = room
    ? room.user_a === userId
      ? room.reveal_a
      : room.reveal_b
    : false;
  const partnerRequestedReveal = room
    ? room.user_a === userId
      ? room.reveal_b
      : room.reveal_a
    : false;
  const ownRequestedContact = room
    ? room.user_a === userId
      ? room.contact_a
      : room.contact_b
    : false;
  const isContact = Boolean(room?.contact_a && room.contact_b);
  const canChat = Boolean(room && (room.status === 'active' || isContact));
  const textMessages = useMemo(
    () => messages.filter((message) => message.kind === 'text'),
    [messages]
  );
  const partnerMood: AvatarMood =
    reaction && reaction.senderId === partnerId ? avatarMoodForReaction(reaction.mood) : 'neutral';
  const ownMood: AvatarMood =
    reaction && reaction.senderId === userId ? avatarMoodForReaction(reaction.mood) : 'neutral';
  const selectedVenue = venueOverride ?? venueForRoom(roomId);
  const roomStartedAt = room ? Date.parse(room.created_at) : stageNow;
  const roomElapsed = Math.max(0, Math.floor((stageNow - roomStartedAt) / 1000));
  const partnerTalking =
    isBotPartner &&
    Math.floor(stageNow / 1000) % 8 >= 1 &&
    Math.floor(stageNow / 1000) % 8 <= 4;
  const roomAvatarSize = Math.max(
    Dimensions.get('window').width,
    Dimensions.get('window').height
  );

  useEffect(() => {
    if (!room?.revealed_at || countdown !== 0 || !partnerId || !userId) return;
    if (loadedRevealAt === room.revealed_at) return;
    let active = true;
    void Promise.all([loadVisiblePhotos(partnerId), loadOwnPhotos(userId)])
      .then(([partnerVisible, ownVisible]) => {
        if (!active) return;
        setRevealVariant('mutual');
        setPartnerPhotos(partnerVisible);
        setOwnPhotos(ownVisible);
        setLoadedRevealAt(room.revealed_at);
        setRevealVisible(true);
      })
      .catch((error) => {
        if (active) show(frenchError(error));
      })
    return () => {
      active = false;
    };
  }, [countdown, loadedRevealAt, partnerId, room?.revealed_at, show, userId]);

  const handleSend = useCallback(async () => {
    const body = draft.trim();
    if (!body || !canChat) return;
    setDraft('');
    try {
      const message = await sendMessage(roomId, body);
      appendMessage(message);
      if (message.flagged) show('Ton message a été masqué pour respecter les règles.');
    } catch (error) {
      setDraft(body);
      show(frenchError(error));
    }
  }, [appendMessage, canChat, draft, roomId, show]);

  const sendReaction = async (mood: 'happy' | 'laugh' | 'love' | 'shock' | 'wink') => {
    if (!canChat) return;
    try {
      const message = await sendMessage(roomId, mood, 'reaction');
      appendMessage(message);
    } catch (error) {
      show(frenchError(error));
    }
  };

  const reveal = async () => {
    if (!room || !userId) return;
    setRevealVariant('mutual');
    setRevealLoading(true);
    try {
      const photos = await loadOwnPhotos(userId);
      setOwnPhotos(photos);
      if (photos.length === 0) {
        setPhotoGateVisible(true);
        return;
      }
      updateRoom(await requestReveal(roomId));
    } catch (error) {
      show(frenchError(error));
    } finally {
      setRevealLoading(false);
    }
  };

  const onRevealPhotoAdded = async () => {
    try {
      updateRoom(await requestReveal(roomId));
      setPhotoGateVisible(false);
    } catch (error) {
      show(frenchError(error));
    }
  };

  const openPaidPhoto = async () => {
    if (!room || !partnerId || !userId) return;
    if ((profile?.reveal_credits ?? 0) <= 0) {
      show('Achète un crédit Reveal dans la boutique.');
      router.push('/(tabs)/shop');
      return;
    }
    setRevealVariant('paid');
    setRevealLoading(true);
    setRevealVisible(true);
    try {
      await consumeRevealCredit(roomId);
      const photos = await loadVisiblePhotos(partnerId);
      setPartnerPhotos(photos.slice(0, 1));
      setOwnPhotos([]);
      await refreshProfile(userId);
    } catch (error) {
      setRevealVisible(false);
      if (String(error).includes('no_credits')) {
        show('Achète un crédit Reveal dans la boutique.');
        router.push('/(tabs)/shop');
      } else {
        show(frenchError(error));
      }
    } finally {
      setRevealLoading(false);
    }
  };

  const openContactPhotos = async () => {
    if (!partnerId || !userId) return;
    setRevealVariant('photos');
    setRevealVisible(true);
    setRevealLoading(true);
    try {
      const [partnerVisible, ownVisible] = await Promise.all([
        loadVisiblePhotos(partnerId),
        loadOwnPhotos(userId),
      ]);
      setPartnerPhotos(partnerVisible);
      setOwnPhotos(ownVisible);
    } catch (error) {
      show(frenchError(error));
      setRevealVisible(false);
    } finally {
      setRevealLoading(false);
    }
  };

  const retryRevealPhotos = async (side: 'partner' | 'own') => {
    if (side === 'partner' && partnerId) {
      setPartnerPhotos(await loadVisiblePhotos(partnerId));
    } else if (side === 'own' && userId) {
      setOwnPhotos(await loadOwnPhotos(userId));
    }
  };

  const keepContact = async () => {
    if (isContact) return;
    try {
      updateRoom(await requestContact(roomId));
    } catch (error) {
      show(frenchError(error));
    }
  };

  const nextEncounter = async () => {
    if (!room) return;
    setBusy(true);
    try {
      if (room.status === 'active') await endRoom(roomId);
      router.replace('/match');
    } catch (error) {
      show(frenchError(error));
    } finally {
      setBusy(false);
      setDialog(null);
    }
  };

  const handleBack = () => {
    if (room?.status === 'active' && !contactMode && !isContact) {
      setDialog('leave');
      return;
    }
    router.back();
  };

  const confirmAction = async () => {
    if (!dialog) return;
    if (dialog === 'next') {
      await nextEncounter();
      return;
    }
    if (dialog === 'leave') {
      setBusy(true);
      try {
        if (room?.status === 'active') await endRoom(roomId);
        router.back();
      } catch (error) {
        show(frenchError(error));
      } finally {
        setBusy(false);
        setDialog(null);
      }
      return;
    }
    if (dialog === 'block' && partnerId) {
      setBusy(true);
      try {
        await blockUser(partnerId);
        show(`${partnerName} a été bloqué·e.`);
        router.replace('/(tabs)');
      } catch (error) {
        show(frenchError(error));
      } finally {
        setBusy(false);
        setDialog(null);
      }
      return;
    }
    if (dialog === 'remove') {
      setBusy(true);
      try {
        await removeContact(roomId);
        show('Contact supprimé.');
        router.replace('/(tabs)/contacts');
      } catch (error) {
        show(frenchError(error));
      } finally {
        setBusy(false);
        setDialog(null);
      }
    }
  };

  const submitReport = async () => {
    if (!partnerId) return;
    setBusy(true);
    try {
      await reportUser(partnerId, roomId, reason, details.trim());
      show('Merci. Ton signalement a été transmis à notre équipe.');
      setReportOpen(false);
      setDetails('');
    } catch (error) {
      show(frenchError(error));
    } finally {
      setBusy(false);
    }
  };

  const handleNextPress = () => {
    if (room?.status === 'active') setDialog('next');
    else void nextEncounter();
  };

  const revealLabel = room?.revealed_at
    ? 'Photos révélées'
    : ownRequestedReveal
      ? `En attente de ${partnerName}…`
      : partnerRequestedReveal
        ? `${partnerName} veut se révéler`
        : 'Reveal';

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <ActivityIndicator color={colors.ink} />
      </SafeAreaView>
    );
  }
  if (!room) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <Text variant="body" align="center" color={colors.muted}>
          {error ? frenchError(error) : 'Cette conversation est introuvable.'}
        </Text>
        <Button title="Retour" kind="outline" onPress={() => router.back()} style={styles.backButton} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={contactMode ? ['top', 'bottom'] : []}
      style={contactMode ? styles.screen : styles.roomScreen}
    >
      {contactMode ? (
        <>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={handleBack} style={styles.headerIcon}>
          <Icon name="back" />
        </Pressable>
        <View style={styles.pair}>
          <View style={[styles.avatarBadge, styles.ownAvatarBadge]}>
            <Avatar3D spec={ownAvatar} mood={ownMood} size={72} />
          </View>
          <View style={[styles.avatarBadge, styles.partnerAvatarBadge]}>
            <Avatar3D spec={partnerAvatar} mood={partnerMood} size={72} />
          </View>
        </View>
        <View style={styles.partnerInfo}>
          <Text variant="caption" style={styles.partnerName} numberOfLines={1}>{partnerName}</Text>
          <View style={styles.statusLine}>
            <View style={[styles.statusDot, room.status === 'active' && styles.statusDotActive]} />
            <Text variant="caption" color={colors.muted}>
              {room.status === 'active' ? 'En ligne' : 'Parti·e'}
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => setMenuOpen(true)}
          style={styles.headerIcon}
        >
          <Icon name="more" />
        </Pressable>
      </View>

      {room.status !== 'active' && !isContact ? (
        <View style={styles.endedBanner}>
          <Text variant="caption" color="#7D3B48">
            Cette rencontre est terminée. Tu peux en lancer une nouvelle.
          </Text>
        </View>
      ) : null}

      <FlatList
        inverted
        data={textMessages}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => {
          const older = textMessages[index + 1];
          const grouped = older?.sender_id === item.sender_id;
          return (
            <MessageBubble
              item={item}
              own={item.sender_id === userId}
              grouped={grouped}
              showTime={!grouped}
            />
          );
        }}
        contentContainerStyle={styles.messages}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.emptyMessages}>
            <Text variant="body" color={colors.muted} align="center">
              Le début d’une belle conversation.
            </Text>
          </View>
        }
      />

      <View style={styles.footer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.reactionBar}
        >
          {reactions.map((item) => (
            <Pressable
              key={item.mood}
              accessibilityRole="button"
              accessibilityLabel={`Réagir : ${item.label}`}
              disabled={!canChat}
              onPress={() => void sendReaction(item.mood)}
              style={[styles.reaction, !canChat && styles.disabled]}
            >
              <Text variant="body" style={styles.reactionEmoji}>{item.emoji}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.inputRow}>
          <Input
            value={draft}
            onChangeText={setDraft}
            placeholder={canChat ? 'Écrire un message' : 'Conversation terminée'}
            editable={canChat}
            returnKeyType="send"
            onSubmitEditing={() => void handleSend()}
            maxLength={1000}
            style={styles.messageInput}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Envoyer"
            disabled={!canChat || !draft.trim()}
            onPress={() => void handleSend()}
            style={[styles.sendButton, (!canChat || !draft.trim()) && styles.disabled]}
          >
            <Icon name="send" size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={styles.actions}>
          {contactMode || isContact ? (
            <Button
              title="Voir les photos"
              kind="outline"
              onPress={() => void openContactPhotos()}
              style={styles.primaryAction}
            />
          ) : room.status === 'active' ? (
            <Button
              title={revealLabel}
              kind="gradient"
              onPress={() => void reveal()}
              disabled={ownRequestedReveal || Boolean(room.revealed_at)}
              loading={revealLoading}
              style={styles.primaryAction}
            />
          ) : (
            <Button
              title="Lancer une autre rencontre"
              kind="outline"
              onPress={handleNextPress}
              loading={busy}
              style={styles.primaryAction}
            />
          )}
          {!contactMode && !isContact && room.status === 'active' ? (
            <Button
              title="Next"
              kind="outline"
              compact
              onPress={handleNextPress}
              style={styles.nextButton}
            />
          ) : null}
        </View>

        {!contactMode && !isContact && room.status === 'active' && !partnerRequestedReveal ? (
          <Pressable onPress={() => void openPaidPhoto()} style={styles.creditLink}>
            <Text variant="caption" color={colors.muted}>
              Voir 1 photo · {profile?.reveal_credits ?? 0} crédit
              {(profile?.reveal_credits ?? 0) === 1 ? '' : 's'}
            </Text>
          </Pressable>
        ) : null}
      </View>
        </>
      ) : (
        <ImageBackground
          source={venueImages[selectedVenue]}
          resizeMode="cover"
          style={styles.roomBackground}
        >
          <Avatar3D
            spec={ownAvatar}
            mood={ownMood}
            speaking={micEnabled}
            partner={{
              spec: roomPartnerAvatar,
              mood: partnerMood,
              speaking: partnerTalking,
            }}
            stage={roomStageLayout[selectedVenue]}
            size={roomAvatarSize}
            fullBleed
            style={StyleSheet.absoluteFill}
          />
          <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            <View style={[styles.roomHudTop, { paddingTop: insets.top + 12 }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Retour"
                onPress={handleBack}
                style={styles.roomHudButton}
              >
                <Icon name="back" size={20} color="#FFFFFF" />
              </Pressable>
              <View style={styles.roomPartnerInfo}>
                <Text variant="body" style={styles.roomPartnerName} numberOfLines={1}>
                  {partnerName}
                </Text>
                <Text variant="caption" style={styles.roomTimer}>
                  {formatElapsed(roomElapsed)} · {room.status === 'active' ? 'En ligne' : 'Terminé'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Options"
                onPress={() => setMenuOpen(true)}
                style={styles.roomHudButton}
              >
                <Text style={styles.roomMore}>…</Text>
              </Pressable>
            </View>

            {room.status !== 'active' ? (
              <View style={styles.roomEndedBanner}>
                <Text variant="caption" style={styles.roomEndedText}>
                  Rencontre terminée
                </Text>
              </View>
            ) : null}

            <View
              style={[
                styles.roomControls,
                { paddingBottom: Math.max(insets.bottom, 18) + 12 },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={micEnabled ? 'Couper le micro' : 'Activer le micro'}
                onPress={() => setMicEnabled((enabled) => !enabled)}
                style={[
                  styles.roomControl,
                  micEnabled ? styles.roomControlActive : styles.roomControlMuted,
                ]}
              >
                <Icon
                  name={micEnabled ? 'mic' : 'micOff'}
                  size={22}
                  color={micEnabled ? colors.ink : '#FFFFFF'}
                />
                <Text style={[styles.roomControlLabel, !micEnabled && styles.roomControlLabelLight]}>
                  Mic
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={revealLabel}
                disabled={
                  room.status !== 'active' ||
                  ownRequestedReveal ||
                  Boolean(room.revealed_at)
                }
                onPress={() => void reveal()}
                style={[
                  styles.roomControl,
                  styles.roomControlReveal,
                  (room.status !== 'active' || ownRequestedReveal || room.revealed_at) &&
                    styles.disabled,
                ]}
              >
                <Icon name="eye" size={22} color="#FFFFFF" />
                <Text style={[styles.roomControlLabel, styles.roomControlLabelLight]}>
                  Reveal
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next"
                disabled={busy}
                onPress={handleNextPress}
                style={[styles.roomControl, styles.roomControlActive, busy && styles.disabled]}
              >
                <Icon name="next" size={22} color={colors.ink} />
                <Text style={styles.roomControlLabel}>Next</Text>
              </Pressable>
            </View>
          </View>
        </ImageBackground>
      )}

      <Sheet visible={menuOpen} onClose={() => setMenuOpen(false)}>
        <View style={styles.sheetHandle} />
        <Text variant="heading" style={styles.sheetTitle}>
          {contactMode ? 'Options de conversation' : 'Options'}
        </Text>
        {contactMode ? (
          <Pressable
            onPress={() => {
              setMenuOpen(false);
              setDialog('remove');
            }}
            style={styles.sheetAction}
          >
            <Text variant="body" color={colors.danger}>Supprimer ce contact</Text>
          </Pressable>
        ) : (
          <>
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                setReportOpen(true);
              }}
              style={styles.sheetAction}
            >
              <Icon name="shield" size={20} color={colors.danger} />
              <Text variant="body" color={colors.danger}>Signaler cette personne</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                setDialog('block');
              }}
              style={styles.sheetAction}
            >
              <Icon name="close" size={20} color={colors.danger} />
              <Text variant="body" color={colors.danger}>Bloquer cette personne</Text>
            </Pressable>
          </>
        )}
        <Button title="Fermer" kind="soft" onPress={() => setMenuOpen(false)} style={styles.sheetButton} />
      </Sheet>

      <Sheet visible={reportOpen} onClose={() => setReportOpen(false)}>
        <View style={styles.sheetHandle} />
        <Text variant="heading" style={styles.sheetTitle}>Signaler une personne</Text>
        <Text variant="caption" color={colors.muted} style={styles.reportHint}>
          Notre équipe examine chaque signalement avec attention.
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.reasonList}>
          {reportReasons.map((item) => (
            <Chip
              key={item.value}
              label={item.label}
              active={reason === item.value}
              onPress={() => setReason(item.value)}
            />
          ))}
        </ScrollView>
        <Input
          value={details}
          onChangeText={setDetails}
          placeholder="Détails (facultatif)"
          multiline
          maxLength={500}
          style={styles.reportInput}
        />
        <Button title="Envoyer le signalement" onPress={() => void submitReport()} loading={busy} />
      </Sheet>

      <Sheet visible={photoGateVisible} onClose={() => setPhotoGateVisible(false)}>
        <View style={styles.sheetHandle} />
        <Text variant="heading" style={styles.sheetTitle}>
          Ajoute une photo pour te révéler
        </Text>
        <Text variant="body" color={colors.muted}>
          Tu pourras continuer dès qu’une photo privée est ajoutée.
        </Text>
        {userId ? (
          <PhotoManager
            userId={userId}
            mode="inline"
            onPhotoAdded={onRevealPhotoAdded}
          />
        ) : null}
      </Sheet>

      <Modal
        transparent
        visible={dialog !== null}
        animationType="fade"
        onRequestClose={() => setDialog(null)}
      >
        <View style={styles.dialogOverlay}>
          <View style={styles.dialog}>
            <Text variant="heading">{dialog === 'block' ? 'Bloquer cette personne ?' : dialog === 'remove' ? 'Supprimer ce contact ?' : dialog === 'leave' ? 'Quitter la rencontre ?' : 'Passer à une autre rencontre ?'}</Text>
            <Text variant="body" color={colors.muted} style={styles.dialogText}>
              {dialog === 'block'
                ? 'Cette personne ne pourra plus te contacter et la rencontre sera terminée.'
                : dialog === 'remove'
                  ? 'Cette personne disparaîtra de tes contacts.'
                  : 'La conversation sera terminée. Tu pourras chercher quelqu’un d’autre.'}
            </Text>
            <Button
              title={
                dialog === 'block'
                  ? 'Bloquer'
                  : dialog === 'remove'
                    ? 'Supprimer le contact'
                    : dialog === 'leave'
                      ? 'Quitter'
                      : 'Passer à la suite'
              }
              onPress={() => void confirmAction()}
              loading={busy}
              style={styles.dialogButton}
            />
            <Button title="Annuler" kind="soft" onPress={() => setDialog(null)} disabled={busy} />
          </View>
        </View>
      </Modal>

      <RevealPanel
        countdown={revealVariant === 'mutual' ? countdown : null}
        visible={revealVisible}
        loading={revealLoading}
        variant={revealVariant}
        partnerName={partnerName}
        ownAvatar={ownAvatar}
        partnerAvatar={partnerAvatar}
        partnerPhotos={partnerPhotos}
        ownPhotos={ownPhotos}
        isContact={isContact}
        contactPending={ownRequestedContact}
        onKeepContact={() => void keepContact()}
        onRetryPhotos={retryRevealPhotos}
        onClose={() => setRevealVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  roomScreen: {
    flex: 1,
    backgroundColor: '#25302B',
  },
  roomBackground: {
    flex: 1,
  },
  roomHudTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  roomHudButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: 'rgba(21,25,23,0.42)',
  },
  roomPartnerInfo: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: 'rgba(21,25,23,0.42)',
  },
  roomPartnerName: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  roomTimer: {
    marginTop: 2,
    color: 'rgba(255,255,255,0.82)',
  },
  roomMore: {
    marginTop: -7,
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '700',
    lineHeight: 34,
  },
  roomEndedBanner: {
    alignSelf: 'center',
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: 'rgba(21,25,23,0.55)',
  },
  roomEndedText: {
    color: '#FFFFFF',
  },
  roomControls: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    paddingTop: 16,
  },
  roomControl: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 36,
    gap: 2,
    shadowColor: '#111118',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  roomControlActive: {
    backgroundColor: 'rgba(255,255,255,0.93)',
  },
  roomControlMuted: {
    backgroundColor: '#E86877',
  },
  roomControlReveal: {
    backgroundColor: colors.ink,
  },
  roomControlLabel: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 12,
  },
  roomControlLabelLight: {
    color: '#FFFFFF',
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 14,
    backgroundColor: colors.background,
  },
  backButton: {
    width: 180,
  },
  header: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  headerIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  pair: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 2,
    gap: 3,
  },
  avatarBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    overflow: 'hidden',
  },
  ownAvatarBadge: {
    backgroundColor: '#FFE4EE',
  },
  partnerAvatarBadge: {
    backgroundColor: '#F1F0F4',
  },
  partnerInfo: {
    flex: 1,
    minWidth: 0,
  },
  partnerName: {
    color: colors.ink,
  },
  statusLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 4,
    backgroundColor: '#C7C5CE',
  },
  statusDotActive: {
    backgroundColor: colors.success,
  },
  endedBanner: {
    marginHorizontal: 16,
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 15,
    backgroundColor: '#FFF0F1',
  },
  messages: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  emptyMessages: {
    paddingVertical: 18,
  },
  messageRow: {
    alignSelf: 'flex-start',
    maxWidth: '82%',
    marginTop: 12,
  },
  messageRowOwn: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  messageGrouped: {
    marginTop: 4,
  },
  bubble: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 22,
  },
  bubblePartner: {
    backgroundColor: colors.partnerBubble,
    borderBottomLeftRadius: 7,
  },
  bubbleOwn: {
    borderBottomRightRadius: 7,
  },
  timeOwn: {
    marginRight: 5,
    marginTop: 4,
  },
  timePartner: {
    marginLeft: 5,
    marginTop: 4,
  },
  footer: {
    paddingTop: 8,
    paddingHorizontal: 15,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.background,
  },
  reactionBar: {
    gap: 8,
    paddingBottom: 10,
  },
  reaction: {
    width: 46,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  reactionEmoji: {
    fontSize: 20,
    lineHeight: 24,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  messageInput: {
    flex: 1,
    minHeight: 50,
    maxHeight: 92,
    paddingVertical: 12,
  },
  sendButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: colors.ink,
  },
  disabled: {
    opacity: 0.45,
  },
  actions: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 12,
  },
  primaryAction: {
    flex: 1,
  },
  nextButton: {
    minWidth: 94,
  },
  creditLink: {
    alignItems: 'center',
    paddingTop: 9,
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(17,17,24,0.35)',
  },
  sheet: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 28,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    backgroundColor: colors.background,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 3,
    backgroundColor: '#D9D7DE',
    marginBottom: 18,
  },
  sheetTitle: {
    marginBottom: 16,
  },
  sheetAction: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomColor: colors.line,
    borderBottomWidth: 1,
  },
  sheetButton: {
    marginTop: 16,
  },
  reportHint: {
    marginTop: -8,
    marginBottom: 12,
  },
  reasonList: {
    gap: 8,
    paddingVertical: 6,
  },
  reportInput: {
    minHeight: 88,
    textAlignVertical: 'top',
    marginTop: 14,
    marginBottom: 14,
  },
  dialogOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(17,17,24,0.48)',
  },
  dialog: {
    width: '100%',
    maxWidth: 340,
    padding: 22,
    borderRadius: radii.card,
    backgroundColor: colors.background,
  },
  dialogText: {
    marginTop: 10,
    marginBottom: 20,
  },
  dialogButton: {
    marginBottom: 10,
  },
});
