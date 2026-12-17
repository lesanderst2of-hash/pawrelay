export type PetInput = {
  species: 'cat' | 'dog'
  ageMonths: number
  sex: 'female' | 'male' | 'unknown'
  size: 'small' | 'medium' | 'large' | 'extra_large' | 'unknown'
  primaryColor: 'black' | 'brown' | 'golden' | 'yellow' | 'cream' | 'gray' | 'white' | 'unknown'
}
export type Prediction = {
  riskP: number | null
  outOfSupport?: boolean
  modelVersion: string
  mode: 'model' | 'fixture' | 'fallback'
}
export type Project = {
  id: string
  name: string
  pet: PetInput
  beneficiary: string
  budgetNote: string
  targetNetSen: number
  netSen: number
  reservedNetSen: number
  remainingNetSen: number
  availableNetSen: number
  fillGrossSen: number | null
  views7d: number
  status: 'open' | 'funded'
  revision: number
}
export type Order = {
  id: string
  projectId: string
  grossSen: number
  feeSen: number
  netSen: number
  status: 'pending' | 'paid' | 'failed' | 'expired' | 'refunded'
  expiresAt: string
  shareCode: string | null
}
export type Update = { id: string; createdAt: string; text: string }
export type Snapshot = { project: Project; updates: Update[]; pendingOrder?: Order }
export type Checkout = { order: Order; project: Project }
export type Demo = { demoId: string; projects: Project[] }
export type NewProject = Pick<Project, 'name' | 'pet' | 'beneficiary' | 'budgetNote' | 'targetNetSen'>
export type EventType =
  'impression' | 'detail_view' | 'relay_open' | 'share_click' | 'premium_view' | 'premium_select'
export type ApiFailure = { error: { code: string; message: string; retryable: boolean } }
export const colors = [
  'golden',
  'black',
  'brown',
  'yellow',
  'cream',
  'gray',
  'white',
  'unknown',
] as const
export const sizes = ['small', 'medium', 'large', 'extra_large', 'unknown'] as const
export const sexes = ['female', 'male', 'unknown'] as const
export const eventTypes: EventType[] = [
  'impression',
  'detail_view',
  'relay_open',
  'share_click',
  'premium_view',
  'premium_select',
]
