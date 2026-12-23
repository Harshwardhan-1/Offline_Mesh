# OfflineMesh — System Architecture & Design Document

## 1. Key Design Decision
OfflineMesh is designed as a **plain-text collaborative notes editor** built around offline persistence, operation-based synchronisation, and explicit conflict recovery.

The core innovation is not rich-text editing, but the **reliable synchronisation experience**: users can work independently offline, reconnect in any order, and trust that their edits will either merge deterministically or be preserved for explicit review. Visually, the interface adopts a calm, utilitarian **warm peach-parchment** aesthetic that prioritizes legibility, structural clarity, and transparent sync state over decorative chrome.

---

## 2. High-Level Architecture

```mermaid
flowchart TB
    subgraph ClientA["User A — Browser"]
        EA["Text Editor"]
        SA["Sync Manager"]
        LA[("IndexedDB / Local Storage")]
        EA <--> SA
        SA <--> LA
    end

    subgraph ClientB["User B — Browser"]
        EB["Text Editor"]
        SB["Sync Manager"]
        LB[("IndexedDB / Local Storage")]
        EB <--> SB
        SB <--> LB
    end

    SA <-->|"HTTP / WebSocket"| API["Backend API"]
    SB <-->|"HTTP / WebSocket"| API
    API --> SYNC["Sync & Conflict Engine"]
    SYNC <--> DB[("MongoDB")]
```

### Component Responsibilities

- **React Editor (UI Layer)**
  - Renders the document on a focused paper sheet and accepts user input.
  - Applies local edits immediately for zero-latency typing.
  - Displays live connection/sync status tags, the Sync Inspector, and inline conflict-resolution controls.
- **Local Storage (IndexedDB)**
  - Persists the latest local document snapshot and document metadata.
  - Stores unacknowledged pending operations in an offline queue.
  - Retains sync version checkpoints so browser refreshes never lose local edits.
- **Sync Manager (Client Sync Layer)**
  - Monitors actual backend reachability (beyond browser `online`/`offline` events).
  - Queues local operations and uploads batches upon reconnection.
  - Receives remote operations and applies them locally.
  - Handles safe retries using idempotent `operationId` values.
- **Backend API**
  - Authenticates users and enforces document membership permissions.
  - Accepts synchronisation batches and serves missing operations.
  - Broadcasts accepted updates to connected clients.
- **Sync & Conflict Engine**
  - Validates operation IDs, payloads, and `baseVersion` dependencies.
  - Filters duplicate operations and detects concurrent/overlapping edits.
  - Applies deterministic 3-way merge rules or flags explicit conflicts.
  - Persists accepted operations and conflict history records.
- **MongoDB (Persistent Store)**
  - Stores document metadata, member lists, operation logs, conflict history, and snapshots.

---

## 3. UI & Visual Design System

### Design Philosophy
- **Utilitarian & Calm:** Zero gradients, zero drop-shadow glows, zero emojis. Visual hierarchy relies on crisp `1px` structural borders, subtle tonal surface shifts, and clear typography.
- **Iconography:** Minimal `16px` inline SVG icons with `1.4px–1.5px` stroke weight.
- **Typography:**
  - **UI & Prose:** `Inter` (`14px` UI, `15px` / `1.7` line-height editor canvas).
  - **Technical Metadata & Diffs:** `JetBrains Mono` (`10px–12px` for operation IDs, version tags, conflict diffs, and optional monospace editor mode).

### Color Palette

#### Light Theme — Warm Peach Parchment (Default)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-workspace` | `#F6E8DB` | Primary workspace canvas background |
| `--bg-paper` | `#FCF6EF` | Elevated editor paper sheet, cards, and inputs |
| `--bg-panel` | `#EFE0D0` | Top navigation bar, control strips, Sync Inspector |
| `--bg-hover` | `#E6D3BF` | Interactive hover states |
| `--border-main` | `#D8C1AB` | Primary `1px` structural dividers and borders |
| `--border-strong` | `#C5AA90` | Focused inputs, switches, and modal frames |
| `--ink-primary` | `#241C16` | Primary text and headings |
| `--ink-secondary` | `#6B5747` | Secondary labels and metadata |
| `--accent` | `#C85A32` | Primary action buttons and active highlights (Terracotta-Peach) |

#### Dark Theme — Smoked Espresso
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-workspace` | `#1B1613` | Primary dark workspace canvas |
| `--bg-paper` | `#241D18` | Elevated dark editor sheet and cards |
| `--bg-panel` | `#2D241E` | Top bar, sidebars, and headers |
| `--border-main` | `#42352C` | Primary `1px` structural dividers |
| `--ink-primary` | `#F6E8DB` | Primary text (inverted warm peach ink) |
| `--ink-secondary` | `#B9A696` | Secondary labels and metadata |
| `--accent` | `#E37B52` | Primary dark-mode accent |

### Sync Status System
Status indicators use crisp `4px`-radius tags with a `1px` border and a `6px` solid indicator dot:

| State | UI Label | Light Text / Bg / Dot | Meaning |
| :--- | :--- | :--- | :--- |
| **Synced** | `All changes synced` | `#245C3E` / `#E1EFE5` / `#2E7D52` | Zero pending local operations; server confirmed latest sync. |
| **Syncing** | `Syncing changes...` | `#8A5311` / `#F8EAD0` / `#C2781A` | Pending operations are being transmitted or merged. |
| **Offline** | `Offline — changes saved locally` | `#594B40` / `#E8DBD0` / `#7A6A5E` | Disconnected; local edits safely persisted on device. |
| **Conflict** | `Action required` | `#9E2A2B` / `#F9DFDD` / `#C43638` | Overlapping edits detected; user resolution required. |
| **Error** | `Sync failed — retry` | `#8C2318` / `#F7DCD9` / `#B52F22` | Server/network failure; manual retry button exposed. |

