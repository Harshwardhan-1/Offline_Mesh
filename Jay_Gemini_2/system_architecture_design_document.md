# OfflineMesh — System Architecture & Design Document

## 1. Architectural Overview

OfflineMesh combines a **PWA rich-text client** (`React + TipTap + Yjs + IndexedDB`) with a **dual-mode WebSocket transport** that connects either to a **Hosted Online Server** or a **Local LAN Host**, backed by **MongoDB** for durable server-side persistence and a custom **Smart Conflict Intelligence** layer.

```text
                  ONLINE MODE
       User A ───────┐
       User B ───────┼── Internet ── Hosted WebSocket / Express API
       User C ───────┘                    │
                                       MongoDB
                                          │
                                   Durable updates,
                                  revisions & conflicts
                                          │
                  OFFLINE LAN MODE        │
       Device A ─────┐                    │
       Device B ─────┼── Local Wi-Fi ── Local WebSocket Host (Node.js)
       Device C ─────┘                    │
                                          │
       Each device: React + TipTap + Yjs + y-indexeddb + Service Worker
```

---

## 2. Core Component Responsibilities

### 2.1 PWA & App Shell Layer
- **Web App Manifest:** Defines app name, icons, `#F6E8DB` theme color, and `standalone` display mode.
- **Service Worker:** Precaches static application assets (HTML, JS, CSS, fonts, icons) so OfflineMesh launches with zero internet after the first visit.
- **Boundary Rule:** The Service Worker cache stores **application assets only**—never user documents. All user documents and Yjs updates live in **IndexedDB**.

### 2.2 Client Editor & Local Persistence
- **TipTap Editor:** Provides Google Docs-style rich-text editing bound to a per-document `Y.Doc`.
- **Yjs + `y-indexeddb`:** Manages concurrent CRDT state and persists binary Yjs updates locally so edits survive refreshes and browser restarts.
- **IndexedDB App Store:** Stores document metadata, local pending sync flags, connection mode preferences, and cached conflict records.
- **Connection Monitor:** Combines browser network events with actual WebSocket transport state (never relying solely on `navigator.onLine`).

### 2.3 Dual-Mode WebSocket Transport
- **Protocol:** Standard WebSocket + `y-websocket` for both Online and LAN modes (no Socket.IO or WebRTC in v1).
- **Online Mode:** Connects to the hosted Node.js WebSocket server with JWT authentication, room permission checks, exponential backoff reconnect, and live cursor/presence awareness.
- **Offline LAN Mode:** Connects to a separately started Node.js local host bound to `0.0.0.0:<port>` on the local Wi-Fi/hotspot. Displays the host's local IP/port for other devices to join. If the host stops, clients continue editing locally in IndexedDB.

### 2.4 Durable Backend (Node.js + Express + MongoDB)
- **Authentication & Permissions:** JWT + bcrypt authentication; enforces document ownership and sharing permissions on both REST APIs and WebSocket rooms.
- **Durable Yjs Persistence:** Persists Yjs updates/snapshots to MongoDB so server restarts never erase shared documents.
- **Conflict & Revision Store:** Stores paragraph baselines, candidate versions, and immutable resolution history.

---

## 3. Smart Conflict Intelligence & Recovery Design

### Technical Truth: Yjs vs. Product Conflict Intelligence
Yjs is a CRDT that merges concurrent operations and guarantees replica convergence. However, **Yjs does not detect semantic competing edits or provide a conflict-review UI**. OfflineMesh therefore implements a dedicated **paragraph-level conflict engine** alongside Yjs:

1. **Conflict Policy (Paragraph-Level):**
   - Every paragraph carries a stable `paragraphId`.
   - Edits track the `paragraphId` and the `baselineRevision` they were authored against.
   - **Non-competing:** Edits to different `paragraphId`s merge automatically without raising a conflict.
   - **Competing:** When two or more users submit different edits to the **same `paragraphId`** from the **same `baselineRevision`** before incorporating each other's changes, a conflict record is created.
   - Routine live keystrokes are never flagged as conflicts.

