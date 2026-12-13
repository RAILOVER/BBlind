import { create } from 'zustand';
import {
  loadOwnProfile,
  updateOwnProfile,
  type Profile,
  type OwnProfileUpdate,
} from '@/services/profile';

interface ProfileState {
  profile: Profile | null;
  loading: boolean;
  load: (userId: string) => Promise<void>;
  update: (userId: string, values: OwnProfileUpdate) => Promise<Profile>;
  clear: () => void;
}

export const useProfileStore = create<ProfileState>((set) => ({
  profile: null,
  loading: false,
  load: async (userId) => {
    set({ loading: true });
    try {
      const profile = await loadOwnProfile(userId);
      set({ profile });
    } finally {
      set({ loading: false });
    }
  },
  update: async (userId, values) => {
    const profile = await updateOwnProfile(userId, values);
    set({ profile });
    return profile;
  },
  clear: () => set({ profile: null, loading: false }),
}));
