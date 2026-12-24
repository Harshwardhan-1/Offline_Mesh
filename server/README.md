# OfflineMesh Server

The backend owns authenticated document metadata, permissions, durable Yjs snapshots, conflicts, and revisions. The frontend’s IndexedDB and LAN host remain independent, so locally saved documents continue to work while the hosted service is unreachable.

```sh
cp .env.example .env
# Set MONGODB_URI and a unique JWT_SECRET of at least 32 characters.
npm install
npm start
```

The API listens on `PORT` (default `4000`) and the authenticated Yjs endpoint is `ws://<host>/collab/:documentId?token=<jwt>`. Use TLS (`wss://`) behind a production reverse proxy.
