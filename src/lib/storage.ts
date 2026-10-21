import { supabase } from './supabase';

/**
 * Uploads a file to a specified Supabase bucket.
 * @param bucket The name of the storage bucket ('chat-media', 'avatars', 'status-media', 'channel-media')
 * @param file The File object to upload
 * @returns The public URL of the uploaded file
 */
export async function uploadFile(bucket: string, file: File): Promise<string | null> {
  try {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file);

    if (uploadError) {
      throw uploadError;
    }

    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return data.publicUrl;
  } catch (error) {
    console.error('Error uploading file:', error);
    return null;
  }
}
