# OfflineMesh — Technology Stack & Implementation Roadmap

## 1. Final Technology Stack

| Area | Technology | Role |
| :--- | :--- | :--- |
| **Frontend** | React + TypeScript + Vite | Fast, type-safe web application |
| **Styling** | Tailwind CSS | Responsive Google Docs-style UI (`#F6E8DB` Peach Parchment theme) |
| **Rich-Text Editor** | TipTap | Structured rich-text editing and formatting |
| **CRDT Engine** | Yjs | Concurrent editing, operation merging, and replica convergence |
| **Local Yjs Persistence** | `y-indexeddb` | Durable local storage of Yjs document state |
| **Local App Data** | IndexedDB | Document metadata, pending state, and local conflict records |
| **Real-Time Transport** | WebSocket + `y-websocket` | Exchange Yjs updates in both Online and LAN modes |
| **PWA** | Web App Manifest + Service Worker | Installability and offline app-shell launch |
| **Backend** | Node.js + Express | REST APIs, auth, and hosted/local collaboration servers |
| **Database** | MongoDB | Users, document metadata, permissions, revisions, and conflict records |
| **Authentication** | JWT + bcrypt | Stateless auth and secure password hashing |
| **Validation** | Zod | Runtime validation of API inputs and shared contracts |

### Key Technical Decisions
- **Transport:** Use standard WebSocket (`y-websocket`) for both hosted online collaboration and the local LAN host. **Do not** add Socket.IO or WebRTC in v1.
- **LAN Host:** Runs as a separately started Node.js process bound to a LAN-accessible interface (`0.0.0.0`); the browser PWA connects to its local IP/port.
- **Persistence:** IndexedDB is the device's local source of truth; MongoDB persists server-side metadata, Yjs updates/snapshots, revisions, and conflict history so server restarts never lose data.

---

## 2. Suggested Repository Structure

Start with a single Vite app in Phase 0 and expand folders only as each phase begins:

```text
offlinemesh/
  client/
    src/
      app/
      components/
        layout/
        documents/
        editor/
        collaboration/
        conflicts/
      pages/
      hooks/
      offline/
      lib/
      types/
  server/
    src/
      api/
      auth/
      documents/
      collaboration/
      persistence/
      conflicts/
      config/
  shared/
    types/
    validation/
  README.md
```

---

## 3. Implementation Phases (Phase 0 – Phase 10)

Complete each phase, verify its acceptance checks, and commit to Git before moving on.

- **Phase 0 — Environment & Repository:** Verify Node.js LTS, initialize Git repo `offlinemesh`, scaffold Vite (`react-ts`), confirm clean build.
- **Phase 1 — Frontend Foundation & Google Docs-Style UI:** Configure Tailwind CSS; build document dashboard, top bar, formatting toolbar, centered page canvas, collaborator presence area, and responsive status indicators.
- **Phase 2 — Rich-Text Editor & Document Operations:** Integrate TipTap (paragraphs, headings, bold, italic, underline, bullet/numbered lists, optional alignment/links), title editing, and create/open/rename/delete actions.
- **Phase 3 — Offline Independent Editing & Local Persistence (Feature 1):** Build IndexedDB layer with debounced/transactional saves, startup loading, save states (`Saving`, `Saved locally`, `Save failed`), quota error handling, and transport-aware offline detection.
- **Phase 4 — PWA & Offline App Launch:** Add Web App Manifest and Service Worker to cache the app shell (keeping documents in IndexedDB), verify browser installation, and show first-use offline guidance.
- **Phase 5 — Yjs + TipTap Collaboration Model:** Bind one `Y.Doc` per document, integrate TipTap Collaboration & Awareness/Cursors, add `y-indexeddb` persistence, and verify local convergence across browser sessions.
- **Phase 6 — Online Real-Time Collaboration (Feature 3):** Build hosted Node.js `y-websocket` + Express server, JWT room auth, durable MongoDB Yjs persistence, reconnect/backoff, and live presence.
- **Phase 7 — Offline LAN Real-Time Collaboration (Feature 2):** Package standalone Node.js LAN host bound to local network interface, display host IP/port, add Online vs. Local Network mode toggle, and verify live sync with WAN/internet disabled.
- **Phase 8 — Smart Conflict Intelligence & Recovery (Feature 4):** Implement paragraph-level conflict policy (`paragraphId` + `baselineRevision`), multi-candidate preservation, highlighted conflict UI with side-by-side diffs, deterministic rule-based merge suggestions, and resolution revision history.
- **Phase 9 — Accounts, Permissions & Durable Backend:** Connect MongoDB, implement registration/login (bcrypt + JWT), document sharing permissions, Zod validation, and rate limiting.
- **Phase 10 — End-to-End Testing & Hackathon Demo:** Execute all mandatory multi-device tests (Online, Offline, LAN with WAN off, Conflicts, Server Restart) and rehearse the 7-step live demo.

---

## 4. Development Rules
1. Implement one phase at a time; commit every working milestone.
2. Never mark a feature complete because its UI exists—verify the actual behaviour.
3. Test with separate devices or browser profiles, not just two tabs.
4. Always test LAN mode with internet/WAN disabled and offline mode after a real first load.
5. Never claim Yjs alone provides semantic conflict detection or suggested merging.