2. **Non-Destructive Candidate Preservation:**
   - Each conflict record stores: `documentId`, `paragraphId`, `baselineContent`, `baselineRevision`, an array of `candidates[]` (each with `userId`, `content`, `timestamp`, `metadata`), `status`, and `resolution`.
   - Arriving candidates are **appended**, never overwritten—supporting 2, 3, or more concurrent offline editors.

3. **Deterministic Rule-Based Suggestions:**
   - If two edits modify distinct, non-overlapping spans within the same paragraph, the engine generates a **Suggested Combined Version**.
   - If both users replace the same phrase with incompatible alternatives, the engine does not invent a merge; it presents both choices for human decision.
   - Suggestions are always clearly labelled as suggestions and **never applied without explicit user approval**.

4. **Resolution & History:**
   - Users can choose **Use A**, **Use B**, or **Edit / Accept Suggested Version**.
   - Saving a resolution writes a new document revision and archives the conflict record (who resolved it, when, and all original candidates) so prior versions remain recoverable.

---

## 4. Data Models (MongoDB & Local)

### Document Metadata (`documents`)
```json
{
  "_id": "doc_123",
  "title": "Q1 Product Launch Plan",
  "ownerId": "user_A",
  "members": [
    { "userId": "user_A", "role": "owner" },
    { "userId": "user_B", "role": "editor" }
  ],
  "currentRevision": 14,
  "yjsStateSnapshot": "<Buffer>",
  "createdAt": "2026-12-23T09:00:00.000Z",
  "updatedAt": "2026-12-23T10:30:00.000Z"
}
```

### Conflict Record (`conflicts`)
```json
{
  "_id": "conf_789",
  "documentId": "doc_123",
  "paragraphId": "p_42",
  "baselineRevision": 12,
  "baselineContent": "Engineering freeze is scheduled for March 12.",
  "candidates": [
    {
      "candidateId": "cand_1",
      "userId": "user_A",
      "userName": "Alex Rivera",
      "content": "Engineering freeze is scheduled for March 15.",
      "createdAt": "2026-12-23T10:05:00.000Z"
    },
    {
      "candidateId": "cand_2",
      "userId": "user_B",
      "userName": "Maya Kapoor",
      "content": "Engineering freeze is moved to April 2.",
      "createdAt": "2026-12-23T10:07:00.000Z"
    }
  ],
  "suggestedMerge": null,
  "status": "open",
  "resolution": null
}
```

---

## 5. UI & Visual Design System

### Color Palette
- **Light Theme (Warm Peach Parchment — Default):**
  - Desk Background: `#F6E8DB`
  - Paper Sheet / Surface: `#FCF6EF`
  - Subtle Chrome: `#EFE0D1`
  - Primary Ink: `#2B211B` | Muted Ink: `#6E5B4F`
  - Borders: `1px solid #E0CBB8`
  - Accent (Terracotta Peach): `#C85A32`
- **Dark Theme (Smoked Espresso):**
  - Desk Background: `#1B1613`
  - Paper Sheet / Surface: `#241D19`
  - Primary Ink: `#F6E8DB` | Muted Ink: `#B6A293`
  - Accent: `#E0734B`

### Layout & Consumer-First Experience
- **Top Bar:** App name, editable document title, connection/save status pill (`Offline`, `Connecting`, `Syncing`, `Synced`, `Online`), mode switcher (Online vs. Local LAN), Share button, and user profile.
- **Formatting Toolbar:** Clean Google Docs-style ribbon for headings, bold, italic, underline, lists, alignment, and links.
- **Central Paper Canvas:** Distraction-free centered page with subtle paragraph highlights when a conflict requires review.
- **Conflict Review Panel:** Opens from a highlighted paragraph showing Baseline, User A, User B (and any additional candidates), inline text diffs, and optional rule-based suggestion.
- **Zero Dev Clutter:** Everyday users never see raw operation logs or internal CRDT payloads in the default workspace.

---

## 6. Security & Data Protection
- Passwords hashed with **bcrypt**; sessions authenticated via **JWT** (secrets strictly in environment variables).
- Every REST endpoint and WebSocket room join validates JWT and document membership.
- All API payloads validated with **Zod** schemas.
- Rich-text HTML sanitized before rendering to prevent Stored XSS.
- Basic rate limiting on authentication and sync endpoints.