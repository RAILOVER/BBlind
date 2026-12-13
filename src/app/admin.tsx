import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { AvatarThumb } from '@/features/avatar/AvatarThumb';
import { DEFAULT_AVATAR } from '@/features/avatar/types';
import {
  checkAdmin,
  loadReports,
  resolveReport,
  type AdminReport,
} from '@/services/moderation';
import { frenchError } from '@/lib/errors';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/Icons';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { colors } from '@/ui/theme';

interface RecentMessage {
  sender_id: string;
  body: string;
  flagged?: boolean;
  created_at?: string;
}

function reasonLabel(reason: string) {
  const labels: Record<string, string> = {
    harassment: 'Harcèlement',
    sexual: 'Contenu sexuel',
    hate: 'Haine',
    spam: 'Spam',
    underage: 'Mineur·e',
    other: 'Autre',
  };
  return labels[reason] ?? reason;
}

export default function AdminScreen() {
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [action, setAction] = useState<{ id: string; type: 'dismiss' | 'ban' } | null>(null);
  const [busy, setBusy] = useState(false);
  const { show } = useToast();

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const isAdmin = await checkAdmin();
      setAuthorized(isAdmin);
      if (!isAdmin) {
        router.replace('/(tabs)/profile');
        return;
      }
      setReports(await loadReports());
    } catch (error) {
      setAuthorized(false);
      show(frenchError(error));
      router.replace('/(tabs)/profile');
    } finally {
      setLoading(false);
    }
  }, [show]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );

  const resolve = async () => {
    if (!action) return;
    setBusy(true);
    try {
      await resolveReport(action.id, action.type);
      show(action.type === 'ban' ? 'Compte banni et signalement traité.' : 'Signalement classé sans suite.');
      setAction(null);
      await refresh();
    } catch (error) {
      show(frenchError(error));
    } finally {
      setBusy(false);
    }
  };

  if (loading || authorized === null) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  return (
    <Screen contentStyle={styles.content}>
      <Pressable onPress={() => router.back()} style={styles.back}>
        <Icon name="back" />
      </Pressable>
      <Text variant="caption" color={colors.muted}>Espace réservé à l’équipe</Text>
      <Text variant="title" style={styles.title}>Signalements</Text>
      <Text variant="body" color={colors.muted} style={styles.subtitle}>
        Examine les échanges avec attention avant de prendre une décision.
      </Text>
      {reports.length ? (
        reports.map((report) => {
          const recent = Array.isArray(report.recent_messages)
            ? (report.recent_messages as unknown as RecentMessage[])
            : [];
          return (
            <Card key={report.id} style={styles.reportCard}>
              <View style={styles.reportHeader}>
                <AvatarThumb spec={DEFAULT_AVATAR} size={42} />
                <View style={styles.reportInfo}>
                  <Text variant="body" style={styles.reportName}>{report.reported_name}</Text>
                  <Text variant="caption" color={colors.muted}>
                    Signalé par {report.reporter_name} · {reasonLabel(report.reason)}
                  </Text>
                </View>
                {report.reported_banned ? (
                  <View style={styles.banned}><Text variant="caption" color={colors.danger}>Banni</Text></View>
                ) : null}
              </View>
              {report.details ? (
                <Text variant="body" style={styles.details}>{report.details}</Text>
              ) : null}
              {recent.length ? (
                <View style={styles.messageList}>
                  {recent.slice(-8).map((message, index) => (
                    <View key={`${message.sender_id}-${index}`} style={styles.recentMessage}>
                      <Text variant="caption" color={colors.muted}>
                        {message.sender_id === report.reported_id ? report.reported_name : 'Autre personne'}
                      </Text>
                      <Text variant="caption" style={styles.messageBody}>{message.body}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
              {report.status === 'open' ? (
                <View style={styles.reportActions}>
                  <Button
                    title="Classer sans suite"
                    kind="outline"
                    compact
                    onPress={() => setAction({ id: report.id, type: 'dismiss' })}
                    style={styles.reportAction}
                  />
                  <Button
                    title="Bannir"
                    kind="danger"
                    compact
                    onPress={() => setAction({ id: report.id, type: 'ban' })}
                    style={styles.reportAction}
                  />
                </View>
              ) : (
                <Text variant="caption" color={colors.muted} style={styles.resolved}>
                  Signalement traité
                </Text>
              )}
            </Card>
          );
        })
      ) : (
        <View style={styles.empty}>
          <Icon name="shield" size={32} color="#B7B5BF" />
          <Text variant="body" color={colors.muted}>Aucun signalement pour le moment.</Text>
        </View>
      )}
      <Modal
        transparent
        visible={action !== null}
        animationType="fade"
        onRequestClose={() => setAction(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text variant="heading">
              {action?.type === 'ban' ? 'Bannir ce compte ?' : 'Classer ce signalement ?'}
            </Text>
            <Text variant="body" color={colors.muted} style={styles.modalText}>
              {action?.type === 'ban'
                ? 'La personne ne pourra plus accéder à BBlind.'
                : 'Le signalement sera marqué comme traité sans autre action.'}
            </Text>
            <Button
              title={action?.type === 'ban' ? 'Confirmer le bannissement' : 'Classer sans suite'}
              kind={action?.type === 'ban' ? 'danger' : 'primary'}
              onPress={() => void resolve()}
              loading={busy}
              style={styles.modalAction}
            />
            <Button
              title="Annuler"
              kind="soft"
              onPress={() => setAction(null)}
              disabled={busy}
            />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  content: {
    paddingTop: 16,
  },
  back: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: colors.surface,
    marginBottom: 22,
  },
  title: {
    marginTop: 5,
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 20,
  },
  reportCard: {
    padding: 16,
    marginBottom: 14,
    shadowOpacity: 0.045,
  },
  reportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reportInfo: {
    flex: 1,
    minWidth: 0,
  },
  reportName: {
    fontWeight: '700',
  },
  banned: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#FFF0F1',
  },
  details: {
    marginTop: 12,
  },
  messageList: {
    gap: 8,
    marginTop: 14,
    padding: 12,
    borderRadius: 18,
    backgroundColor: colors.surface,
  },
  recentMessage: {
    gap: 2,
  },
  messageBody: {
    color: colors.ink,
  },
  reportActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  reportAction: {
    flex: 1,
  },
  resolved: {
    marginTop: 12,
  },
  empty: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'rgba(17,17,24,0.48)',
  },
  modal: {
    width: '100%',
    maxWidth: 340,
    padding: 22,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
  },
  modalText: {
    marginTop: 10,
    marginBottom: 20,
  },
  modalAction: {
    marginBottom: 10,
  },
});
