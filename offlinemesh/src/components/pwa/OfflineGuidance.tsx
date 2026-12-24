import { Cloud, CloudOff } from 'lucide-react'
import { useEffect, useState } from 'react'

export function OfflineGuidance() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const updateStatus = () => setOnline(navigator.onLine)
    window.addEventListener('online', updateStatus)
    window.addEventListener('offline', updateStatus)
    return () => { window.removeEventListener('online', updateStatus); window.removeEventListener('offline', updateStatus) }
  }, [])

  return <aside className={`mt-6 flex items-start gap-3 rounded-lg border px-4 py-3 text-sm leading-5 ${online ? 'border-[var(--border)] bg-[var(--paper)] text-[var(--muted)]' : 'border-[var(--accent)] bg-[var(--chrome)] text-[var(--ink)]'}`} role="status"><span className="mt-0.5 shrink-0 text-[var(--accent)]">{online ? <Cloud size={17} /> : <CloudOff size={17} />}</span><p>{online ? 'For offline access, open OfflineMesh once while connected. Previously saved documents remain available after you go offline.' : 'You are offline. Previously saved documents remain available on this device and will continue saving locally.'}</p></aside>
}
