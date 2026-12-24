import { Download, Info, X } from 'lucide-react'
import { useEffect, useState } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

function isInstalled(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (window.navigator as Navigator & { standalone?: boolean }).standalone === true
}

interface PwaInstallButtonProps { compact?: boolean }

export function PwaInstallButton({ compact = false }: PwaInstallButtonProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(() => isInstalled())
  const [showInstructions, setShowInstructions] = useState(false)

  useEffect(() => {
    const handleBeforeInstall = (event: Event) => { event.preventDefault(); setDeferredPrompt(event as BeforeInstallPromptEvent) }
    const handleInstalled = () => { setInstalled(true); setDeferredPrompt(null); setShowInstructions(false) }
    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('appinstalled', handleInstalled)
    return () => { window.removeEventListener('beforeinstallprompt', handleBeforeInstall); window.removeEventListener('appinstalled', handleInstalled) }
  }, [])

  const install = async () => {
    if (!deferredPrompt) { setShowInstructions(true); return }
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    if (choice.outcome === 'accepted') setInstalled(true)
    setDeferredPrompt(null)
  }

  if (installed) return null
  return <div className={`relative ${compact ? 'hidden sm:block' : 'block'}`}><button type="button" onClick={() => void install()} className="icon-button h-9 gap-1.5 px-2.5 text-xs font-semibold" aria-label="Install OfflineMesh" title="Install OfflineMesh"><Download size={16} /><span className="hidden lg:inline">Install</span></button>{showInstructions ? <div className="absolute right-0 top-11 z-40 w-72 rounded-lg border border-[var(--border)] bg-[var(--paper)] p-3 text-xs leading-5 text-[var(--muted)] shadow-lg" role="status"><button type="button" className="icon-button absolute right-1 top-1 size-7" onClick={() => setShowInstructions(false)} aria-label="Dismiss installation instructions"><X size={14} /></button><div className="flex gap-2 pr-5"><Info size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" /><p>Use your browser menu to choose <strong className="font-semibold text-[var(--ink)]">Install OfflineMesh</strong> or <strong className="font-semibold text-[var(--ink)]">Add to Home Screen</strong>.</p></div></div> : null}</div>
}
