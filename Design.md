# OfflineMesh --- Design Document

## 1. Project Overview

**Project name:** OfflineMesh\
**Problem statement:** PS-29 --- Offline-First Collaborative Editor\
**Category:** Student Innovation & Emerging Technologies\
**Type:** Software

OfflineMesh is an offline-first collaborative text editor. Multiple
users can edit the same document without an internet connection. Each
user's changes are stored locally and synchronised when connectivity
returns.

The application must handle edits made independently by multiple users,
including edits that arrive in different orders. It should either merge
compatible changes into a consistent document or clearly identify
conflicts and provide a way to resolve them.

## 2. Goals

-   Allow users to create and edit documents while offline.
-   Save every local change reliably on the user's device.
-   Synchronise changes automatically after reconnection.
-   Support multiple users editing the same document.
-   Handle duplicate, delayed, and out-of-order synchronisation
    messages.
-   Prevent silent overwriting or loss of user changes.
-   Show sync status and make unresolved conflicts understandable.
-   Demonstrate that all clients eventually converge to the same
    document state.

## 3. Proposed Product

Build a **collaborative notes/document editor**, rather than a full word
processor.

The first version should support: - Creating and opening a shared
document. - Editing plain text. - Joining a document using a share code
or link. - Working offline. - Reconnecting and synchronising changes. -
Viewing the sync status. - Reviewing and resolving conflicts when
automatic merging is unsafe.

Keeping the editor focused on plain text makes the offline-sync problem
easier to implement and demonstrate reliably.

## 4. Users and Main Workflow

### User workflow

1.  A user creates a document.
2.  The application assigns the document a unique ID.
3.  Other users join through a share code or link.
4.  Each user receives the latest known document and its version
    information.
5.  Users can edit the document online or offline.
6.  Offline edits are saved locally as operations.
7.  When a device reconnects, it sends its pending operations to the
    server.
8.  The server checks operation IDs and document history, then processes
    the changes.
9.  Clients receive accepted changes or conflict information.
10. Every client updates its local document and sync status.

### Example scenario

-   User A and User B open the same document.
-   Both disconnect from the internet.
-   User A adds a paragraph at the beginning.
-   User B adds a different paragraph at the end.
-   User B reconnects first, followed by User A.
-   The system synchronises both sets of changes without silently
    deleting either one.
-   Both users eventually see the same final document.

## 5. Functional Requirements

  -----------------------------------------------------------------------
  ID                                  Requirement
  ----------------------------------- -----------------------------------
  FR-01                               Users can create and open
                                      documents.

  FR-02                               Users can join a shared document.

  FR-03                               Editing must work without an
                                      internet connection.

  FR-04                               Local edits must be saved
                                      persistently.

  FR-05                               The application must detect
                                      reconnection and start sync.

  FR-06                               The server must reject duplicate
                                      operations safely.

  FR-07                               Concurrent edits must be merged or
                                      presented as explicit conflicts.

  FR-08                               Users must be able to review and
                                      resolve conflicts.

  FR-09                               The UI must display Offline,
                                      Syncing, Synced, or Conflict
                                      status.

  FR-10                               Users must be able to retry failed
                                      synchronisation.
  -----------------------------------------------------------------------

## 6. Non-Functional Requirements

-   **Reliability:** A browser refresh or temporary network failure
    should not erase saved local edits.
-   **Consistency:** Replicas should converge after all valid operations
    have been synchronised.
-   **Usability:** Sync state and conflicts should be easy to
    understand.
-   **Performance:** Normal typing should not wait for a server
    response.
-   **Security:** Only authorised users should access a shared document.
-   **Maintainability:** Synchronisation logic should be separate from
    the editor UI.

## 7. Technology Stack

