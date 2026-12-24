const IDENTITY_KEY = 'offlinemesh.collaborator-identity'
const COLORS = ['#C85A32', '#68765B', '#93644E', '#557A95', '#9B6A9E']

export interface CollaboratorIdentity { id: string; name: string; color: string }

function colorForId(id: string): string {
  let hash = 0
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0
  }
  return COLORS[hash % COLORS.length]
}

export function localCollaboratorIdentity(user?: { id: string; displayName: string }): CollaboratorIdentity {
  if (user?.id && user.displayName) {
    return {
      id: user.id,
      name: user.displayName.trim() || 'Collaborator',
      color: colorForId(user.id),
    }
  }
  try {
    const existing = window.localStorage.getItem(IDENTITY_KEY)
    if (existing) {
      const parsed = JSON.parse(existing) as CollaboratorIdentity
      if (typeof parsed.name === 'string' && typeof parsed.color === 'string' && typeof parsed.id === 'string') return parsed
    }
    const number = Math.floor(Math.random() * 900) + 100
    const identity = { id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `guest-${number}`, name: `Guest ${number}`, color: COLORS[number % COLORS.length] }
    window.localStorage.setItem(IDENTITY_KEY, JSON.stringify(identity))
    return identity
  } catch { return { id: 'local-guest', name: 'Local guest', color: '#C85A32' } }
}

export function initialsForName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return (parts[0] ?? 'G').slice(0, 2).toUpperCase()
}
