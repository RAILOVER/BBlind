import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { InkButton, InkCard } from '@/components/InkUI';
import { ModerationReport } from '@/types';
import { theme } from '@/theme';

const REASONS: { key: ModerationReport['reason']; label: string }[] = [
  { key: 'harassment', label: 'Harcèlement / insultes' },
  { key: 'inappropriate', label: 'Contenu inapproprié' },
  { key: 'spam', label: 'Spam / arnaque' },
  { key: 'underage', label: 'Utilisateur mineur' },
  { key: 'other', label: 'Autre motif' },
];

interface ReportModalProps {
  visible: boolean;
  username: string;
  onClose: () => void;
  onSubmit: (reason: ModerationReport['reason'], details: string, alsoBlock: boolean) => void;
}

export function ReportModal({ visible, username, onClose, onSubmit }: ReportModalProps) {
  const [reason, setReason] = useState<ModerationReport['reason']>('harassment');
  const [details, setDetails] = useState('');

  const handleSend = (alsoBlock: boolean) => {
    onSubmit(reason, details.trim(), alsoBlock);
    setDetails('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <InkCard style={styles.sheet}>
          <Text style={styles.title}>SIGNALER {username.toUpperCase()}</Text>
          <Text style={styles.sub}>
            Le signalement est envoyé dans la file de modération BBlind.
          </Text>

          <View style={styles.reasons}>
            {REASONS.map((r) => {
              const active = reason === r.key;
              return (
                <Pressable
                  key={r.key}
                  onPress={() => setReason(r.key)}
                  style={[styles.reasonPill, active && styles.reasonPillActive]}
                >
                  <Text style={[styles.reasonText, active && styles.reasonTextActive]}>
                    {r.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            value={details}
            onChangeText={setDetails}
            placeholder="Détails supplémentaires (optionnel)..."
            placeholderTextColor={theme.colors.inkFaint}
            multiline
            numberOfLines={3}
            style={styles.input}
          />

          <View style={styles.actions}>
            <InkButton
              label="Signaler & Bloquer"
              onPress={() => handleSend(true)}
            />
            <InkButton
              label="Signaler seulement"
              variant="secondary"
              compact
              onPress={() => handleSend(false)}
            />
            <InkButton label="Annuler" variant="ghost" compact onPress={onClose} />
          </View>
        </InkCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: theme.colors.overlay,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  sheet: {
    gap: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 0.8,
  },
  sub: {
    fontSize: 12,
    color: theme.colors.inkMuted,
  },
  reasons: {
    gap: 6,
  },
  reasonPill: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: theme.colors.paperAlt,
  },
  reasonPillActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  reasonText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.ink,
  },
  reasonTextActive: {
    color: theme.colors.white,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: 12,
    minHeight: 74,
    textAlignVertical: 'top',
    color: theme.colors.ink,
    backgroundColor: theme.colors.paperAlt,
    fontSize: 13,
  },
  actions: {
    gap: 8,
    marginTop: 4,
  },
});
