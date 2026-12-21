import { supabase } from '../lib/supabase'

const BUCKET = 'avatars'

export function avatarUrl(path: string) {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

export async function uploadAvatar(userId: string, image: Blob, previousPath: string | null | undefined) {
  const path = `${userId}/${Date.now()}.jpg`
  const upload = await supabase.storage.from(BUCKET).upload(path, image, { contentType: 'image/jpeg', cacheControl: '31536000' })
  if (upload.error) throw new Error('Could not upload the photo. Please try again.')

  const update = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId)
  if (update.error) {
    await supabase.storage.from(BUCKET).remove([path])
    throw new Error('Could not save the photo. Make sure the latest database update was run, then try again.')
  }
  if (previousPath) await supabase.storage.from(BUCKET).remove([previousPath])
}

export async function removeAvatar(userId: string, previousPath: string | null | undefined) {
  const update = await supabase.from('profiles').update({ avatar_path: null }).eq('id', userId)
  if (update.error) throw new Error('Could not remove the photo. Please try again.')
  if (previousPath) await supabase.storage.from(BUCKET).remove([previousPath])
}
