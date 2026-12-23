# OfflineMesh — Complete Implementation Plan (Corrected & Final)

**Project:** OfflineMesh  
**Product:** Google Docs-style, offline-first collaborative document editor  
**Goal:** Build and demonstrate all four finalized features with a working prototype.

---

## 1. The four finalized features

These are the four product requirements. All four must be implemented and tested; none is optional.

### Feature 1 — Offline Independent Editing (Compulsory Core)

**Expected behaviour**
- User A, User B and User C can each edit their locally available copy of a document while disconnected.
- Every user's changes are saved on that device.
- When connectivity returns, each device exchanges its pending updates with the collaboration service.
- Compatible changes are merged.
- Competing edits are retained for the conflict-review workflow; no user's original version is silently discarded.

**Important conditions**
- The app and document must have been loaded, downloaded or received before that device goes offline.
- A device cannot receive another device's changes while there is no communication path.
- Reconnection synchronization requires the server or another peer to become reachable.
- Offline editing and LAN collaboration are different modes: independent offline editing does not require another device to be connected.

### Feature 2 — Offline Real-Time Collaboration (Same Wi-Fi / Hotspot)

**Expected behaviour**
- Three or more devices join the same Wi-Fi network or phone hotspot.
- One laptop/device runs the OfflineMesh local collaboration host.
- Other devices connect to that host using its local network address.
- Document changes are exchanged over the local network and appear on connected devices.
- The demo continues to work when internet/WAN access is disabled but the local Wi-Fi network remains active.

**Important conditions**
- A PWA running in a browser cannot itself become a LAN server.
- A separate local host process must run on one device.
- The host must be reachable from other devices; firewall and local network settings must permit the chosen port.
- If the host shuts down, connected users can continue editing locally; live LAN sync resumes when a host is available again.

### Feature 3 — Online Real-Time Collaboration

**Expected behaviour**
- Users in different locations connect to the hosted collaboration service over the internet.
- Multiple users edit the same document at the same time.
- Changes, cursors and collaborator presence are shared.
- Temporary disconnects do not erase local work; clients reconnect and exchange missing updates.

### Feature 4 — Smart Conflict Intelligence & Recovery

**Expected behaviour**
- Automatically merge changes that do not compete, such as edits to different paragraphs.
- Detect competing edits to the same sentence or paragraph according to a clearly defined conflict policy.
- Preserve the baseline and each user's candidate version.
- Highlight the affected text and show a side-by-side comparison.
- Generate a suggested combined version where a safe suggestion can be made.
- Let a user accept User A's version, User B's version, or edit/accept the suggested version.
- Save the resolution as a new revision and retain conflict history so users can review or restore previous versions.

**Technical truth**
- Yjs is a CRDT. It merges concurrent operations and helps replicas converge.
- Yjs does **not** automatically decide that two edits have different meanings, nor does it provide this product's conflict-review interface.
- Therefore OfflineMesh needs custom paragraph/sentence conflict tracking, candidate-version storage, suggestion logic and resolution UI.
- Do not label every concurrent keystroke as a conflict. A conflict is raised only when the defined policy identifies competing edits to the same text unit.

---

## 2. Final technology stack

| Area | Technology | What it does |
|---|---|---|
| Frontend | React + TypeScript + Vite | Web application |
| Styling | Tailwind CSS | Responsive Google Docs-style interface |
| Rich-text editor | TipTap | Document editing and formatting |
| CRDT engine | Yjs | Concurrent editing and update merging |
| Local Yjs persistence | y-indexeddb | Persist local Yjs document state |
| Local app data | IndexedDB | Documents, metadata, pending state and local records |
| Realtime transport | WebSocket + y-websocket | Exchange Yjs updates |
| PWA | Web App Manifest + Service Worker | Installability and offline app-shell loading |
| Backend | Node.js + Express | APIs, authentication and host/server management |
| Database | MongoDB | Users, document metadata, permissions, revisions and conflict records |
| Authentication | JWT + bcrypt | Authentication and password hashing |
| Validation | Zod (recommended) | Validate API input and shared data contracts |

**Transport decision:** Use WebSocket for both hosted online collaboration and the local-network host. Do not add Socket.IO or WebRTC in the first implementation. The local host is a separately started Node.js process/service; the browser PWA connects to it over the LAN.

