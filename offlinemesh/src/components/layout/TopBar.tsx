import { ChevronLeft, ChevronDown, Moon, Network, Share2, Sun } from 'lucide-react'
import { useState } from 'react'
import { CollaboratorAvatars } from '../collaboration/CollaboratorAvatars'
import { ConnectionStatus } from '../collaboration/ConnectionStatus'
import { PwaInstallButton } from '../pwa/PwaInstallButton'
import type { SaveStatus } from '../../types/document'

type Theme = 'light' | 'dark'
type ConnectionMode = 'online' | 'lan'

interface TopBarProps {
  title: string
  isEditor?: boolean
  theme: Theme
  onToggleTheme: () => void
  onBackToDashboard?: () => void
  onTitleChange?: (title: string) => void
  saveStatus?: SaveStatus
  storageMessage?: string
}

export function TopBar({ title, isEditor = false, theme, onToggleTheme, onBackToDashboard, onTitleChange, saveStatus = 'saved', storageMessage }: TopBarProps) {
  const modes: { label: string; value: ConnectionMode }[] = [{ label: 'Online Mode', value: 'online' }, { label: 'Local Network', value: 'lan' }]
  const [currentMode, setCurrentMode] = useState<ConnectionMode>('online')

  return (
    <header className="flex min-h-16 items-center gap-3 border-b border-[var(--border)] bg-[var(--paper)] px-3 py-2 sm:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        {isEditor && onBackToDashboard ? <button type="button" aria-label="Back to documents" className="icon-button size-9 shrink-0" onClick={onBackToDashboard}><ChevronLeft size={19} /></button> : null}
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)]"><Network size={20} strokeWidth={2.25} /></div>
        <span className="hidden text-base font-semibold tracking-tight text-[var(--ink)] sm:inline">OfflineMesh</span>
      </div>

      {isEditor ? <div className="min-w-0 flex-1"><input aria-label="Document title" className="w-full truncate rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-semibold text-[var(--ink)] hover:border-[var(--border)] focus:border-[var(--border)] focus:bg-[var(--desk)] sm:text-base" value={title} onChange={(event) => onTitleChange?.(event.target.value)} /></div> : <div className="flex-1" />}

      <div className="ml-auto flex items-center gap-2">
        {isEditor ? <><ConnectionStatus saveStatus={saveStatus} storageMessage={storageMessage} /><div className="hidden items-center rounded-lg border border-[var(--border)] bg-[var(--desk)] p-0.5 lg:flex" aria-label="Demonstration connection mode selector">{modes.map((mode) => <button key={mode.value} type="button" onClick={() => setCurrentMode(mode.value)} className={`rounded-md px-2.5 py-1 text-xs font-medium ${mode.value === currentMode ? 'bg-[var(--paper)] text-[var(--ink)] shadow-sm' : 'text-[var(--muted)]'}`} title="Demonstration only; connection modes arrive in a later phase">{mode.label}</button>)}</div><button type="button" className="hidden items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-[var(--accent-ink)] sm:inline-flex" title="Sharing is not yet available"><Share2 size={15} />Share</button><CollaboratorAvatars /></> : null}
        <PwaInstallButton compact={isEditor} />
        <button type="button" className="icon-button size-9" onClick={onToggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`} title="Switch theme">{theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}</button>
        <button type="button" className="flex size-9 items-center justify-center rounded-full bg-[#6d5848] text-xs font-bold text-white" aria-label="Profile menu">AR</button>
        <ChevronDown className="hidden text-[var(--muted)] md:block" size={15} aria-hidden="true" />
      </div>
    </header>
  )
}
