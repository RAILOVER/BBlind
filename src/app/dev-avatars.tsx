import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar3D } from '@/features/avatar/Avatar3D';
import { AvatarMood, DEFAULT_AVATAR, randomAvatar } from '@/features/avatar/types';

const moods: AvatarMood[] = ['idle', 'happy', 'laugh', 'love', 'shock', 'wink'];

export default function DevAvatarsScreen() {
  const avatars = useMemo(() => [DEFAULT_AVATAR, ...Array.from({ length: 8 }, randomAvatar)], []);
  const [moodOffset, setMoodOffset] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setMoodOffset((offset) => (offset + 1) % moods.length);
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <Text style={styles.eyebrow}>B•BLIND / V2</Text>
          <Text style={styles.title}>Meet your{"\n"}new face.</Text>
          <Text style={styles.subtitle}>A little more you, in every conversation.</Text>
        </View>

        <View style={styles.darkPanel}>
          <View style={styles.panelHeader}>
            <View>
              <Text style={styles.darkEyebrow}>THE AVATAR STUDIO</Text>
              <Text style={styles.darkTitle}>Your look, in 3D</Text>
            </View>
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          </View>
          <View style={styles.avatarGrid}>
            {avatars.map((avatar, index) => (
              <View key={index} style={styles.avatarTile}>
                <View style={styles.avatarStage}>
                  <Avatar3D spec={avatar} size={88} />
                </View>
                <Text style={styles.avatarLabel}>
                  {index === 0 ? 'YOUR START' : `LOOK ${String(index).padStart(2, '0')}`}
                </Text>
                <Text style={styles.avatarDetail}>
                  {avatar.hair} · {avatar.top}
                </Text>
              </View>
            ))}
          </View>
          <Text style={styles.panelFootnote}>A face that feels like yours. Nothing to upload.</Text>
        </View>

        <View style={styles.lightPanel}>
          <View style={styles.lightHeading}>
            <View>
              <Text style={styles.lightEyebrow}>SAY IT WITHOUT WORDS</Text>
              <Text style={styles.lightTitle}>Every kind of feeling.</Text>
            </View>
            <Text style={styles.sparkle}>✳</Text>
          </View>
          <View style={styles.moodRow}>
            {moods.map((mood, index) => {
              const activeMood = moods[(index + moodOffset) % moods.length];
              return (
                <View key={mood} style={styles.moodTile}>
                  <Avatar3D
                    spec={{ ...DEFAULT_AVATAR, eyewear: 'none' }}
                    mood={activeMood}
                    size={56}
                  />
                  <Text style={styles.moodLabel}>{activeMood}</Text>
                </View>
              );
            })}
          </View>
          <Text style={styles.moodFootnote}>Expressions shift with the moment.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0B0B12',
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 42,
    gap: 18,
  },
  intro: {
    paddingHorizontal: 6,
    paddingBottom: 2,
  },
  eyebrow: {
    color: '#A69AAD',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 10,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -1.4,
    lineHeight: 36,
  },
  subtitle: {
    color: '#A9A5B3',
    fontSize: 13,
    marginTop: 8,
  },
  darkPanel: {
    padding: 16,
    borderRadius: 24,
    backgroundColor: '#0B0B12',
    borderWidth: 1,
    borderColor: '#262332',
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  darkEyebrow: {
    color: '#9992A5',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.7,
  },
  darkTitle: {
    color: '#F8F4F6',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginTop: 3,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#22202D',
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#7CD9B2',
  },
  liveText: {
    color: '#C7C1CF',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  avatarTile: {
    width: '31.5%',
    alignItems: 'center',
  },
  avatarStage: {
    width: 94,
    height: 94,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 20,
    backgroundColor: '#191824',
  },
  avatarLabel: {
    color: '#F5F0F4',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 7,
  },
  avatarDetail: {
    color: '#8E8998',
    fontSize: 9,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  panelFootnote: {
    color: '#8E8998',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 17,
  },
  lightPanel: {
    paddingHorizontal: 16,
    paddingTop: 17,
    paddingBottom: 15,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
  },
  lightHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  lightEyebrow: {
    color: '#908593',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.55,
  },
  lightTitle: {
    color: '#201C28',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginTop: 3,
  },
  sparkle: {
    color: '#D45C90',
    fontSize: 24,
  },
  moodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  moodTile: {
    alignItems: 'center',
    width: '16.2%',
  },
  moodLabel: {
    color: '#6C6572',
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'capitalize',
    marginTop: 4,
  },
  moodFootnote: {
    color: '#98919D',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 12,
  },
});