**Persistence decision:** IndexedDB is the device's local source of work. MongoDB stores server-side account/document metadata, durable revisions and conflict records. The collaboration server must persist Yjs state/updates so a server restart does not erase shared documents.

---

## 3. High-level architecture

```text
                  ONLINE MODE
       User A ───────┐
       User B ───────┼── Internet ── Hosted WebSocket/API
       User C ───────┘                    │
                                         MongoDB
                                            │
                                     Durable updates
                                            │
                  OFFLINE LAN MODE          │
       Device A ─────┐                      │
       Device B ─────┼── Local Wi-Fi ── Local WebSocket Host
       Device C ─────┘                      │
                                            │
       Each device: React + TipTap + Yjs + IndexedDB
```

Each client keeps its own local document state. Yjs exchanges document updates when a transport is available. The app uses either the hosted collaboration endpoint or a local LAN endpoint, depending on the selected connection mode.

---

## 4. Implementation phases

Complete each phase, run its checks, and commit the working milestone before moving forward.

### Phase 0 — Development environment and repository

**Tasks**
1. Check Node.js and npm versions; use a supported Node.js LTS release.
2. Create a Git repository named `offlinemesh`.
3. Create the React + TypeScript + Vite application.
4. Run the starter app and confirm it opens.

**Commands**
```bash
npm create vite@latest offlinemesh -- --template react-ts
cd offlinemesh
npm install
npm run dev
```

**Acceptance checks**
- Vite app opens in the browser.
- No TypeScript or build errors.
- Initial Git commit is created.

### Phase 1 — Frontend foundation and Google Docs-style UI

**Tasks**
1. Install and configure Tailwind CSS using the current Vite integration instructions.
2. Build the document dashboard and document list.
3. Build the top bar: app name, document title, connection/save status, share action and user profile.
4. Build the formatting toolbar.
5. Build the central document page/canvas.
6. Add collaborator presence area.
7. Add status indicators: Offline, Connecting, Syncing, Synced and Online.
8. Add responsive layout for laptop and mobile.

**Suggested initial folders**
```text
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
  lib/
  types/
  styles/
```

**Acceptance checks**
- Dashboard and editor screen render.
- User can open a document from the dashboard.
- Layout is usable at laptop and mobile widths.
- Status indicators are initially mocked and clearly separated from real connection state.

### Phase 2 — Rich-text editor and document operations

**Tasks**
1. Install TipTap and required extensions.
2. Implement paragraphs, headings, bold, italic, underline, bullet lists and numbered lists.
3. Add text alignment and links if time allows.
4. Implement document title editing.
5. Implement create, open, rename and delete document actions.
6. Define and validate the document data model.

**Acceptance checks**
- User can create and edit multiple documents.
- Formatting behaves correctly.
- Switching documents loads the correct content.
- Refresh behaviour is not yet considered complete until local persistence is added.

### Phase 3 — Offline independent editing and local persistence

This phase implements the storage foundation for Feature 1.

**Tasks**
1. Create an IndexedDB data layer for document metadata and document content.
2. Save changes locally with a debounce or transaction strategy.
3. Load local documents at startup.
4. Add visible save states: Saving, Saved locally and Save failed.
5. Handle storage quota/errors without silently losing editor state.
6. Keep local pending changes until the server confirms they have been synchronized.
7. Add a clear offline indicator using browser connection events plus actual transport state; do not rely only on `navigator.onLine`.

**Acceptance checks**
- Create a document, type content, refresh and verify content remains.
- Disconnect internet and edit the previously loaded document.
- Refresh while offline and verify the local content remains.
- Test separately on three browser profiles/devices to represent Users A, B and C.
- Confirm each device retains its own offline edits.

### Phase 4 — PWA and offline app launch

**Tasks**
1. Add a Web App Manifest with name, icons, theme colour and standalone display mode.
2. Add a Service Worker to cache the app shell and required static assets.
3. Define safe cache updates and version handling.
4. Test installation in supported browsers.
5. Keep user documents in IndexedDB; the Service Worker cache is for application assets, not the document database.
6. Display a first-use explanation: the app and document must be loaded or received before they can be used offline.

**Acceptance checks**
- App can be installed from a supported browser.
- After the first successful load, the app shell opens without internet.
- Previously stored documents remain accessible.
- A fresh device with no cached app/document is not falsely claimed to work offline.

