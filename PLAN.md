# Social Media App — Build Plan

Facebook-style app: **Spring Boot 3.5 (Java) + PostgreSQL + Angular 20**.
Features: register/login (JWT), posting (text+image), news feed, likes, comments,
sharing, friend requests/accept, real-time chat (WebSocket/STOMP), profiles, user search.

## Environment (verified 2026-07-04)
- Java 26 (`java` on PATH) → compile with `--release 17`, **no Lombok** (JDK too new)
- Maven: NOT installed → portable copy at `.tools/apache-maven-3.9.9/bin/mvn.cmd`
- Node 24 / npm 11 → Angular 20, CLI as local devDependency (`npx ng`)
- PostgreSQL 18 service exists but password unknown → **own instance**: data dir `.pgdata`,
  port **5433**, user `postgres`, trust auth, database `socialmedia`
  - start: `& 'C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe' -D .pgdata -o '"-p 5433"' -l .pgdata\server.log start`
- No Docker. git available (repo not yet initialized).

## Architecture
```
backend/   Spring Boot, Maven, pkg com.socialmedia
  entity: User, Post(sharedPost self-ref = share), Comment, PostLike, Friendship(PENDING/ACCEPTED), Message
  security: JWT (jjwt 0.12), stateless; WebSocket CONNECT authed via Authorization header
  api: /api/auth /api/users /api/posts /api/friends /api/chat /api/files(upload→ /uploads/**)
  ws: STOMP endpoint /ws, send /app/chat.send, receive /user/queue/messages
frontend/  Angular 20 standalone, SCSS, single-file components (inline template/styles)
  pages: login, register, feed, profile/:id, friends, chat
  core: auth/post/user/friend/chat services, JWT interceptor, auth guard, @stomp/stompjs
  dev proxy: /api,/uploads,/ws → localhost:8080
```

## Task checklist
- [x] Env check, portable Maven download, local Postgres on 5433
- [x] Backend: pom + config + security + entities + repos + DTOs + services + controllers + seeder
- [x] Backend compiles and starts against Postgres 5433
- [x] Frontend: scaffold configs + core services + pages + components, Facebook-like UI
- [x] `npm install` + `ng build` pass (production build green)
- [x] End-to-end: 18/18 API tests passed (.tools/e2e-test.ps1); realtime WS chat verified (.tools/ws-test.mjs)
- [x] README + start scripts, git init + commits

## Network workaround (important)
This machine's network resets long HTTPS transfers → Maven's downloader fails with fake
PKIX/descriptor errors. Fixed via `.tools/fix-maven-deps.ps1` (runs Maven, parses missing
artifacts, fetches them with `curl --ssl-no-revoke -C -` incl. parent-pom chains). All deps
are now cached — run Maven with `-o` (offline) to avoid the issue entirely.

## Conventions
- DTOs = Java records nested in `dto/Dtos.java`; mapping in services
- No Lombok anywhere. Explicit getters/setters in entities.
- Demo seed data (users alice/bob/carol, password `password123`) via CommandLineRunner
