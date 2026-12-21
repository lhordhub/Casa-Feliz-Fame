export type Role = 'guest' | 'superhost' | 'co_host'

export interface Profile {
  id: string
  email: string
  username: string | null
  full_name: string | null
  phone: string | null
  avatar_path?: string | null
  role: Role
  is_active: boolean
}
