import { create } from 'zustand';
import { loadSkinInventory, type Skin } from '@/services/skins';

interface SkinState {
  catalog: Skin[];
  ownedSkinIds: string[];
  loading: boolean;
  load: (userId: string) => Promise<void>;
  clear: () => void;
}

export const useSkinsStore = create<SkinState>((set) => ({
  catalog: [],
  ownedSkinIds: [],
  loading: false,
  load: async (userId) => {
    set({ loading: true });
    try {
      set(await loadSkinInventory(userId));
    } finally {
      set({ loading: false });
    }
  },
  clear: () => set({ catalog: [], ownedSkinIds: [], loading: false }),
}));
