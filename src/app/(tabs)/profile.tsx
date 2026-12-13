import React, { useCallback, useState } from 'react';
import { Modal, Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Avatar3D } from '@/features/avatar/Avatar3D';
import { AvatarThumb } from '@/features/avatar/AvatarThumb';
import { normalizeAvatar } from '@/features/avatar/types';
import { PhotoManager } from '@/features/profile/PhotoManager';
import { deleteAccount, redeemReferral, saveEmailAccount } from '@/services/account';
import { checkAdmin, loadBlocks, unblockUser } from '@/services/moderation';
import { frenchError } from '@/lib/errors';
import { useSessionStore } from '@/stores/session';
import { useProfileStore } from '@/stores/profile';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/Icons';
import { Input } from '@/ui/Input';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { colors } from '@/ui/theme';

type BlockedPerson = Awaited<ReturnType<typeof loadBlocks>>[number];

export default function ProfileScreen() {
  const session = useSessionStore((state) => state.session);
  const userId = useSessionStore((state) => state.userId);
  const profile = useProfileStore((state) => state.profile);
  const updateProfile = useProfileStore((state) => state.update);
  const refreshProfile = useProfileStore((state) => state.load);
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [email, setEmail] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [blocked, setBlocked] = useState<BlockedPerson[]>([]);
  const [admin, setAdmin] = useState(false);
  const [savingBio, setSavingBio] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { show } = useToast();

  useFocusEffect(
    useCallback(() => {
      if (!userId) return undefined;
      let active = true;
      void loadBlocks(userId)
        .then((items) => {
          if (active) setBlocked(items);
        })
        .catch((error) => {
          if (active) show(frenchError(error));
        });
      void checkAdmin()
        .then((isAdmin) => {
          if (active) setAdmin(isAdmin);
        })
        .catch(() => {
          if (active) setAdmin(false);
        });
      return () => {
        active = false;
      };
    }, [show, userId])
  );

  const saveBio = async () => {
    if (!userId) return;
    setSavingBio(true);
    try {
      await updateProfile(userId, { bio: bio.trim() });
      show('Présentation mise à jour.');
    } catch (error) {
      show(frenchError(error));
    } finally {
      setSavingBio(false);
    }
  };

  const convertAccount = async () => {
    if (!email.trim()) {
      show('Saisis une adresse e-mail valide.');
      return;
    }
    setSavingEmail(true);
    try {
      await saveEmailAccount(email);
      setEmail('');
      show('Vérifie ta boîte mail pour confirmer ton adresse.');
    } catch (error) {
      show(frenchError(error));
    } finally {
      setSavingEmail(false);
    }
  };

  const shareReferral = async () => {
    if (!profile?.referral_code) return;
    const message = `Rejoins-moi sur BBlind. Mon code d’invitation : ${profile.referral_code}`;
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(message);
        show('Code d’invitation copié.');
      } else {
        await Share.share({ message });
      }
    } catch (error) {
      show(frenchError(error));
    }
  };

  const applyReferral = async () => {
    if (!referralCode.trim()) {
      show('Saisis un code de parrainage.');
      return;
    }
    if (!userId) return;
    setRedeeming(true);
    try {
      await redeemReferral(referralCode);
      setReferralCode('');
      await refreshProfile(userId);
      show('Code de parrainage activé.');
    } catch (error) {
      show(frenchError(error));
    } finally {
      setRedeeming(false);
    }
  };

  const removeBlock = async (blockedId: string) => {
    try {
      await unblockUser(blockedId);
      setBlocked((items) => items.filter((item) => item.blocked_id !== blockedId));
      show('Utilisateur débloqué.');
    } catch (error) {
      show(frenchError(error));
    }
  };

  const confirmDelete = async () => {
    if (!userId) return;
    setDeleting(true);
    try {
      await deleteAccount(userId);
      setDeleteOpen(false);
      router.replace('/(onboarding)/welcome');
    } catch (error) {
      show(frenchError(error));
    } finally {
      setDeleting(false);
    }
  };

  const avatar = normalizeAvatar(profile?.avatar);

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.profileHeader}>
        <View style={styles.avatarWrap}>
          <View style={styles.avatarBlob} />
          <Avatar3D spec={avatar} size={108} />
        </View>
        <View style={styles.headerInfo}>
          <Text variant="caption" color={colors.muted}>Ton espace</Text>
          <Text variant="title" numberOfLines={1}>{profile?.username ?? 'Profil'}</Text>
          <Pressable onPress={() => router.push('/edit-avatar')} style={styles.editLink}>
            <Text variant="caption">Modifier mon avatar</Text>
            <Icon name="sparkle" size={15} color="#ED1876" />
          </Pressable>
        </View>
      </View>

      <Card style={styles.bioCard}>
        <Text variant="heading">Quelques mots sur toi</Text>
        <Input
          value={bio}
          onChangeText={setBio}
          placeholder="Ce que tu aimes, ce qui te fait rire…"
          multiline
          maxLength={160}
          style={styles.bioInput}
        />
        <View style={styles.bioFooter}>
          <Text variant="caption" color={colors.muted}>{bio.length}/160</Text>
          <Button title="Enregistrer" compact onPress={() => void saveBio()} loading={savingBio} />
        </View>
      </Card>

      {userId ? <PhotoManager userId={userId} /> : null}

      <Card style={styles.referralCard}>
        <View style={styles.referralHeading}>
          <View style={styles.referralIcon}>
            <Icon name="heart" size={20} color="#ED1876" />
          </View>
          <View style={styles.referralCopy}>
            <Text variant="heading">Invite tes proches</Text>
            <Text variant="caption" color={colors.muted}>
              Débloque des styles à 3, 10 et 25 parrainages.
            </Text>
          </View>
        </View>
        <View style={styles.codeRow}>
          <View style={styles.codeBox}>
            <Text variant="heading">{profile?.referral_code ?? '—'}</Text>
          </View>
          <Button title="Partager" compact onPress={() => void shareReferral()} />
        </View>
        <View style={styles.redeemRow}>
          <Input
            value={referralCode}
            onChangeText={setReferralCode}
            placeholder="Code d’invitation"
            autoCapitalize="characters"
            style={styles.redeemInput}
          />
          <Button title="Utiliser" compact kind="outline" onPress={() => void applyReferral()} loading={redeeming} />
        </View>
      </Card>

      <Card style={styles.accountCard}>
        <Text variant="heading">Sauvegarder mon compte</Text>
        <Text variant="caption" color={colors.muted} style={styles.accountHint}>
          Ajoute une adresse e-mail pour retrouver ton profil sur un autre appareil.
        </Text>
        {session?.user.email ? (
          <View style={styles.emailSaved}>
            <Icon name="shield" size={19} color={colors.success} />
            <Text variant="body">{session.user.email}</Text>
          </View>
        ) : (
          <View style={styles.emailRow}>
            <Input
              value={email}
              onChangeText={setEmail}
              placeholder="adresse@exemple.fr"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.emailInput}
            />
            <Button title="Lier" compact onPress={() => void convertAccount()} loading={savingEmail} />
          </View>
        )}
        <Text variant="caption" color={colors.muted} style={styles.confirmHint}>
          Un e-mail de confirmation sera envoyé.
        </Text>
      </Card>

      <Card style={styles.blockedCard}>
        <View style={styles.sectionHeading}>
          <Text variant="heading">Utilisateurs bloqués</Text>
          <Text variant="caption" color={colors.muted}>{blocked.length}</Text>
        </View>
        {blocked.length ? (
          blocked.map((item) => (
            <View key={item.blocked_id} style={styles.blockedRow}>
              <AvatarThumb spec={normalizeAvatar(item.profile.avatar)} size={40} />
              <Text variant="body" style={styles.blockedName} numberOfLines={1}>
                {item.profile.username ?? 'Compte indisponible'}
              </Text>
              <Pressable onPress={() => void removeBlock(item.blocked_id)}>
                <Text variant="caption" color={colors.muted}>Débloquer</Text>
              </Pressable>
            </View>
          ))
        ) : (
          <Text variant="caption" color={colors.muted} style={styles.emptyBlocked}>
            Les personnes que tu bloques apparaîtront ici.
          </Text>
        )}
      </Card>

      <View style={styles.linksCard}>
        {admin ? (
          <Pressable onPress={() => router.push('/admin')} style={styles.linkRow}>
            <Icon name="shield" size={19} />
            <Text variant="body" style={styles.linkLabel}>Modération</Text>
            <Icon name="back" size={18} color={colors.muted} />
          </Pressable>
        ) : null}
        {[
          ['Conditions d’utilisation', 'cgu'],
          ['Confidentialité', 'confidentialite'],
          ['Règles de la communauté', 'regles'],
        ].map(([label, doc]) => (
          <Pressable key={doc} onPress={() => router.push(`/legal/${doc}`)} style={styles.linkRow}>
            <Icon name="shield" size={19} color={colors.muted} />
            <Text variant="body" style={styles.linkLabel}>{label}</Text>
            <Icon name="back" size={18} color={colors.muted} />
          </Pressable>
        ))}
      </View>

      <Pressable onPress={() => setDeleteOpen(true)} style={styles.deleteButton}>
        <Text variant="caption" color={colors.danger}>Supprimer mon compte</Text>
      </Pressable>
      <Text variant="caption" align="center" color={colors.muted} style={styles.version}>
        BBlind · Des conversations, sans caméra.
      </Text>

      <Modal
        transparent
        visible={deleteOpen}
        animationType="fade"
        onRequestClose={() => setDeleteOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.deleteModal}>
            <Text variant="heading">Supprimer ton compte ?</Text>
            <Text variant="body" color={colors.muted} style={styles.deleteText}>
              Ton profil, tes photos, tes contacts et tes conversations seront définitivement supprimés.
            </Text>
            <Button
              title="Supprimer définitivement"
              onPress={() => void confirmDelete()}
              loading={deleting}
              style={styles.deleteConfirm}
            />
            <Button
              title="Annuler"
              kind="soft"
              onPress={() => setDeleteOpen(false)}
              disabled={deleting}
            />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 20,
  },
  profileHeader: {
    minHeight: 130,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarWrap: {
    width: 116,
    height: 116,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBlob: {
    position: 'absolute',
    width: 108,
    height: 96,
    borderRadius: 54,
    backgroundColor: colors.pink,
  },
  headerInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  editLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  bioCard: {
    padding: 18,
    marginTop: 12,
    shadowOpacity: 0.045,
  },
  bioInput: {
    minHeight: 88,
    textAlignVertical: 'top',
    marginTop: 12,
  },
  bioFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  referralCard: {
    padding: 18,
    marginTop: 18,
    shadowOpacity: 0.045,
  },
  referralHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  referralIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 21,
    backgroundColor: '#FFF0F5',
  },
  referralCopy: {
    flex: 1,
    gap: 2,
  },
  codeRow: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 16,
  },
  codeBox: {
    flex: 1,
    minHeight: 46,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  redeemRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  redeemInput: {
    flex: 1,
    minHeight: 46,
  },
  accountCard: {
    padding: 18,
    marginTop: 18,
    shadowOpacity: 0.045,
  },
  accountHint: {
    marginTop: 5,
  },
  emailRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 13,
  },
  emailInput: {
    flex: 1,
    minHeight: 46,
  },
  emailSaved: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#F0FDF4',
  },
  confirmHint: {
    marginTop: 8,
  },
  blockedCard: {
    padding: 18,
    marginTop: 18,
    shadowOpacity: 0.045,
  },
  sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  blockedRow: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  blockedName: {
    flex: 1,
  },
  emptyBlocked: {
    marginTop: 10,
  },
  linksCard: {
    marginTop: 14,
    paddingHorizontal: 6,
    borderRadius: 22,
    backgroundColor: colors.background,
  },
  linkRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  linkLabel: {
    flex: 1,
  },
  deleteButton: {
    alignSelf: 'center',
    paddingVertical: 18,
    paddingHorizontal: 12,
  },
  version: {
    marginBottom: 8,
  },
  modalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(17,17,24,0.48)',
  },
  deleteModal: {
    width: '100%',
    maxWidth: 350,
    padding: 22,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
  },
  deleteText: {
    marginTop: 10,
    marginBottom: 20,
  },
  deleteConfirm: {
    marginBottom: 10,
  },
});
