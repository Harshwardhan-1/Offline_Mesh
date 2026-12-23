interface Collaborator {
  name: string
  initials: string
  color: string
}

const collaborators: Collaborator[] = [
  { name: 'Maya Kapoor', initials: 'MK', color: '#93644E' },
  { name: 'Jordan Lee', initials: 'JL', color: '#68765B' },
  { name: 'You', initials: 'AR', color: '#C85A32' },
]

export function CollaboratorAvatars() {
  return (
    <div className="hidden items-center sm:flex" aria-label="Sample collaborators">
      <div className="flex -space-x-2">
        {collaborators.map((person) => (
          <span key={person.name} title={person.name} className="flex size-8 items-center justify-center rounded-full border-2 border-[var(--paper)] text-[10px] font-bold text-white" style={{ backgroundColor: person.color }}>
            {person.initials}
          </span>
        ))}
      </div>
      <span className="ml-2 text-xs text-[var(--muted)]">3 here</span>
    </div>
  )
}
