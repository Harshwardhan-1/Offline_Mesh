# OfflineMesh — Technology Stack & Roadmap

## 1. Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React | Component-based editor and conflict-resolution UI |
| **Language** | TypeScript | Type-safe application, operation schemas, and sync logic |
| **Styling** | Tailwind CSS | Fast, responsive, clean interface styling |
| **Local Storage** | IndexedDB | Durable client-side storage for documents and pending operations |
| **Backend** | Node.js + Express | REST API and synchronisation orchestration service |
| **Database** | MongoDB | Persistent storage for documents, users, and operation history |
| **Real-Time Transport** | WebSocket / Socket.IO | Low-latency delivery of live updates when clients are online |
| **Offline Detection** | Browser Network API + Heartbeat | Detect network transitions and trigger reconnection checks |

---

## 2. Key Technical Notes & Best Practices

### Reliable Connectivity Detection
The browser's `online` event (`window.addEventListener('online', ...)`) is **only a hint** to attempt a connection—it does not guarantee the backend is reachable. The Sync Manager must verify actual server reachability (e.g., via a lightweight health check or WebSocket handshake) before transitioning the UI to `Synced` or `Online`.

### Separation of Concerns
Keep the **Sync Manager** and **IndexedDB repository** completely decoupled from React UI components. This allows:
- Independent unit testing of operation queuing, deduplication, and merging.
- Cleaner retry logic without tying network state to component re-renders.

---

## 3. Development Roadmap

### Phase 1 — Editor Foundation
- Initialize React + TypeScript frontend and Node.js + Express backend projects.
- Implement document creation, loading, and plain-text editing.
- Set up IndexedDB persistence for local document state.

### Phase 2 — Offline Support
- Capture edits as structured local operations with unique IDs.
- Implement the IndexedDB pending-operation queue.
- Add connection monitoring and UI status indicators (`Offline`, `Syncing`, `Synced`, `Error`).

### Phase 3 — Synchronisation
- Build the REST sync endpoints and WebSocket/Socket.IO broadcast layer.
- Implement server-side operation ID deduplication and version tracking.
- Add safe retry logic and per-operation acknowledgements.

### Phase 4 — Conflict Handling
- Implement deterministic merging for non-overlapping edits and same-position tie-breaks.
- Add server-side conflict detection for overlapping edits.
- Build the Conflict Panel UI with keep/combine/restore actions and conflict history.

### Phase 5 — Testing & Hackathon Presentation
- Run multi-session offline/online tests across different reconnection orders.
- Verify refresh durability, duplicate upload handling, and server-restart recovery.
- Prepare the live hackathon demo script and document known prototype limitations.