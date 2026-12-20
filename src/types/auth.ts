export type Role = 'guest' | 'superhost' | 'co_host'

export interface Profile {
  id: string
  email: string
  full_name: string | null
  phone: string | null
  role: Role
  is_active: boolean
}
