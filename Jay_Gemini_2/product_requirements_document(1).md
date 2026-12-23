# OfflineMesh — Product Requirements Document (PRD)

## 1. Project Overview
- **Project Name:** OfflineMesh
- **Problem Statement:** PS-29 — Offline-First Collaborative Editor
- **Product Type:** Google Docs-style, offline-first collaborative document editor (Installable PWA)
- **Goal:** Build and demonstrate all four finalized core features in a working, reliable prototype.

OfflineMesh is a calm, familiar rich-text collaborative document editor built for real-world connectivity. Users can create and edit documents completely offline, collaborate in real time over a local Wi-Fi/hotspot without internet, collaborate live over the internet, and resolve competing edits through a smart, non-destructive conflict recovery workflow.

---

## 2. The Four Finalized Core Features (All Mandatory)

### Feature 1 — Offline Independent Editing (Compulsory Core)
- **Expected Behaviour:**
  - User A, User B, and User C can each edit their locally available copy of a document while completely disconnected.
  - Every user's changes are saved persistently on their device (IndexedDB).
  - When connectivity returns, each device exchanges pending updates with the collaboration service.
  - Compatible changes merge automatically; competing edits are retained for conflict review so no user's original version is silently discarded.
- **Important Conditions:**
  - The app and document must be loaded, downloaded, or received before the device goes offline.
  - A device cannot receive another device's changes while no communication path exists.
  - Reconnection sync requires the hosted server or a LAN host to become reachable.
  - Independent offline editing does not require another device to be connected.

### Feature 2 — Offline Real-Time Collaboration (Same Wi-Fi / Hotspot)
- **Expected Behaviour:**
  - Three or more devices join the same Wi-Fi network or mobile hotspot.
  - One laptop/device runs the separately started OfflineMesh local collaboration host (Node.js WebSocket server).
  - Other devices connect to that host via its local IP/port and exchange live edits over LAN.
  - Live collaboration continues even when internet/WAN access is completely disabled, as long as the local Wi-Fi/hotspot remains active.
- **Important Conditions:**
  - A browser PWA cannot act as a LAN server; the local host is a separate Node.js process.
  - Firewall and local network settings must permit the chosen port.
  - If the local host shuts down, clients continue editing locally in IndexedDB and resume live sync when a host is available again.

### Feature 3 — Online Real-Time Collaboration
- **Expected Behaviour:**
  - Users in different locations connect to the hosted collaboration service over the internet.
  - Multiple users edit the same document simultaneously with shared live cursors and collaborator presence.
  - Temporary disconnects do not erase local work; clients reconnect with backoff and exchange missing updates.

### Feature 4 — Smart Conflict Intelligence & Recovery
- **Expected Behaviour:**
  - Automatically merge non-competing changes (e.g., edits to different paragraphs).
  - Detect competing edits to the same paragraph/sentence based on a defined conflict policy.
  - Preserve the baseline and every user's candidate version (supporting 2+ candidates without overwriting).
  - Highlight affected paragraphs and present a side-by-side comparison with text diffs.
  - Offer a deterministic, rule-based **suggested combined version** where safe (always labelled as a suggestion and requiring explicit user approval).
  - Allow the user to accept User A's version, User B's version, or edit/accept the suggested version.
  - Save the resolution as a new document revision and retain full conflict history for review or restoration.

---

## 3. PWA Offline-Launch Workflows

### First Visit (Internet Required)
1. User opens OfflineMesh online and logs in.
2. Required application assets download and the **Service Worker** caches the app shell.
3. User opens or creates documents; document content and Yjs state are saved in **IndexedDB**.
4. User may optionally install OfflineMesh as a standalone desktop/mobile PWA.

### Repeat Visit (No Internet Required)
1. User turns off internet completely and reopens OfflineMesh.
2. The Service Worker serves the cached app shell immediately.
3. With a valid local session, previously loaded documents open from IndexedDB.
4. User edits freely; all changes persist in IndexedDB until connectivity (Online or LAN) returns.

---

## 4. Functional Requirements

| ID | Requirement |
| :--- | :--- |
| **FR-01** | Users can register, log in (JWT + bcrypt), and manage document ownership/sharing permissions. |
| **FR-02** | Users can create, open, rename, switch between, and delete rich-text documents from a dashboard/drawer. |
| **FR-03** | Rich-text editing supports paragraphs, headings, bold, italic, underline, bullet/numbered lists, and optional alignment/links. |
| **FR-04** | App is an installable PWA that launches offline from Service Worker cache after first load. |
| **FR-05** | Local edits and Yjs updates persist in IndexedDB (`y-indexeddb` + app metadata) and survive refreshes. |
| **FR-06** | Users can switch between **Online Mode** (hosted WebSocket) and **Local Network (LAN) Mode** (local IP/port host). |
| **FR-07** | Live collaboration shares document updates, collaborator presence, and ephemeral cursors. |
| **FR-08** | Non-competing edits (different paragraphs) merge automatically via Yjs without raising conflicts. |
| **FR-09** | Competing edits to the same paragraph from the same baseline are flagged, preserving baseline and all candidate versions. |
| **FR-10** | Conflict UI highlights affected paragraphs, compares versions side-by-side, offers rule-based merge suggestions, and records resolution history. |
| **FR-11** | UI displays clear, consumer-friendly status indicators (`Offline`, `Connecting`, `Syncing`, `Synced`, `Online`, `Save failed`) without cluttering the default view with raw developer logs. |

---

## 5. Non-Functional Requirements
- **Reliability:** Zero silent data loss across offline sessions, browser refreshes, host shutdowns, and server restarts.
- **Convergence:** Replicas converge consistently after reconnection regardless of reconnect order.
- **Usability:** Google Docs-style distraction-free writing experience on Warm Peach Parchment (`#F6E8DB`) with dark mode (`#1B1613`).
- **Performance:** Zero-latency local typing; instant PWA app-shell startup from cache.
- **Security:** Authenticated REST & WebSocket room access, strict permission checks, Zod input validation, and HTML sanitization on synced rich text.

---

## 6. Scope Control

### Required for the Four-Feature Demonstration (MVP)
- Rich-text document editor (TipTap) with Google Docs-style UI.
- Offline independent editing with IndexedDB persistence.
- Installable, offline-launching PWA (Manifest + Service Worker).
- Yjs-based concurrent synchronization (`y-indexeddb` + `y-websocket`).
- Online real-time collaboration with durable MongoDB persistence.
- Same-Wi-Fi/hotspot LAN collaboration via a separately started Node.js host.
- Paragraph-level conflict detection, candidate preservation, comparison, rule-based suggestion, and resolution history.

### Post-MVP (Only After All Four Core Features Work)
- Comments and `@mentions`.
- PDF / DOCX export pipelines.
- Advanced formatting (tables, checklists, complex embeds).
- Detailed visual revision timeline UI.
- Optional, privacy-preserving AI-assisted semantic merge suggestions.