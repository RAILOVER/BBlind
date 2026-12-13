import { Platform } from 'react-native';

type PurchasesSdk = typeof import('react-native-purchases').default;

let purchasesSdk: PurchasesSdk | null = null;
let purchasesSdkPromise: Promise<PurchasesSdk> | null = null;
let configurePromise: Promise<void> | null = null;
let configuredUserId: string | null = null;

function apiKeyForPlatform() {
  if (Platform.OS === 'ios') return process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '';
  if (Platform.OS === 'android') return process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '';
  return '';
}

export function purchasesAvailable() {
  const key = apiKeyForPlatform();
  return (Platform.OS === 'ios' || Platform.OS === 'android') &&
    (key.startsWith('appl_') || key.startsWith('goog_'));
}

async function sdkForUser(userId: string) {
  if (!purchasesAvailable()) return null;
  if (!purchasesSdk) {
    purchasesSdkPromise ??= import('react-native-purchases').then((module) => module.default);
    purchasesSdk = await purchasesSdkPromise;
  }

  if (configuredUserId === userId) return purchasesSdk;
  if (!configuredUserId) {
    configurePromise ??= Promise.resolve().then(() => {
      purchasesSdk?.configure({ apiKey: apiKeyForPlatform(), appUserID: userId });
      configuredUserId = userId;
    });
    try {
      await configurePromise;
    } catch (error) {
      configurePromise = null;
      throw error;
    }
    if (configuredUserId === userId) return purchasesSdk;
  }
  if (configuredUserId !== userId) {
    await purchasesSdk.logIn(userId);
    configuredUserId = userId;
  }
  return purchasesSdk;
}

export async function loadProductPrice(userId: string, productId: string) {
  const sdk = await sdkForUser(userId);
  if (!sdk) return null;
  const products = await sdk.getProducts([productId], sdk.PURCHASE_TYPE.INAPP);
  return products.find((product) => product.identifier === productId)?.priceString ?? null;
}

export async function purchaseAndWait(
  userId: string,
  productId: string,
  grantVisibleOnServer: () => Promise<boolean>
): Promise<'unavailable' | 'granted' | 'pending'> {
  const sdk = await sdkForUser(userId);
  if (!sdk) return 'unavailable';
  const products = await sdk.getProducts([productId], sdk.PURCHASE_TYPE.INAPP);
  const product = products.find((candidate) => candidate.identifier === productId);
  if (!product) throw new Error('product_unavailable');
  await sdk.purchaseStoreProduct(product);

  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (await grantVisibleOnServer()) return 'granted';
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  return 'pending';
}
