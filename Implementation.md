# OfflineMesh — Master Implementation Guide (For Antigravity)

## 1. Context & Source-of-Truth Files

Before writing any code, read and treat the following five repository documents as the single source of truth:

1. **`PRD.md`** — Product overview, the **four mandatory core features**, PWA offline-launch workflow, functional/non-functional requirements, and MVP scope control.
2. **`Design.md`** — System architecture, PWA Service Worker vs. IndexedDB boundary, **Smart Conflict Intelligence** policy & data models, security rules, and the **Warm Peach Parchment (`#F6E8DB`) / Smoked Espresso (`#1B1613`)** Google Docs-style UI system.
3. **`TechStack.md`** — Exact technology stack (`React + TypeScript + Vite`, `Tailwind CSS`, `TipTap`, `Yjs`, `y-indexeddb`, `y-websocket`, `Node.js + Express`, `MongoDB`, `JWT + bcrypt`, `Zod`) and repository structure.
4. **`API.md`** — REST endpoints (Auth, Documents, Conflicts, Revisions), Zod-validated JSON payloads, and `y-websocket` Online & LAN endpoints.
5. **`TestPlan.md`** — Mandatory multi-device test matrix (`T1`–`T10`) and the 5-step hackathon live demo script.

---

## 2. Strict Agent Execution Rules

- **One Phase at a Time:** Complete all tasks and pass all acceptance checks for the current phase before starting the next phase. Commit each working milestone.
- **No Unapproved Substitutions:** Use standard **WebSocket + `y-websocket`** for both Online and LAN modes. Do **not** introduce Socket.IO or WebRTC.
- **UI Discipline:** Follow `Design.md` Section 5 strictly—Warm Peach Parchment (`#F6E8DB`) desk, `#FCF6EF` paper sheet, `#C85A32` terracotta accent, 1px borders, no gradients/neon glows, and **zero raw developer logs** in the default user workspace.
- **Storage Boundary:** Service Worker caches **app shell assets only**. All user documents, metadata, and Yjs updates must live in **IndexedDB** (`y-indexeddb` + app store).
- **Conflict Honesty:** Yjs handles CRDT convergence, **not** semantic conflict detection. Implement the custom paragraph-level conflict engine, candidate preservation, and review UI as specified in `Design.md` Section 3.
- **Progressive Scaffolding:** Start with a single Vite app in Phase 0. Only introduce `server/` and `shared/` directories when backend phases begin.

---

## 3. Phase-by-Phase Implementation Plan

### Phase 0 — Environment & Repository Setup
- **References:** `TechStack.md` (Section 2 & 3)
- **Tasks:**
  1. Verify Node.js LTS and npm are installed.
  2. Initialize the Git repository `offlinemesh` and scaffold the Vite React + TypeScript app:
     ```bash
     npm create vite@latest offlinemesh -- --template react-ts
     cd offlinemesh
     npm install
     npm run dev
     ```
  3. Confirm zero TypeScript or build errors and create the initial commit.
- **Acceptance Check:** Starter app loads cleanly in the browser with no console/build errors.

---

### Phase 1 — Frontend Foundation & Google Docs-Style UI
- **References:** `Design.md` (Section 5), `PRD.md` (FR-11)
- **Tasks:**
  1. Install and configure **Tailwind CSS** with Vite.
  2. Define CSS variables for Light Mode (**Warm Peach Parchment**: `#F6E8DB` desk, `#FCF6EF` paper, `#2B211B` ink, `#C85A32` accent) and Dark Mode (**Smoked Espresso**: `#1B1613` desk, `#241D19` paper, `#F6E8DB` ink, `#E0734B` accent).
  3. Build the core layout components (`src/components/layout/`, `documents/`, `editor/`, `collaboration/`, `conflicts/`):
     - Document dashboard / collapsible left Documents drawer.
     - Compact top bar: app logo, editable document title, consumer-friendly status pill (`Offline`, `Connecting`, `Syncing`, `Synced`, `Online`), mode switcher (Online vs. Local LAN), Share button, Theme toggle, and user profile.
     - Formatting toolbar ribbon and centered A4/Letter paper canvas.
     - Collaborator presence avatars area.
  4. Ensure responsive layout for both laptop and mobile viewports.
