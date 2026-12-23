# OfflineMesh — Product Requirements Document (PRD)

## 1. Project Overview
- **Project Name:** OfflineMesh
- **Problem Statement:** PS-29 — Offline-First Collaborative Editor
- **Category:** Student Innovation & Emerging Technologies
- **Type:** Software

OfflineMesh is an offline-first collaborative plain-text notes and document editor. Multiple users can edit the same document without an internet connection, with changes stored locally and synchronised automatically when connectivity returns.

The product focuses on **plain-text editing** rather than a full word processor so the core offline-sync and conflict-recovery experience is reliable, transparent, and easy to demonstrate.

---

## 2. Product Goals
- Allow users to create and edit documents seamlessly while offline.
- Persist every local change reliably on the user's device.
- Synchronise changes automatically upon reconnection.
- Support multiple users editing the same shared document.
- Handle duplicate, delayed, and out-of-order synchronisation messages gracefully.
- Prevent silent overwriting or loss of user changes.
- Clearly communicate sync status and make unresolved conflicts understandable.
- Guarantee that all connected clients eventually converge to the same document state.

---

## 3. Target Users & Main Workflows

### Core User Workflow
1. A user creates a new document and receives a unique document ID.
2. Other users join the document via a share code or link.
3. Each user receives the latest known document state and version metadata.
4. Users edit the document online or offline; offline edits are queued locally as operations.
5. Upon reconnection, pending operations are transmitted to the server.
6. The server validates operation IDs and history, then accepts, transforms, or flags conflicts.
7. Clients receive accepted changes or conflict details and update their local state and sync status.

### Key Scenario: Independent Offline Edits
1. User A and User B open the same document and both go offline.
2. User A adds a paragraph at the beginning; User B adds a paragraph at the end.
3. User B reconnects first, followed by User A.
4. The system synchronises both sets of changes without silently deleting either one.
5. Both users eventually view the exact same final document.

---

## 4. Functional Requirements

| ID | Requirement |
| :--- | :--- |
| **FR-01** | Users can create and open documents. |
| **FR-02** | Users can join a shared document via share code or link. |
| **FR-03** | Editing must work without an internet connection. |
| **FR-04** | Local edits must be saved persistently on the device. |
| **FR-05** | The application must detect reconnection and automatically initiate sync. |
| **FR-06** | The server must safely reject/ignore duplicate operations. |
| **FR-07** | Concurrent edits must be deterministically merged or surfaced as explicit conflicts. |
| **FR-08** | Users must be able to review and resolve conflicts through the UI. |
| **FR-09** | The UI must display accurate `Offline`, `Syncing`, `Synced`, `Conflict`, or `Error` states. |
| **FR-10** | Users must be able to manually retry failed synchronisation attempts. |

---

## 5. Non-Functional Requirements
- **Reliability:** Browser refreshes or temporary network failures must never erase saved local edits.
- **Consistency:** All replicas must converge to the same state once valid operations are synchronised and conflicts resolved.
- **Usability:** Sync status and conflict-resolution controls must be clear and approachable.
- **Performance:** Normal typing must update the UI immediately without waiting for server round-trips.
- **Security:** Only authenticated, authorised members may access or modify a shared document.
- **Maintainability:** Synchronisation logic must remain decoupled from the editor UI layer.

---

## 6. User Interface & UX Requirements

### Main Editor Layout
- **Top Bar:** Document title, share action (link/code), and live connection/sync status.
- **Editor Area:** Clean, distraction-free plain-text editing surface.
- **Collaborators:** Names or initials of document members.
- **Sync Indicator:** Clear visual badge for current sync state.
- **Conflict Panel:** Contextual panel that appears only when user intervention is required.

### Sync Status Labels

| State | UI Label | Meaning |
| :--- | :--- | :--- |
| **Offline** | `Offline — changes saved locally` | No server connection; local editing continues. |
| **Syncing** | `Syncing changes...` | Pending operations are being transmitted/processed. |
| **Synced** | `All changes synced` | Zero pending local operations; server has confirmed latest sync. |
| **Conflict** | `Action required` | One or more overlapping changes need manual review. |
| **Error** | `Sync failed — retry` | Connection or server request failed; manual retry available. |

> **Important UX Rule:** Never display `All changes synced` simply because the browser reports `navigator.onLine === true`. Only show `Synced` when there are no unacknowledged local operations and the backend has confirmed the latest sync.

### Conflict-Resolution UX
When overlapping edits cannot be safely auto-merged, the UI must display:
- The current document text and the conflicting version/change.
- The author/device associated with each change.
- Actions to **keep one version**, **combine manually**, or **restore the other version**.
- A confirmation step before applying the resolution.
- Preserved conflict history so unselected versions are not immediately discarded.

---

## 7. MVP Scope & Future Roadmap

### Must-Have for Hackathon MVP
- Plain-text collaborative editor.
- Support for at least two independent browser sessions.
- Offline editing with persistent IndexedDB storage.
- Automatic sync after reconnection.
- Duplicate-operation protection.
- Clear conflict-detection and recovery UI.
- Verified convergence under different reconnection orders.

### Future Improvements (Post-MVP)
- Rich-text formatting.
- Live cursors and real-time collaborator presence.
- Inline comments and full document version history.
- Advanced CRDT-based merging engine.
- Mobile application support.
- End-to-end encryption (E2EE).
- File attachments and image support.

---

## 8. Success Criteria
OfflineMesh meets its core objective when:
1. Users can continue editing uninterrupted while disconnected.
2. Local changes survive page refreshes and temporary network/server failures.
3. Reconnecting in any order never silently drops independent edits.
4. Duplicate operation uploads never produce duplicate text.
5. Overlapping edits are preserved and surfaced for explicit user resolution.
6. All connected clients eventually converge to the exact same document state.