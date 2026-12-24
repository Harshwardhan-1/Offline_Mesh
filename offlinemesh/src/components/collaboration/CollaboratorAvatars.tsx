import { UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Awareness } from 'y-protocols/awareness'

interface Presence { clientId: number; name: string; color: string }
interface CollaboratorAvatarsProps { awareness?: Awareness }

function presenceFrom(awareness?: Awareness): Presence[] {
  if (!awareness) return []
  return [...awareness.getStates()].map(([clientId, state]) => {
    const user = state.user as { name?: unknown; color?: unknown } | undefined
    return { clientId, name: typeof user?.name === 'string' ? user.name : 'Guest', color: typeof user?.color === 'string' ? user.color : '#6E5B4F' }
  })
}

export function CollaboratorAvatars({ awareness }: CollaboratorAvatarsProps) {
  const [people, setPeople] = useState(() => presenceFrom(awareness))
  useEffect(() => {
    const update = () => setPeople(presenceFrom(awareness))
    update()
    awareness?.on('change', update)
    return () => { awareness?.off('change', update) }
  }, [awareness])
  const label = people.length ? `${people.length} collaborator${people.length === 1 ? '' : 's'} connected` : 'No collaboration provider connected'
  return <div className="hidden items-center sm:flex" aria-label={label} title={people.map((person) => person.name).join(', ') || label}>{people.length ? <><div className="flex -space-x-2">{people.slice(0, 4).map((person) => <span key={person.clientId} className="flex size-8 items-center justify-center rounded-full border-2 border-[var(--paper)] text-[10px] font-bold text-white" style={{ backgroundColor: person.color }}>{person.name.slice(0, 2).toUpperCase()}</span>)}</div><span className="ml-2 text-xs text-[var(--muted)]">{people.length} here</span></> : <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)]"><UserRound size={15} aria-hidden="true" />Local only</span>}</div>
}
