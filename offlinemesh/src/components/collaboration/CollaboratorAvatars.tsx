import { UserRound } from 'lucide-react'

export function CollaboratorAvatars() {
  return <span className="hidden items-center gap-1.5 text-xs text-[var(--muted)] sm:inline-flex" title="Presence stays local until a network provider is added."><UserRound size={15} aria-hidden="true" />Local guest</span>
}
