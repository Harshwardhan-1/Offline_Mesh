# OfflineMesh — API & WebSocket Specification

All REST request/response payloads are validated using **Zod** schemas. Protected routes require an `Authorization: Bearer <jwt>` header.

---

## 1. Authentication Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new user (password hashed with bcrypt) |
| `POST` | `/api/auth/login` | Authenticate user and return JWT + user profile |
| `GET` | `/api/auth/me` | Validate token and return current authenticated user |

---

## 2. Document Management Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/documents` | List documents owned by or shared with the authenticated user |
| `POST` | `/api/documents` | Create a new document and initialize its `Y.Doc` record |
| `GET` | `/api/documents/:id` | Fetch document metadata, permissions, and current revision |
| `PATCH` | `/api/documents/:id` | Update document title or metadata |
| `DELETE` | `/api/documents/:id` | Delete a document (owner only) |
| `POST` | `/api/documents/:id/share` | Share a document with another user or generate a share code |

---

## 3. Conflict Intelligence & Revision Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/documents/:id/conflicts` | List open and resolved paragraph conflicts for a document |
| `POST` | `/api/documents/:id/conflicts` | Submit a detected paragraph conflict candidate (appends without overwriting) |
| `POST` | `/api/documents/:id/conflicts/:conflictId/resolve` | Submit user-approved resolution (`use_candidate` or `custom_merged`) |
| `GET` | `/api/documents/:id/revisions` | Fetch document revision and conflict resolution history |

### Example: Resolve Conflict Request
`POST /api/documents/:id/conflicts/:conflictId/resolve`
```json
{
  "resolutionType": "custom_merged",
  "selectedCandidateIds": ["cand_1", "cand_2"],
  "resolvedContent": "Engineering freeze is scheduled for March 15, with partner rollout on April 2."
}
```

### Example: Resolve Conflict Response
```json
{
  "conflictId": "conf_789",
  "status": "resolved",
  "newRevision": 15,
  "resolvedBy": "user_A",
  "resolvedAt": "2026-12-23T10:20:00.000Z"
}
```

---

## 4. Real-Time Collaboration WebSocket (`y-websocket`)

OfflineMesh uses standard WebSocket + `y-websocket` for both **Online Mode** and **Offline LAN Mode** (no Socket.IO or WebRTC).

### Online Mode Endpoint
- **URL:** `wss://<hosted-domain>/collab/:documentId?token=<jwt>`
- **Handshake:** Server validates JWT and checks MongoDB document membership before allowing room entry.
- **Sync:** Exchanges binary Yjs state vectors, incremental document updates, and ephemeral Awareness messages (cursors, collaborator names/colors).
- **Durability:** Server persists Yjs updates/snapshots to MongoDB so restarts recover the latest state.

### Offline LAN Mode Endpoint
- **URL:** `ws://<local-host-ip>:<port>/collab/:documentId`
- **Host Binding:** Local Node.js host binds to `0.0.0.0:<port>` on the shared Wi-Fi or mobile hotspot.
- **Behaviour:** Exchanges live Yjs updates and Awareness cursors directly over LAN with zero internet/WAN dependency. If the local host shuts down, clients seamlessly fall back to local IndexedDB editing.