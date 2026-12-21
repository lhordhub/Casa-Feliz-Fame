import { supabase } from '../lib/supabase'

export interface AppNotification {
  id: string
  title: string
  body: string
  link: string | null
  created_at: string
  read_at: string | null
}

export async function fetchNotifications(): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, title, body, link, created_at, read_at')
    .order('created_at', { ascending: false })
    .limit(20)
  if (error) throw new Error('Could not load notifications.')
  return (data ?? []) as AppNotification[]
}

export async function markRead(ids: string[]) {
  if (ids.length === 0) return
  await supabase.rpc('mark_notifications_read', { p_ids: ids })
}

export async function markAllRead() {
  await supabase.rpc('mark_all_notifications_read')
}