### Phase 5 — Yjs + TipTap collaboration model and local Yjs persistence

**Tasks**
1. Create one `Y.Doc` per collaborative document.
2. Integrate TipTap Collaboration and CollaborationCursor/Awareness support as appropriate.
3. Define a stable document identifier and shared Yjs content structure.
4. Add `y-indexeddb` so Yjs document updates persist locally.
5. Define user identity and awareness metadata for cursors/presence.
6. Test two local browser sessions using a temporary collaboration provider.
7. Confirm local edits are retained when the browser closes and reopens.

**Acceptance checks**
- Two connected test sessions exchange edits.
- Concurrent edits converge without one whole document overwriting the other.
- Local Yjs state restores after reload.
- Cursor/presence data is treated as ephemeral and not mistaken for durable document content.

### Phase 6 — Online real-time collaboration

This phase implements Feature 3.

**Tasks**
1. Add the hosted Node.js WebSocket collaboration service using the Yjs websocket protocol/provider.
2. Add Express APIs for document metadata and access checks.
3. Authenticate the user before allowing access to a private document room.
4. Persist Yjs document updates or snapshots on the server.
5. Add reconnect/backoff handling and a clear connection state.
6. Add collaborator presence and live cursors.
7. Ensure a client with offline pending updates can reconnect and exchange updates.

**Acceptance checks**
- Two devices on different internet connections edit the same document live.
- Disconnect one device, edit on another, then reconnect the first and verify convergence.
- Restart the collaboration server and verify stored document state is recovered.
- A user without permission cannot join a private document.

### Phase 7 — Offline LAN real-time collaboration

This phase implements Feature 2.

**Tasks**
1. Package a local collaboration host as a Node.js process that can be started on a laptop.
2. Bind the local host to a LAN-accessible interface, not only `localhost`.
3. Show the host's local IP/port and a clear connection instruction.
4. Connect other devices on the same Wi-Fi/hotspot to that local WebSocket endpoint.
5. Configure the host firewall and test browser secure-context/network restrictions where relevant.
6. Allow users to select Local Network mode versus Online mode.
7. Keep local edits in IndexedDB if the local host disconnects.
8. Test with internet/WAN disabled while the Wi-Fi/hotspot LAN remains active.

**Acceptance checks**
- At least three devices connect to the same local host.
- Changes appear on the other connected devices.
- Turn off internet/WAN access but keep the local network running; live editing continues.
- Stop the local host; clients can still edit locally and do not lose work.
- Restart the host and reconnect; updates synchronize.

**Honest limitation:** A PWA cannot start a Node server on the user's laptop or automatically discover a host on every network. For the hackathon prototype, the host is started separately and its local address is entered or shared with the other devices.

### Phase 8 — Smart conflict intelligence and recovery

This phase implements Feature 4. It is a custom product capability, not a feature supplied automatically by Yjs.

#### 8.1 Define the conflict policy

Start with paragraph-level conflicts:
- Every paragraph has a stable ID.
- A client edit is associated with the paragraph ID and the revision/baseline it was based on.
- If two users submit different changes to the same paragraph from the same baseline before either has incorporated the other's edit, mark that paragraph for review.
- Edits to different paragraph IDs are not marked as conflicts by this rule.
- Yjs still handles underlying operation synchronization; the conflict record preserves review candidates separately.

#### 8.2 Preserve candidate versions

For each reviewable conflict, store:
- Document ID and paragraph ID.
- Baseline paragraph content and baseline revision.
- User A's candidate content, user ID and change metadata.
- User B's candidate content, user ID and change metadata.
- Detection time and conflict status.
- Any later resolution and the chosen result.

Never overwrite a candidate when a new candidate arrives. Support more than two candidates if additional users edit the same paragraph.

#### 8.3 Build conflict review UI

**Tasks**
1. Highlight paragraphs that need review.
2. Open a conflict panel from the highlighted paragraph.
3. Show baseline, User A's version and User B's version side by side.
4. Highlight text differences.
5. Offer Use A, Use B and Edit combined version actions.
6. Keep the original candidates visible until the resolution is saved.
7. Apply the selected result as a new document revision.
8. Keep a history record with who resolved it and when.