- **Acceptance Check:** Dashboard and editor screens render cleanly in Light/Dark modes; opening a document from the list loads the editor view; status indicators are cleanly decoupled from real transport state.

---

### Phase 2 — Rich-Text Editor & Document Operations
- **References:** `PRD.md` (FR-02, FR-03), `TechStack.md` (Section 1)
- **Tasks:**
  1. Install **TipTap** and core extensions (StarterKit, Underline, TextAlign, Link, Placeholder).
  2. Wire toolbar buttons to TipTap commands: paragraphs, headings (`H1`–`H3`), bold, italic, underline, bullet lists, numbered lists, alignment, and links.
  3. Implement editable document titles and full local document CRUD (create, open, rename, delete).
  4. Define TypeScript interfaces for document metadata and content.
- **Acceptance Check:** Users can create, rename, switch between, format, and delete multiple documents cleanly.

---

### Phase 3 — Offline Independent Editing & Local Persistence (Feature 1 Core)
- **References:** `PRD.md` (Feature 1, FR-05), `Design.md` (Section 2.2)
- **Tasks:**
  1. Implement an **IndexedDB** persistence layer for document metadata, content, and pending sync flags.
  2. Save edits locally using a debounced/transactional strategy; load local documents automatically on startup.
  3. Display clear save states (`Saving`, `Saved locally`, `Save failed`) and handle storage quota errors gracefully.
  4. Build a connection monitor combining browser network events with actual transport reachability (never rely solely on `navigator.onLine`).
- **Acceptance Check:** Create and edit a document, disconnect internet, continue editing, refresh the browser—all local edits persist. Verify independently across 3 separate browser profiles (Users A, B, C).

---

### Phase 4 — PWA & Offline App Launch
- **References:** `PRD.md` (Section 3, FR-04), `Design.md` (Section 2.1)
- **Tasks:**
  1. Add a **Web App Manifest** (`name`, `short_name`, icons, `theme_color: "#F6E8DB"`, `background_color: "#F6E8DB"`, `display: "standalone"`).
  2. Implement a **Service Worker** to precache the app shell and static assets with safe versioned cache updates.
  3. Keep all user documents strictly in IndexedDB (never in Service Worker cache).
  4. Add a clear first-use hint explaining that the app and document must be loaded once online before offline use.
- **Acceptance Check:** App is installable in Chrome/Edge; after first load, turning off internet completely still launches the app shell and opens previously saved documents from IndexedDB.

---

### Phase 5 — Yjs + TipTap Collaboration & Local Yjs Persistence
- **References:** `Design.md` (Section 2.2), `TechStack.md` (Section 1)
- **Tasks:**
  1. Instantiate one `Y.Doc` per document and bind it to TipTap via `@tiptap/extension-collaboration` and `@tiptap/extension-collaboration-cursor`.
  2. Attach **`y-indexeddb`** so binary Yjs updates persist locally across reloads.
  3. Configure ephemeral Awareness metadata (user name, color, cursor) without polluting durable document content.
  4. Test convergence between two local browser sessions.
- **Acceptance Check:** Concurrent edits converge without whole-document overwrites; closing and reopening the browser restores full Yjs state.

---

### Phase 6 — Online Real-Time Collaboration (Feature 3)
- **References:** `PRD.md` (Feature 3, FR-06, FR-07), `API.md` (Section 4), `Design.md` (Section 2.3)
- **Tasks:**
  1. Create `server/` with Node.js, Express, and a **`y-websocket`** collaboration service (`wss://<domain>/collab/:documentId?token=<jwt>`).
  2. Enforce authentication and document membership checks during WebSocket handshake.
  3. Persist Yjs updates/snapshots durably on the server so restarts never lose document state.
  4. Add client reconnect with exponential backoff, live collaborator cursors/presence, and automatic sync of offline pending updates upon reconnect.
