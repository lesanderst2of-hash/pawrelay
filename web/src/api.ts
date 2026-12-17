import type {
  ApiFailure,
  EventType,
  Checkout,
  Order,
  Snapshot,
  NewProject,
  Project,
  Demo,
  PetInput,
  Update,
} from '../../contracts/v1.ts'
export const key = () => {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(18))
  return Array.from(b, (n) => n.toString(16).padStart(2, '0')).join('')
}
export const preview = () =>
  location.pathname.startsWith('/r/') && new URLSearchParams(location.search).get('preview') === 'friend'
export class HttpError extends Error {
  code: string
  constructor(err: ApiFailure['error']) {
    super(err.message)
    this.code = err.code
  }
}
async function call<T>(
  path: string,
  body?: object,
  k: string = key(),
  method = body ? 'POST' : 'GET',
): Promise<T> {
  const headers: Record<string, string> = {}
  if (body) {
    headers['Content-Type'] = 'application/json'
    headers['Idempotency-Key'] = k
  }
  if (preview()) headers['X-Relay-Mode'] = 'preview'
  const opts = { method, headers, body: body ? JSON.stringify(body) : undefined }
  for (let i = 0; ; i++) {
    try {
      const res = await fetch('/api/v1' + path, { ...opts, signal: AbortSignal.timeout(8000) })
      const json = await res.json()
      if (!res.ok) throw new HttpError(json.error)
      return json
    } catch (e) {
      if (e instanceof HttpError) throw e
      if (i > 0) throw new Error('Connection lost. Reconnect and check the latest balance.')
    }
  }
}
export type Metrics = {
  started: number
  grossSen: number
  feeSen: number
  reversedSen: number
  visits: number
  donors: number
  orders: number
  netSen: number
  filtered: number
}
export const api = {
  demo: () => call<Demo>('/demos', {}),
  reset: (id: string) => call<Demo>('/demos/' + id + '/reset', {}),
  projects: () => call<{ projects: Project[] }>('/projects'),
  create: (data: NewProject) => call<{ project: Project }>('/projects', data),
  edit: (id: string, pet: PetInput, revision: number) =>
    call<{ project: Project }>('/projects/' + id, { pet, revision }, key(), 'PATCH'),
  snapshot: (id: string, share?: string) =>
    call<Snapshot>(share ? '/relays/' + share : '/projects/' + id),
  hold: (p: Project, grossSen: number, shareCode?: string) =>
    call<Checkout>('/orders', { projectId: p.id, grossSen, revision: p.revision, shareCode }),
  order: (id: string) => call<{ order: Order }>('/orders/' + id),
  simulate: (id: string, outcome: 'paid' | 'failed') =>
    call<Checkout>('/orders/' + id + '/simulate', { outcome }),
  refund: (id: string) => call<Checkout>('/orders/' + id + '/refund', {}),
  orders: (id: string) => call<{ orders: Order[]; revision: number }>('/projects/' + id + '/orders'),
  relay: (id: string) => call<{ shareCode: string; url: string }>('/projects/' + id + '/relays', {}),
  update: (id: string, text: string) =>
    call<{ update: Update }>('/projects/' + id + '/updates', { text }),
  metrics: () => call<Metrics>('/metrics'),
  track: (type: EventType, projectId: string, shareCode?: string) => {
    const eventId = key()
    return call('/events', { type, projectId, shareCode, eventId }, eventId).catch(() => {})
  },
}
export const message = (e: unknown) => (e instanceof Error ? e.message : 'Please try again.')
export const rm = (sen: number) => 'RM' + (sen / 100).toFixed(2)
