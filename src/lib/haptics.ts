import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export function pressHaptic() {
  if (Platform.OS !== 'web') {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }
}
