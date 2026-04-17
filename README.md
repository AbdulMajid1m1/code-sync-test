# Code-Sync — Broadcast Message Feature

A real-time collaborative code editor with a new **admin broadcast** feature that lets the room admin push system-wide announcements to every connected user without interrupting ongoing chats or editing.

This repository implements the test task brief: add an admin-only broadcast message capability to the existing [Code-Sync](https://github.com/EPAMSYSTEM-Test/Code-Sync) collaborative editor.

---

## Feature summary

- **Admin-only UI** — the first user to join a room is auto-promoted to admin and sees a megaphone button in the sidebar. Non-admins never see the trigger.
- **Composed in a modal** — accessible dialog with live character counter, Escape/click-outside dismissal, disabled send when empty or over the 500-char limit.
- **Real-time delivery** — broadcast emitted via Socket.IO to the whole room (including the sender, so UX is consistent across tabs).
- **Distinct chat rendering** — broadcasts appear as a centered, bordered system banner with a megaphone icon, visually separated from regular chat bubbles.
- **Toast notification** — every client gets a toast so the announcement is noticed even if the chat panel is closed.
- **Server-side authorization** — the server never trusts the client's admin flag; every broadcast is re-validated against the server's user map.
- **Input validation** — message is trimmed, non-empty, and ≤ 500 characters, enforced on both client (for UX) and server (for security).
- **MongoDB audit log** — every broadcast is persisted best-effort to a `broadcast_logs` collection for debugging and auditing. If MongoDB is unreachable, the chat continues to work.
- **Responsive** — mobile sidebar is horizontally scrollable; modal adapts to all viewport sizes.

---

## Tech stack

- **Client**: React 18 + Vite + TypeScript + Tailwind CSS + Socket.IO client + react-hot-toast
- **Server**: Node.js + Express + Socket.IO + TypeScript + MongoDB (native driver)
- **Realtime transport**: WebSockets (Socket.IO)
- **Persistence**: MongoDB Atlas (optional, best-effort)

---

## Project structure

```
Code-Sync/
├── client/                          # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── chats/
│   │   │   │   ├── BroadcastModal.tsx       ← NEW: admin compose modal
│   │   │   │   ├── ChatInput.tsx
│   │   │   │   └── ChatList.tsx             ← UPDATED: renders broadcast banner
│   │   │   └── sidebar/
│   │   │       ├── Sidebar.tsx              ← UPDATED: admin-only megaphone button
│   │   │       └── sidebar-views/
│   │   │           └── SidebarButton.tsx    ← UPDATED: shrink-0 for mobile
│   │   ├── context/
│   │   │   └── ChatContext.tsx              ← UPDATED: receive-broadcast listener
│   │   └── types/
│   │       ├── chat.ts                      ← UPDATED: isBroadcast flag, BROADCAST_MAX_LENGTH
│   │       ├── socket.ts                    ← UPDATED: broadcast events
│   │       └── user.ts                      ← UPDATED: isAdmin flag
│   ├── .env.example
│   └── package.json
│
└── server/                          # Express + Socket.IO backend
    ├── src/
    │   ├── db/
    │   │   └── mongo.ts                     ← NEW: lazy Mongo client + logBroadcast()
    │   ├── types/
    │   │   ├── socket.ts                    ← UPDATED: broadcast events
    │   │   └── user.ts                      ← UPDATED: isAdmin flag
    │   └── server.ts                        ← UPDATED: admin promotion + broadcast handler
    ├── .env.example
    └── package.json
```

---

## Getting started

### Prerequisites

- Node.js ≥ 18
- A MongoDB connection string (optional — the app runs without it; only the audit log is skipped)

### 1. Clone

```bash
git clone https://github.com/AbdulMajid1m1/code-sync-test.git
cd code-sync-test
```

### 2. Server setup

```bash
cd server
npm install
cp .env.example .env   # then edit .env with your values
npm run dev
```

The server listens on `http://localhost:3000` and attempts to connect to MongoDB on startup. Broadcast logging is best-effort — if the connection fails, broadcasts still work, they just aren't persisted.

**Expected log output**:
```
Listening on port 3000
[mongo] connected to database "test_task_db"
```

### 3. Client setup

In a separate terminal:

```bash
cd client
npm install
cp .env.example .env   # then edit .env with your values
npm run dev
```

Vite serves the client on `http://localhost:5173`.

---

## Environment variables

### `server/.env`

```env
PORT=3000
MONGO_URL=mongodb+srv://<user>:<password>@<cluster>/<db>
MONGO_DB_NAME=test_task_db
```

### `client/.env`

```env
VITE_BACKEND_URL=http://localhost:3000
VITE_PISTON_API_URL=https://emkc.org/api/v2/piston
```

---

## How the broadcast feature works

### Admin assignment

On `JOIN_REQUEST`, the server checks if the room is empty. If yes, the joining user is promoted to admin (`isAdmin: true`) in the server-side user map. The admin flag is returned to the client via `JOIN_ACCEPTED`, which drives the UI (shows the megaphone button only if `currentUser.isAdmin === true`).

The client never declares its own admin status — the server is the source of truth.

### Sending a broadcast

```
Admin client                    Server                      All clients in room
     │                            │                                  │
     │  emit BROADCAST_MESSAGE    │                                  │
     ├───────────────────────────►│                                  │
     │                            │  1. look up sender in user map   │
     │                            │  2. check sender.isAdmin         │
     │                            │  3. trim + validate message      │
     │                            │  4. emit RECEIVE_BROADCAST       │
     │                            ├─────────────────────────────────►│
     │  RECEIVE_BROADCAST         │                                  │
     │◄───────────────────────────┤                                  │
     │                            │  5. logBroadcast() (fire-and-forget Mongo write)
```

### Validation

| Rule | Client | Server |
|---|---|---|
| Sender must be admin | UI hides trigger | `BROADCAST_REJECTED` if `!sender.isAdmin` |
| Message must be non-empty | Send button disabled | `BROADCAST_REJECTED` if trimmed length === 0 |
| Message ≤ 500 chars | Textarea hard-caps input + live counter | `BROADCAST_REJECTED` if length > 500 |

Rejection reasons are surfaced as red toast notifications on the admin's client.

---

## Socket.IO events (added)

| Event | Direction | Payload |
|---|---|---|
| `broadcast-message` | client → server | `{ message: string }` |
| `receive-broadcast` | server → all clients in room | `{ message: ChatMessage & { isBroadcast: true } }` |
| `broadcast-rejected` | server → sender only | `{ reason: string }` |

---

## Testing

### Manual multi-user test

1. Open `http://localhost:5173` in a regular browser window. Enter a username, generate a Room ID, join — you're the **admin**.
2. Open a second browser window (Incognito works) on the same URL, enter a different username, paste the same Room ID, join.
3. In the admin's window, you'll see a green megaphone icon in the sidebar. Non-admin won't.
4. Click the megaphone → type a message → Send.
5. Both windows show a green-bordered broadcast banner in chat + a toast.

### Edge cases to verify

- Empty message → Send button disabled.
- > 500 chars → hard-capped at input; counter turns red below 50 chars remaining.
- Non-admin → megaphone button not rendered; if event forged via DevTools, server rejects with a red toast.
- Admin disconnects → remaining users see no new admin (first-user rule, by design).
- Regular chat still works during and after a broadcast.

### Type checking

```bash
cd server && npx tsc --noEmit
cd client && npx tsc --noEmit
```

Both pass cleanly.

---

## Design decisions

- **Server is the source of truth for admin** — the client never declares its own admin status. This prevents trivial spoofing.
- **Persistence is best-effort** — MongoDB logging is fire-and-forget. If the DB is unreachable, the chat continues to work. The `logBroadcast()` helper swallows all exceptions.
- **No new frameworks introduced** — reused the existing stack (Tailwind theme tokens, React context, Socket.IO enums, `react-icons`, `react-hot-toast`). Only one new dependency: the official `mongodb` driver.
- **Validation happens on both sides** — client-side for UX (disabled button, live char counter), server-side for security (re-trims, re-checks admin flag, re-checks length).
- **Broadcasts live in the same message list as chat** — appended to the existing `messages` array with an `isBroadcast` flag, so existing iteration code continues to work.
- **Accessible modal** — `role="dialog"`, `aria-modal`, `aria-labelledby`, Escape-to-close, click-outside-to-close, focus management.

---

## What was changed

### New files (4)
| File | Purpose |
|---|---|
| `server/src/db/mongo.ts` | Lazy MongoDB connection + best-effort `logBroadcast()` |
| `server/.env.example` | Template for required env vars |
| `client/src/components/chats/BroadcastModal.tsx` | Accessible admin compose modal |
| `client/.env.example` | Template for required env vars |

### Modified files (9)
| File | Change |
|---|---|
| `server/src/server.ts` | Admin promotion on join + broadcast handler + Mongo logging |
| `server/src/types/socket.ts` | Added broadcast enum events |
| `server/src/types/user.ts` | Added `isAdmin?: boolean` |
| `client/src/types/socket.ts` | Mirror of server enum |
| `client/src/types/user.ts` | `isAdmin?: boolean` on `User` |
| `client/src/types/chat.ts` | `isBroadcast?: boolean`, `BROADCAST_MAX_LENGTH` |
| `client/src/context/ChatContext.tsx` | Broadcast + rejection listeners |
| `client/src/components/sidebar/Sidebar.tsx` | Admin-only megaphone + mobile scrollable rail |
| `client/src/components/sidebar/sidebar-views/SidebarButton.tsx` | `shrink-0` for mobile overflow |
| `client/src/components/chats/ChatList.tsx` | Distinct rendering for broadcast messages |

### Dependencies
- Server: added `mongodb` (native driver).
- Client: no new dependencies.

---

## Walkthrough

A Loom walkthrough demonstrating the feature end-to-end:
📹 https://www.loom.com/share/c421615d4dfb40e786fae76eb0ef916a

---

## License

Inherits the license of the original [Code-Sync](https://github.com/EPAMSYSTEM-Test/Code-Sync) project.
