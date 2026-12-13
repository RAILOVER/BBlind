import { Platform } from 'react-native';

export const REVENUECAT_PRODUCTS = {
  UNILATERAL_REVEAL: 'bblind_unilateral_reveal_1photo',
} as const;

const iosKey = process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '';
const androidKey = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '';

export const isRevenueCatConfigured =
  Platform.OS !== 'web' &&
  ((Platform.OS === 'ios' && Boolean(iosKey) && !iosKey.includes('YOUR_')) ||
    (Platform.OS === 'android' && Boolean(androidKey) && !androidKey.includes('YOUR_')));

let initialized = false;

export async function initRevenueCat(appUserId?: string): Promise<void> {
  if (initialized || !isRevenueCatConfigured) return;
  try {
    const Purchases = (await import('react-native-purchases')).default;
    const apiKey = Platform.OS === 'ios' ? iosKey : androidKey;
    Purchases.configure({ apiKey, appUserID: appUserId });
    initialized = true;
  } catch {
    // Running in Expo Go or web without native RevenueCat binary: fallback to demo IAP flow
  }
}

export interface PurchaseResult {
  success: boolean;
  demoMode: boolean;
  transactionId: string;
  error?: string;
}

export async function purchaseProduct(productId: string): Promise<PurchaseResult> {
  if (!isRevenueCatConfigured) {
    return {
      success: true,
      demoMode: true,
      transactionId: `demo_tx_${Date.now()}`,
    };
  }

  try {
    const Purchases = (await import('react-native-purchases')).default;
    const offerings = await Purchases.getOfferings();
    const pkg = offerings.current?.availablePackages.find(
      (p) => p.product.identifier === productId
    );
    if (!pkg) {
      return {
        success: false,
        demoMode: false,
        transactionId: '',
        error: 'Produit introuvable dans RevenueCat.',
      };
    }
    const { transaction } = await Purchases.purchasePackage(pkg);
    return {
      success: true,
      demoMode: false,
      transactionId: transaction?.transactionIdentifier ?? `rc_${Date.now()}`,
    };
  } catch (err: any) {
    if (err?.userCancelled) {
      return { success: false, demoMode: false, transactionId: '', error: 'Achat annulé.' };
    }
    return {
      success: false,
      demoMode: false,
      transactionId: '',
      error: err?.message ?? 'Erreur lors de l’achat.',
    };
  }
}

export async function restorePurchases(): Promise<string[]> {
  if (!isRevenueCatConfigured) return [];
  try {
    const Purchases = (await import('react-native-purchases')).default;
    const info = await Purchases.restorePurchases();
    return Object.keys(info.entitlements.active);
  } catch {
    return [];
  }
}
