# LinkUp — Social Media App (Like FaceBook )

Full-stack social network: **Spring Boot 3.5 (Java) + PostgreSQL + Angular 20**.

Features: JWT auth, posting (text + images), news feed, likes, comments, sharing,
friend requests, real-time chat (WebSocket/STOMP), profiles with avatars, user search.

![screen1](screen_1.png)
![screen2](screen_2.png)
![screen3](screen_3.png)


## Run it (Windows)

Open two terminals in the project root:

```powershell
# Terminal 1 — database + backend (http://localhost:8080)
.\start-backend.ps1

# Terminal 2 — frontend (http://localhost:4200)
.\start-frontend.ps1
```

Then open **http://localhost:4200** and log in with a demo account:
`alice`, `bob`, or `carol` — password `password123` (or create your own).

Tip: open two different browsers (or a private window) with two accounts to see
real-time chat and friend requests working live.

## How it's wired

| Piece | Detail |
|---|---|
| Database | Project-local PostgreSQL 18 instance, data in `.pgdata/`, port **5433**, db `socialmedia` |
| Backend | `backend/`, Maven (portable copy in `.tools/`), REST under `/api/**`, STOMP WebSocket at `/ws` |
| Frontend | `frontend/`, Angular dev server proxies `/api`, `/uploads`, `/ws` to port 8080 |
| Images | Uploaded to `backend/uploads/`, served at `/uploads/**` |

## Architecture notes

- **Entities:** User, Post (a share is a Post pointing at the original), Comment, PostLike, Friendship (PENDING/ACCEPTED), Message
- **Auth:** stateless JWT (`Authorization: Bearer …`); the WebSocket CONNECT frame is authenticated the same way
- **Chat:** client SENDs to `/app/chat.send`; both parties receive on `/user/queue/messages`; REST fallback at `POST /api/chat/send`
- Schema is auto-managed by Hibernate (`ddl-auto: update`); demo data seeds only when the `users` table is empty