- **Acceptance Check:** Two devices on different networks edit live; disconnecting one, editing on both, and reconnecting converges cleanly; restarting the server preserves document state.

---

### Phase 7 — Offline LAN Real-Time Collaboration (Feature 2)
- **References:** `PRD.md` (Feature 2, FR-06), `API.md` (Section 4), `Design.md` (Section 2.3)
- **Tasks:**
  1. Package a standalone Node.js **Local LAN Collaboration Host** that binds to `0.0.0.0:<port>` (not only `localhost`).
  2. Print the host's local LAN IP and port on startup with clear connection instructions.
  3. Add a UI switcher for **Online Mode** vs. **Local Network (LAN) Mode** where clients enter the host's `ws://<local-ip>:<port>` address.
  4. Ensure clients continue editing locally in IndexedDB if the LAN host shuts down and resync when it restarts.
- **Acceptance Check:** Connect 3+ devices on the same Wi-Fi/hotspot with **internet/WAN disabled**; verify live LAN editing, host-drop resilience, and host-restart recovery.

---

### Phase 8 — Smart Conflict Intelligence & Recovery (Feature 4)
- **References:** `PRD.md` (Feature 4, FR-08–FR-10), `Design.md` (Section 3 & 4), `API.md` (Section 3)
- **Tasks:**
  1. **Conflict Policy:** Assign every paragraph a stable `paragraphId` and track `baselineRevision`. Raise a conflict only when 2+ users submit different edits to the **same `paragraphId`** from the **same `baselineRevision`** before incorporating each other's changes. Different paragraphs merge silently via Yjs.
  2. **Candidate Preservation:** Store `baselineContent`, `baselineRevision`, and an append-only `candidates[]` array (supporting 2, 3, or more concurrent editors without overwriting).
  3. **Conflict Review UI:** Highlight affected paragraphs; clicking opens a side-by-side comparison panel showing Baseline, User A, User B (and any extra candidates) with inline text diffs.
  4. **Rule-Based Suggestions:** Implement deterministic merge suggestions for non-overlapping edits within the same paragraph. Always label as a suggestion and require explicit user approval. Never invent a merge for mutually incompatible phrase replacements.
  5. **Resolution & History:** Support **Use A**, **Use B**, or **Edit / Accept Suggested Version**; save as a new revision and retain full conflict history for review/restoration.
- **Acceptance Check:** Different-paragraph edits merge with no prompt; same-paragraph competing edits preserve all candidates; resolving saves a new revision and keeps history recoverable.

---

### Phase 9 — Accounts, Permissions & Durable Backend
- **References:** `API.md` (Sections 1–3), `Design.md` (Section 4 & 6), `TechStack.md` (Section 1)
- **Tasks:**
  1. Connect **MongoDB** using environment variables (never commit secrets).
  2. Implement `/api/auth/register`, `/api/auth/login`, and `/api/auth/me` using **bcrypt** and **JWT**.
  3. Implement `/api/documents` CRUD + sharing permissions and `/api/documents/:id/conflicts` + `/revisions` endpoints.
  4. Add **Zod** validation schemas in `shared/validation/`, HTML sanitization for synced rich text, structured error responses, and basic rate limiting.
- **Acceptance Check:** Users register/log in; private documents reject unauthorized REST and WebSocket access; server restarts preserve all documents, revisions, and conflict history.

---

### Phase 10 — End-to-End Testing & Hackathon Demo Verification
- **References:** `TestPlan.md` (Sections 1 & 2)
- **Tasks:**
  1. Execute all 10 mandatory test cases (`T1`–`T10`) in `TestPlan.md` using **separate devices or browser profiles** (including WAN-disabled LAN tests and offline PWA launches).
  2. Verify the 5-step hackathon live demo sequence end-to-end.
  3. Update `README.md` with setup instructions, LAN host commands, and honest scope/limitations.
- **Acceptance Check:** All 10 tests pass reliably and the live demo runs smoothly without errors.