export type PaymentRecordStatus = 'submitted' | 'verified' | 'rejected'

export interface Payment {
  id: string
  method: 'onsite' | 'online'
  amount: number
  provider: string | null
  reference_number: string | null
  proof_path: string | null
  status: PaymentRecordStatus
  submitted_at: string
  reviewed_at: string | null
  rejection_reason: string | null
}

export interface PaymentAccount {
  id: string
  provider: string
  account_name: string
  account_number: string
  qr_path: string | null
  instructions: string | null
  is_active: boolean
  sort_order: number
}
