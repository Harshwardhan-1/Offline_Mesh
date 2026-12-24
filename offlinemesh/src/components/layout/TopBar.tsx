import { ChevronLeft, Moon, Network, Share2, Sun } from 'lucide-react'
import { CollaboratorAvatars } from '../collaboration/CollaboratorAvatars'
import { ConnectionStatus } from '../collaboration/ConnectionStatus'
import { PwaInstallButton } from '../pwa/PwaInstallButton'
import { isOnlineConfigured } from '../../lib/apiClient'
import { initialsForName, localCollaboratorIdentity } from '../../lib/collaboratorIdentity'
import type { SaveStatus } from '../../types/document'
import type { Awareness } from 'y-protocols/awareness'
import type { CollaborationMode, TransportStatus } from '../../types/collaboration'

type Theme = 'light' | 'dark'

interface TopBarProps {
  title: string
  isEditor?: boolean
  theme: Theme
  currentUser?: { id: string; displayName: string }
  onToggleTheme: () => void
  onBackToDashboard?: () => void
  onTitleChange?: (title: string) => void
  saveStatus?: SaveStatus
  storageMessage?: string
  collaborationMode?: CollaborationMode
  transportStatus?: TransportStatus
  awareness?: Awareness
  onCollaborationModeChange?: (mode: CollaborationMode) => void
  onShare?: () => void
  onAuthenticate?: () => void
}

export function TopBar({
  title,
  isEditor = false,
  theme,
  currentUser,
  onToggleTheme,
  onBackToDashboard,
  onTitleChange,
  saveStatus = 'saved',
  storageMessage,
  collaborationMode = 'online',
  transportStatus = { state: 'local' },
  awareness,
  onCollaborationModeChange,
  onShare,
  onAuthenticate,
}: TopBarProps) {
  const modes: { label: string; shortLabel: string; value: CollaborationMode }[] = [
    { label: 'Online Mode', shortLabel: 'Online', value: 'online' },
    { label: 'Local Network', shortLabel: 'LAN', value: 'lan' },
  ]
  const identity = localCollaboratorIdentity(currentUser)
  const avatarInitials = initialsForName(identity.name)
  const onlineConfigured = isOnlineConfigured()

  return (
    <header className="flex min-h-16 items-center gap-2 border-b border-[var(--border)] bg-[var(--paper)] px-3 py-2 sm:gap-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-2">
        {isEditor && onBackToDashboard ? (
          <button
            type="button"
            aria-label="Back to documents"
            className="icon-button size-9 shrink-0"
            onClick={onBackToDashboard}
          >
            <ChevronLeft size={19} />
          </button>
        ) : null}
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)]">
          <Network size={20} strokeWidth={2.25} />
        </div>
        <span className="hidden text-base font-semibold tracking-tight text-[var(--ink)] md:inline">
          OfflineMesh
        </span>
      </div>

      {isEditor ? (
        <div className="min-w-0 flex-1">
          <input
            aria-label="Document title"
            className="w-full truncate rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-semibold text-[var(--ink)] hover:border-[var(--border)] focus:border-[var(--border)] focus:bg-[var(--desk)] sm:text-base"
            value={title}
            onChange={(event) => onTitleChange?.(event.target.value)}
          />
        </div>
      ) : (
        <div className="flex-1" />
      )}

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        {isEditor ? (
          <>
            <ConnectionStatus
              saveStatus={saveStatus}
              storageMessage={storageMessage}
              mode={collaborationMode}
              transport={transportStatus}
            />
            <div
              className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--desk)] p-0.5"
              aria-label="Collaboration mode selector"
            >
              {modes.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => onCollaborationModeChange?.(mode.value)}
                  className={`rounded-md px-2 py-1 text-xs font-medium lg:px-2.5 ${
                    mode.value === collaborationMode
                      ? 'bg-[var(--paper)] text-[var(--ink)] shadow-sm'
                      : 'text-[var(--muted)]'
                  }`}
                  title={
                    mode.value === 'lan'
                      ? 'Connect through a Local Network host on the same Wi-Fi/hotspot'
                      : onlineConfigured
                        ? 'Collaborate live over the hosted Online server'
                        : 'Configure VITE_API_URL to enable Online Mode'
                  }
                >
                  <span className="lg:hidden">{mode.shortLabel}</span>
                  <span className="hidden lg:inline">{mode.label}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onShare}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-2.5 py-2 text-xs font-semibold text-[var(--accent-ink)] sm:px-3 sm:text-sm"
              title="Share this document or copy its collaboration ID"
            >
              <Share2 size={15} />
              <span className="hidden sm:inline">Share</span>
            </button>
            <CollaboratorAvatars awareness={awareness} />
          </>
        ) : null}
        <PwaInstallButton compact={isEditor} />
        <button
          type="button"
          className="icon-button size-9"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          title="Switch theme"
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <button
          type="button"
          onClick={onAuthenticate}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
          style={{ backgroundColor: identity.color }}
          aria-label={currentUser ? `Signed in as ${identity.name}` : `Local profile ${identity.name}`}
          title={currentUser ? `${identity.name} (Online account)` : `${identity.name} — click to sign in`}
        >
          {avatarInitials}
        </button>
      </div>
    </header>
  )
}
