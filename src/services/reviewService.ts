import { supabase } from '../lib/supabase'

const KNOWN = ['22023', '42501']

export async function submitReview(bookingId: string, rating: number, comment: string) {
  const { error } = await supabase.rpc('submit_review', {
    p_booking_id: bookingId,
    p_rating: rating,
    p_comment: comment.trim() || null,
  })
  if (error) {
    throw new Error(KNOWN.includes(error.code) ? error.message : 'Could not save your review. Please try again.')
  }
}

export interface AdminReview {
  id: string
  rating: number
  comment: string | null
  created_at: string
  is_hidden: boolean
  profiles: { full_name: string | null; email: string } | null
  bookings: { reference: string } | null
}

export async function fetchAllReviews(): Promise<AdminReview[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select('id, rating, comment, created_at, is_hidden, profiles(full_name, email), bookings(reference)')
    .order('created_at', { ascending: false })
  if (error) throw new Error('Could not load reviews. Please try again.')
  return (data ?? []) as unknown as AdminReview[]
}

export async function setReviewHidden(id: string, hidden: boolean) {
  const { error } = await supabase.rpc('set_review_hidden', { p_review_id: id, p_hidden: hidden })
  if (error) throw new Error('Could not update the review. Please try again.')
}
