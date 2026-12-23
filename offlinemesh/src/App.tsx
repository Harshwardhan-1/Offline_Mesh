import { useState } from 'react'
import { DocumentDashboard } from './components/documents/DocumentDashboard'
import { AppLayout } from './components/layout/AppLayout'
import { demoDocuments, draftDocument } from './lib/demoData'
import type { DemoDocument } from './types/document'

type Page = 'dashboard' | 'editor'
type Theme = 'light' | 'dark'

function App() {
  const [page, setPage] = useState<Page>('dashboard')
  const [theme, setTheme] = useState<Theme>('light')
  const [activeDocument, setActiveDocument] = useState<DemoDocument>(demoDocuments[0])

  const openDocument = (document: DemoDocument) => {
    setActiveDocument(document)
    setPage('editor')
  }

  const createDemoDocument = () => {
    setActiveDocument(draftDocument)
    setPage('editor')
  }

  return (
    <div className={theme === 'dark' ? 'theme-dark' : ''}>
      {page === 'dashboard' ? (
        <DocumentDashboard documents={demoDocuments} theme={theme} onToggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')} onOpenDocument={openDocument} onNewDocument={createDemoDocument} />
      ) : (
        <AppLayout activeDocument={activeDocument} documents={demoDocuments} theme={theme} onToggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')} onBackToDashboard={() => setPage('dashboard')} onOpenDocument={openDocument} onNewDocument={createDemoDocument} />
      )}
    </div>
  )
}

export default App