---

## 4. Workspace Layout & Modes

### 1. Top Navigation Bar (`48px` height)
- **Left:** OfflineMesh geometric logo, editable document title, monospace document ID badge (`doc-4829`), and Share button (opens share code + copyable link modal).
- **Center:** Mode switcher (`Single Editor` | `Dual-Client Demo (A & B)`).
- **Right:** Collaborator initial badges (`UA`, `UB`), live sync status tag (+ `Retry Sync` on error), Sync Inspector toggle, and Light/Dark theme toggle.

### 2. Single Editor Mode
- **Simulation Strip:** Controls for `Go Offline` / `Reconnect`, `Server Failure` toggle, `Inject Remote Non-Conflicting Edit`, `Inject Overlapping Conflict`, `Test Duplicate Op`, and `Mono` font toggle.
- **Paper Sheet Canvas:** Centered `max-w-[820px]` writing surface (`#FCF6EF`) with distraction-free plain-text editing.
- **Bottom Status Bar (`32px` height):** Monospace line/word/character counts, `baseVersion` vs. `serverVersion`, pending operation count, and local persistence indicator.
- **Collapsible Sync Inspector (`340px` right drawer):**
  - **Pending Queue:** Lists `pending` and `acknowledged` local operations with `operationId`, type, position, and `baseVersion`.
  - **Server Log:** Chronological log of accepted and deduplicated operations.
  - **Conflicts:** Archived conflict history with `Restore Version` recovery buttons.

### 3. Dual-Client Demo Mode (A & B)
- **Central Server Bar:** Displays live `serverVersion`, accepted/deduplicated operation counts, expandable **Server Canonical Document** snapshot, and one-click presets (`Demo: Independent Offline Edits`, `Demo: Overlapping Conflict`, `Reset Document`).
- **Side-by-Side Panes:** Independent `User A (device-A)` and `User B (device-B)` editors, each with its own Online/Offline toggle, `Sync Now` button, status badge, local version counter, and inline conflict card.

### 4. Inline Conflict-Resolution Panel
When overlapping edits cannot be merged automatically, an inline banner appears above the editor displaying:
- Conflict ID and overlapping character range.
- Side-by-side **Server Version** and **Your Local Version** with author/device attribution.
- Radio selection for **Keep Server Version**, **Keep My Local Version**, or **Combine Manually** (reveals an editable merge textarea).
- Explicit **Confirm & Apply Resolution** action. Unselected versions are archived in Conflict History rather than discarded.

---

## 5. Synchronisation & Conflict-Resolution Strategy

### Operation-Based Sync with Explicit Conflict Recovery
Edits are captured as discrete operations with unique `operationId` values rather than overwriting the full document blindly.

#### Operation Lifecycle
1. User edits the document in the browser.
2. Editor updates the local view immediately.
3. Client computes the minimal range diff, constructs an operation with a unique `operationId`, and persists it locally.
4. If online, the Sync Manager uploads pending operations to the server.
5. Server checks `operationId` for duplicates (idempotency).
6. Server runs the 3-way merge against `baseVersion` and current `serverVersion`.
7. Server accepts, merges, or flags the operation as a conflict.
8. Client updates its local state, clears acknowledged operations, and transitions to `All changes synced`.

### Concurrent Edit Rules
Whole-document Last-Write-Wins (LWW) is **never used**.
- **Independent Edits:** Non-overlapping character ranges merge automatically regardless of reconnect order.
- **Same-Position Insertions:** Deterministic tie-break ordered lexicographically by `operationId`.
- **Overlapping Edits:** Preserved and surfaced in the inline Conflict Panel.
- **Duplicate Operations:** Safely ignored by `operationId` and logged as `deduplicated`.
- **Out-of-Order Operations:** Checked against `baseVersion`; missing operations are fetched before applying dependent changes.

---

## 6. Data Models

### Document (MongoDB)
```json
{
  "_id": "doc-4829",
  "title": "Project Sync Notes",
  "members": ["user-A", "user-B"],
  "serverVersion": 15,
  "createdAt": "2026-12-23T09:00:00.000Z",
  "updatedAt": "2026-12-23T10:30:00.000Z"
}
```

### Operation (MongoDB)
```json
{
  "_id": "op-a1b2c3",
  "documentId": "doc-4829",
  "userId": "user-A",
  "deviceId": "device-A",
  "baseVersion": 12,
  "type": "insert",
  "payload": {
    "position": 0,
    "text": "New paragraph"
  },
  "status": "accepted",
  "serverVersion": 13,
  "createdAt": "2026-12-23T10:00:00.000Z"
}
```

### Local Pending Operation (IndexedDB / Local Storage)
```json
{
  "operationId": "op-a1b2c3",
  "documentId": "doc-4829",
  "payload": {
    "type": "insert",
    "position": 0,
    "text": "Offline edit"
  },
  "baseVersion": 12,
  "syncStatus": "pending"
}
```

---

## 7. Security & Data Protection
- **Authentication:** Require user authentication before accessing private or shared documents.
- **Authorisation:** Verify document membership on every read, write, sync, and conflict-resolution request.
- **Session Integrity:** Derive `userId` from the authenticated session rather than trusting client-supplied IDs.
- **Input Validation:** Validate operation types, payload sizes, positions, and document IDs server-side.
- **Transport Security:** Enforce HTTPS/WSS in deployment.
- **Data Retention & Isolation:** Retain conflict history until explicitly cleared by policy; never expose one user's private local data to another user.