# LinkUp — Social Media App (Spring Boot + PostgreSQL + Angular)

Read PLAN.md for the feature list, task checklist, and environment quirks. Key facts:

## Commands
- Backend build: `.tools\apache-maven-3.9.9\bin\mvn.cmd -q -f backend\pom.xml compile` (Maven is NOT on PATH)
- Backend run: `start-backend.ps1` (starts DB first) — http://localhost:8080
- Frontend: `cd frontend; npm start` — http://localhost:4200 (proxy to 8080; `npm run build` to verify)
- Database: project-local PostgreSQL 18, port **5433**, db `socialmedia`, user `postgres`, trust auth,
  data in `.pgdata/`. Start via `start-db.ps1`. NEVER touch the machine's 5432 service (password unknown).

## Constraints
- JDK 26 is the only Java → **no Lombok**; entities use explicit getters/setters; `java.version=17` in pom.
- DTOs are records nested in `dto/Dtos.java` — add new DTOs there, not in new files.
- Angular 20 standalone, single-file components (inline template+styles), signals, native control flow (@if/@for).
- Frontend talks to relative URLs (`/api/...`) — the dev-server proxy handles routing; don't hardcode ports.
- Demo logins: alice / bob / carol, password `password123` (seeded when users table is empty).

## Gotchas
- WebSocket auth: JWT goes in the STOMP CONNECT `Authorization` native header (see WebSocketConfig).
- `convertAndSendToUser(...)` targets the *username* (Principal name), not the user id.
- Post deletion manually clears comments/likes and detaches shares first (no DB cascades).
- Shares of shares always point at the original post (enforced in PostService.create).