A practical stack for the prototype:

  -----------------------------------------------------------------------
  Layer                   Technology              Purpose
  ----------------------- ----------------------- -----------------------
  Frontend                React                   Editor interface

  Language                TypeScript              Safer application and
                                                  sync logic

  Styling                 Tailwind CSS            Responsive interface

  Local storage           IndexedDB               Persist documents and
                                                  pending operations

  Backend                 Node.js + Express       API and synchronisation
                                                  service

  Database                MongoDB                 Store documents, users,
                                                  and operation history

  Real-time transport     WebSocket / Socket.IO   Deliver updates when
                                                  users are online

  Offline detection       Browser Network API     Trigger reconnection
                          events                  attempts
  -----------------------------------------------------------------------

**Important:** The browser's online event is only a signal to attempt a
connection. The application should confirm that the backend is reachable
before marking the user as connected.

## 8. High-Level Architecture

``` mermaid
flowchart TB
    subgraph ClientA["User A — Browser"]
        EA["Text Editor"]
        SA["Sync Manager"]
        LA[("IndexedDB")]
        EA <--> SA
        SA <--> LA
    end

    subgraph ClientB["User B — Browser"]
        EB["Text Editor"]
        SB["Sync Manager"]
        LB[("IndexedDB")]
        EB <--> SB
        SB <--> LB
    end

    SA <-->|"HTTP / WebSocket"| API["Backend API"]
    SB <-->|"HTTP / WebSocket"| API
    API --> SYNC["Sync & Conflict Engine"]
    SYNC <--> DB[("MongoDB")]
```

### Component responsibilities

**React Editor** - Displays the document. - Accepts user input. -
Updates the local document immediately. - Shows connection and conflict
indicators.

**Local Storage** - Stores the latest local document state. - Stores
operations that have not yet been acknowledged by the server. - Retains
document metadata and sync checkpoints.

**Sync Manager** - Tracks connection state. - Queues local operations. -
Sends pending operations after reconnection. - Receives remote
operations and applies them locally. - Retries failed requests safely.

**Backend API** - Authenticates users. - Checks document permissions. -
Accepts synchronisation batches. - Returns missing operations and the
latest server version.

**Sync & Conflict Engine** - Validates operation IDs and dependencies. -
Detects duplicate and concurrent operations. - Applies the selected
merge strategy. - Records operation history.

**MongoDB** - Stores document metadata, members, operation history, and
snapshots.

## 9. Synchronisation and Conflict-Resolution Strategy

### Recommended approach: Operation-based synchronisation with explicit conflict recovery

For the prototype, represent each edit as an operation instead of
sending only the entire document text.

An operation can contain:

``` json
{
  "operationId": "unique-operation-id",
  "documentId": "document-123",
  "userId": "user-A",
  "deviceId": "device-A",
  "baseVersion": 12,
  "type": "insert",
  "position": 0,
  "text": "Hello from User A",
  "createdAt": "2026-12-23T10:00:00.000Z"
}
```

The example is illustrative. The implementation should generate unique
IDs and use a consistent position/operation model.

### Operation lifecycle

1.  The user edits the document.
2.  The client updates the editor immediately.
3.  The client creates an operation and saves it in IndexedDB.
4.  If online, the Sync Manager sends the operation to the server.
5.  The server checks whether the operation ID has already been
    processed.
6.  The server validates the operation against the document history.
7.  The server accepts, transforms, or flags the operation.
8.  The server acknowledges accepted operations.
9.  The client marks acknowledged operations as synced.

### Handling concurrent edits

A simple last-write-wins strategy for the entire document is **not
recommended**, because it can silently discard another user's work.

Use these rules:

-   **Independent edits:** Merge when their affected ranges do not
    overlap.
-   **Same-position insertions:** Apply a deterministic tie-break rule,
    such as ordering by operation ID.
-   **Overlapping edits:** Do not silently choose one user's text.
    Preserve both versions and show a conflict-resolution interface.
-   **Duplicate operations:** Ignore an operation already accepted by
    its ID.
-   **Out-of-order operations:** Check dependencies and request missing
    operations before applying dependent changes.
-   **Deleted or changed text:** If an operation's target no longer
    matches the expected base state, flag it for transformation or
    explicit recovery.