#### 8.4 Suggested merged version

**Tasks**
1. Start with deterministic, rule-based suggestions for simple cases.
2. If two edits affect different parts of a paragraph and can be combined without ambiguity, offer a combined draft.
3. If both users replace the same phrase with incompatible alternatives, do not pretend there is one objectively correct merge; show both choices and ask for a human decision.
4. Any generated suggestion is labelled as a suggestion and is never applied without user approval.
5. If an AI service is considered later, make it optional, preserve privacy, and never make it a dependency for core offline conflict recovery.

**Acceptance checks**
- Two users edit different paragraphs: changes merge and no conflict is raised.
- Two users edit the same paragraph from the same baseline: both candidate versions and the baseline are retained.
- Conflict is visibly highlighted.
- User can select A, B or edit/accept a suggestion.
- Resolution is saved as a new revision.
- Previous candidates can still be reviewed/restored.
- A third candidate does not silently erase the first two.

### Phase 9 — Accounts, permissions and durable backend

**Tasks**
1. Add MongoDB connection and environment-based configuration.
2. Add user registration and login.
3. Hash passwords with bcrypt.
4. Issue and validate JWTs; keep secrets out of source control.
5. Add document ownership and sharing permissions.
6. Protect REST APIs and WebSocket room access.
7. Persist document metadata, revisions and conflict records.
8. Add validation, error responses and basic rate limiting.

**Acceptance checks**
- Users can register and log in.
- Owner can share a document with another permitted user.
- Private documents are not accessible without permission.
- Server restart does not erase durable documents or conflict history.

### Phase 10 — End-to-end testing and hackathon demo

**Mandatory test scenarios**
1. User A, B and C each edit their own local copy while disconnected; local changes survive refresh.
2. Users make compatible changes offline, reconnect and synchronize without losing either set of changes.
3. Three devices collaborate through one LAN host while WAN/internet is disabled.
4. Two users in different locations collaborate online.
5. Two users edit separate paragraphs; changes converge without a conflict prompt.
6. Two users edit the same paragraph from a common baseline; both versions are preserved for review.
7. User resolves the conflict and the chosen result becomes the current revision.
8. Restart the hosted server and verify durable document state is recovered.
9. Test reconnects, duplicate update delivery, host shutdown, invalid permissions and browser refresh.

**Recommended demo sequence**
1. Show the editor and open one shared document on three devices.
2. Demonstrate online real-time collaboration.
3. Disconnect one or more devices and demonstrate independent offline editing.
4. Reconnect and show synchronization.
5. Disable internet/WAN while keeping the local hotspot/Wi-Fi active; demonstrate LAN collaboration.
6. Make competing edits to the same paragraph and open the conflict panel.
7. Compare both versions, accept or edit a suggested result, and show conflict history.

---

## 5. Suggested final project structure

Start with a single Vite app. Split the repository when the backend is introduced.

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

Do not create all folders before they are needed. Add them as the corresponding phase begins.

## 6. Scope control

### Required for the four-feature demonstration
- Rich-text document editor.
- Offline independent editing with local persistence.
- Installable/offline-launching PWA.
- Yjs-based concurrent synchronization.
- Online collaboration.
- Same-Wi-Fi collaboration through a local host.
- Paragraph-level conflict detection, preservation, comparison and resolution.
- Reconnection and durable persistence tests.

### Only after all four core features work
- Comments and mentions.
- PDF/DOCX export.
- Advanced formatting.
- Detailed revision timeline UI.
- More advanced semantic or AI-assisted merge suggestions.

## 7. Development rules

- Implement one phase at a time.
- Do not mark a feature complete because its screen exists; the behaviour must work.
- Test with separate devices/browser profiles, not only two tabs.
- Test LAN mode with internet/WAN disabled.
- Test offline mode after a successful first load.
- Commit each working milestone to Git.
- Keep the four product features visible in the README and final demo.
- Do not claim Yjs alone provides semantic conflict detection or suggested merging.
- Preserve original user changes and require approval before applying a suggested merge.

## 8. First action

Start with **Phase 0 only**:

```bash
npm create vite@latest offlinemesh -- --template react-ts
cd offlinemesh
npm install
npm run dev
```

Confirm that the starter app opens. Then proceed to Phase 1. Do not install every library or build the backend all at once.
