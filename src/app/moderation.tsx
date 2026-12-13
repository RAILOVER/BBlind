import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { InkBadge, InkButton, InkCard, PaperGrain } from '@/components/InkUI';
import { useApp } from '@/store/AppContext';
import { theme } from '@/theme';

export default function ModerationQueueScreen() {
  const { reports, updateReportStatus } = useApp();

  return (
    <SafeAreaView style={styles.safe}>
      <PaperGrain />
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <Text style={styles.title}>FILE DE MODÉRATION</Text>
        <InkBadge label={`${reports.length}`} inverted />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {reports.length === 0 ? (
          <InkCard>
            <Text style={styles.empty}>Aucun signalement en attente.</Text>
          </InkCard>
        ) : (
          reports.map((rep) => (
            <InkCard key={rep.id} style={styles.card}>
              <View style={styles.topRow}>
                <Text style={styles.user}>@{rep.reportedUsername}</Text>
                <InkBadge
                  label={rep.status.toUpperCase()}
                  inverted={rep.status === 'pending' || rep.status === 'banned'}
                />
              </View>
              <Text style={styles.reason}>Motif : {rep.reason}</Text>
              {rep.details ? <Text style={styles.details}>{rep.details}</Text> : null}
              <Text style={styles.date}>
                {new Date(rep.createdAt).toLocaleString('fr-FR')}
              </Text>

              {rep.status === 'pending' && (
                <View style={styles.actions}>
                  <InkButton
                    label="Bannir"
                    compact
                    onPress={() => updateReportStatus(rep.id, 'banned')}
                    style={{ flex: 1 }}
                  />
                  <InkButton
                    label="Ignorer"
                    variant="secondary"
                    compact
                    onPress={() => updateReportStatus(rep.id, 'dismissed')}
                    style={{ flex: 1 }}
                  />
                </View>
              )}
            </InkCard>
          ))
        )}
      </ScrollView>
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
    padding: theme.spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.ink,
    backgroundColor: theme.colors.white,
    gap: 10,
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
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 0.8,
  },
  content: {
    padding: theme.spacing.lg,
    gap: 12,
  },
  empty: {
    fontSize: 14,
    color: theme.colors.inkMuted,
    textAlign: 'center',
  },
  card: {
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  user: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  reason: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.ink,
    textTransform: 'uppercase',
  },
  details: {
    fontSize: 13,
    color: theme.colors.inkMuted,
    lineHeight: 18,
  },
  date: {
    fontSize: 11,
    color: theme.colors.inkFaint,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
});