For a production-grade editor, a proven CRDT or Operational
Transformation library is preferable to implementing a complete
text-merging algorithm from scratch. The prototype can use a
deliberately limited operation model, provided its limitations are
documented and its conflict behaviour is tested.

### Conflict-resolution interface

When an overlapping edit cannot be merged safely, show:

-   The current document text.
-   The conflicting version or change.
-   The author/device associated with each change.
-   Options to keep one version, combine the text manually, or restore
    the other version.
-   A confirmation before applying the resolution.

Never discard the unselected version immediately. Keep it in conflict
history so the user can recover it.

## 10. Data Model

### Document

``` json
{
  "_id": "document-123",
  "title": "Team Notes",
  "members": ["user-A", "user-B"],
  "serverVersion": 15,
  "createdAt": "2026-12-23T09:00:00.000Z",
  "updatedAt": "2026-12-23T10:30:00.000Z"
}
```

### Operation

``` json
{
  "_id": "unique-operation-id",
  "documentId": "document-123",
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

### Local pending operation

``` json
{
  "operationId": "unique-operation-id",
  "documentId": "document-123",
  "payload": {
    "type": "insert",
    "position": 0,
    "text": "Offline edit"
  },
  "baseVersion": 12,
  "syncStatus": "pending"
}
```

The local pending-operation record should be removed or marked
acknowledged only after the server confirms successful processing.

## 11. API Design

  ----------------------------------------------------------------------------------------------------
  Method                  Endpoint                                             Purpose
  ----------------------- ---------------------------------------------------- -----------------------
  POST                    `/api/documents`                                     Create a document

  GET                     `/api/documents/:id`                                 Fetch document and
                                                                               metadata

  POST                    `/api/documents/:id/join`                            Join a shared document

  GET                     `/api/documents/:id/operations?since=12`             Fetch operations after
                                                                               a version

  POST                    `/api/documents/:id/sync`                            Upload pending
                                                                               operations

  POST                    `/api/documents/:id/conflicts/:conflictId/resolve`   Submit a conflict
                                                                               resolution
  ----------------------------------------------------------------------------------------------------

### Example sync request

``` json
{
  "deviceId": "device-A",
  "lastKnownServerVersion": 12,
  "operations": [
    {
      "operationId": "operation-001",
      "baseVersion": 12,
      "type": "insert",
      "payload": {
        "position": 0,
        "text": "Offline edit"
      }
    }
  ]
}
```

### Example sync response

``` json
{
  "status": "partial",
  "serverVersion": 14,
  "acceptedOperationIds": ["operation-001"],
  "conflicts": [],
  "missingOperations": []
}
```

The API should return per-operation results so one rejected operation
does not cause accepted operations to be uploaded again unnecessarily.

## 12. User Interface Design

### Main editor screen

The main screen should contain:

-   **Top bar:** Document title, share action, and connection status.
-   **Editor area:** A clean, distraction-free text editing surface.
-   **Collaborators:** Names or initials of other document members.
-   **Sync indicator:** Offline, Syncing, Synced, or Conflict.
-   **Conflict panel:** Appears only when a conflict needs user
    attention.

### Suggested status labels

  -----------------------------------------------------------------------
  State                   UI label                Meaning
  ----------------------- ----------------------- -----------------------
  Offline                 Offline --- changes     No server connection;
                          saved locally           local editing continues

  Syncing                 Syncing changes...      Pending operations are
                                                  being processed

  Synced                  All changes synced      Server has acknowledged
                                                  local changes

  Conflict                Action required         One or more changes
                                                  need review

  Error                   Sync failed --- retry   Connection or server
                                                  request failed
  -----------------------------------------------------------------------

Do not show "Synced" merely because the browser reports that it is
online. Show it only when there are no unacknowledged local operations
and the server has confirmed the latest sync.

## 13. Security and Data Protection

-   Authenticate users before allowing access to private documents.
-   Verify document membership on every read and write request.
-   Validate operation types, payload sizes, and document IDs.
-   Use HTTPS in deployment.
-   Avoid trusting user IDs supplied by the client without checking the
    authenticated session.
-   Keep conflict history until the user or an authorised retention
    policy removes it.
-   Do not expose one user's private local data to another user.

## 14. Testing and Demonstration Plan

The demonstration should prove that OfflineMesh handles independent
offline edits and reconnection in different orders.

  -----------------------------------------------------------------------
  Test                    Steps                   Expected result
  ----------------------- ----------------------- -----------------------
  T1: Basic offline edit  Disconnect one client,  Local edit is saved and
                          edit, reconnect         synchronised

  T2: Two independent     Two users edit          Both edits appear in
  edits                   different sections      the final document
                          offline                 

  T3: Reverse reconnect   Repeat T2, but          Final document still
  order                   reconnect users in the  converges
                          opposite order          

  T4: Duplicate upload    Send the same operation Operation is applied
                          twice                   only once

  T5: Overlapping edits   Two users modify the    Conflict is shown;
                          same text offline       neither version is
                                                  silently lost

  T6: Refresh while       Edit offline and        Saved local edits
  offline                 refresh the page        remain

  T7: Temporary server    Stop the backend during Pending operations
  failure                 sync, then restart it   retry successfully

  T8: Out-of-order        Deliver dependent       Client waits for
  delivery                operations in the wrong dependencies or
                          order                   recovers missing
                                                  operations
  -----------------------------------------------------------------------

### Required hackathon demonstration

1.  Open the same document in two separate browser sessions.
2.  Confirm both sessions have the same initial content.
3.  Disconnect both sessions from the network.
4.  Make different edits in each session.
5.  Reconnect User B first.
6.  Reconnect User A afterwards.
7.  Show the final document in both sessions.
8.  Repeat with the reconnect order reversed.
9.  Demonstrate an overlapping edit and show the conflict-resolution UI.
10. Verify that both clients eventually display the same resolved
    content.

## 15. Development Roadmap

### Phase 1 --- Editor foundation

-   Set up React and backend projects.
-   Build document creation and editing.
-   Add local persistence with IndexedDB.

### Phase 2 --- Offline support

-   Save local operations.
-   Add connection monitoring.
-   Add a pending-operation queue.

### Phase 3 --- Synchronisation

-   Build sync APIs.
-   Add operation IDs and server acknowledgements.
-   Add retry and duplicate protection.

### Phase 4 --- Conflict handling

-   Implement deterministic merging for supported independent edits.
-   Add explicit conflict detection.
-   Build the conflict-resolution interface.

### Phase 5 --- Testing and presentation

-   Test multiple browser sessions.
-   Test reconnecting in different orders.
-   Prepare the hackathon demonstration.
-   Document known limitations.

## 16. MVP Scope and Future Improvements

### Must have for the hackathon MVP

-   Plain-text collaborative editor.
-   At least two independent browser sessions.
-   Offline editing with IndexedDB persistence.
-   Automatic sync after reconnection.
-   Duplicate-operation protection.
-   A clear conflict-recovery flow.
-   Demonstration of convergence under different reconnect orders.

### Future improvements

-   Rich-text formatting.
-   Live cursors and collaborator presence.
-   Comments and document version history.
-   More advanced CRDT-based merging.
-   Mobile application support.
-   End-to-end encryption.
-   Attachments and image support.

## 17. Success Criteria

OfflineMesh will meet its core objective when:

1.  Users can continue editing while disconnected.
2.  Local changes survive refreshes and temporary network failures.
3.  Reconnecting in different orders does not silently lose independent
    edits.
4.  Duplicate operations do not create duplicate content.
5.  Overlapping changes are preserved and presented for explicit
    resolution.
6.  All connected clients eventually converge to the same document after
    synchronisation and conflict resolution.

## 18. Key Design Decision

OfflineMesh should begin as a **plain-text collaborative notes editor**
with offline persistence, operation-based synchronisation, and explicit
conflict recovery.

The project's main innovation is not the text editor itself. It is the
reliable synchronisation experience: users can work independently,
reconnect in any order, and trust that their changes will either be
merged safely or preserved for review.
