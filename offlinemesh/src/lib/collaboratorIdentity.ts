const IDENTITY_KEY = 'offlinemesh.collaborator-identity'
const COLORS = ['#C85A32', '#68765B', '#93644E', '#557A95', '#9B6A9E']

export interface CollaboratorIdentity { name: string; color: string }

export function localCollaboratorIdentity(): CollaboratorIdentity {
  try {
    const existing = window.localStorage.getItem(IDENTITY_KEY)
    if (existing) {
      const parsed = JSON.parse(existing) as CollaboratorIdentity
      if (typeof parsed.name === 'string' && typeof parsed.color === 'string') return parsed
    }
    const number = Math.floor(Math.random() * 900) + 100
    const identity = { name: `Guest ${number}`, color: COLORS[number % COLORS.length] }
    window.localStorage.setItem(IDENTITY_KEY, JSON.stringify(identity))
    return identity
  } catch { return { name: 'Local guest', color: '#C85A32' } }
}
