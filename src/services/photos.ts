import { Platform } from 'react-native';
import type { ImagePickerAsset } from 'expo-image-picker';
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type Photo = Database['public']['Tables']['photos']['Row'] & { signedUrl: string };

const maxPhotoBytes = 5 * 1024 * 1024;
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

function makeUuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16);
    return (character === 'x' ? random : (random & 0x3) | 0x8).toString(16);
  });
}

async function photoBody(uri: string) {
  const response = await fetch(uri);
  if (!response.ok) throw new Error('photo_read_failed');
  return Platform.OS === 'web' ? response.blob() : response.arrayBuffer();
}

async function signedPhoto(path: string, photo?: Database['public']['Tables']['photos']['Row']) {
  const { data, error } = await supabase.storage.from('photos').createSignedUrl(path, 3600);
  if (error) throw error;
  return { ...(photo ?? { storage_path: path }), signedUrl: data.signedUrl } as Photo;
}

export async function loadOwnPhotos(userId: string): Promise<Photo[]> {
  const { data, error } = await supabase
    .from('photos')
    .select('*')
    .eq('user_id', userId)
    .order('position');
  if (error) throw error;
  return Promise.all(data.map((photo) => signedPhoto(photo.storage_path, photo)));
}

export async function loadVisiblePhotos(ownerId: string): Promise<Photo[]> {
  const { data, error } = await supabase.rpc('get_visible_photos', { p_owner: ownerId });
  if (error) throw error;
  return Promise.all(
    data.map((photo) =>
      signedPhoto(photo.storage_path, {
        id: photo.storage_path,
        user_id: ownerId,
        position: photo.photo_position,
        storage_path: photo.storage_path,
        created_at: '',
      })
    )
  );
}

export async function uploadOwnPhoto(
  userId: string,
  asset: ImagePickerAsset,
  existing: Database['public']['Tables']['photos']['Row'][]
) {
  if (existing.length >= 3) throw new Error('photo_limit');
  const mimeType = (asset.mimeType ?? 'image/jpeg').toLowerCase();
  if (!imageTypes.has(mimeType)) throw new Error('unsupported_photo_type');
  if (asset.fileSize && asset.fileSize > maxPhotoBytes) throw new Error('photo_too_large');

  const body = await photoBody(asset.uri);
  const size = body instanceof Blob ? body.size : body.byteLength;
  if (size > maxPhotoBytes) throw new Error('photo_too_large');

  const used = new Set(existing.map((photo) => photo.position));
  const position = [0, 1, 2].find((candidate) => !used.has(candidate));
  if (position === undefined) throw new Error('photo_limit');

  const path = `${userId}/${makeUuid()}.jpg`;
  const { error: uploadError } = await supabase.storage.from('photos').upload(path, body, {
    contentType: mimeType,
    upsert: false,
  });
  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from('photos')
    .insert({ position, storage_path: path })
    .select('*')
    .single();
  if (error) {
    await supabase.storage.from('photos').remove([path]);
    throw error;
  }
  return signedPhoto(path, data);
}

export async function deleteOwnPhoto(userId: string, photo: Photo) {
  const { error: storageError } = await supabase.storage.from('photos').remove([photo.storage_path]);
  if (storageError) throw storageError;
  const { error } = await supabase
    .from('photos')
    .delete()
    .eq('id', photo.id)
    .eq('user_id', userId);
  if (error) throw error;
}
