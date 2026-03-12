# Pickup Game — Implementation Roadmap

## Slice 1: Community Foundation
**Goal**: An organizer can create a community and invite members via a shareable link.

### Backend
- [x] Bootstrap NestJS project with Prisma, basic config, health endpoint
- [x] PrismaModule + PrismaService (shared database access)
- [x] AuthModule — magic link flow: request link → verify token → issue JWT
- [x] UsersModule — create/get user profile
- [x] CommunitiesModule
  - POST /communities — create community (name, sport, description)
  - GET /communities/:slug — get community details with members
  - POST /communities/:slug/invite — generate invite link
  - POST /communities/join/:inviteCode — join via invite link
  - GET /communities/my — list current user's communities

### Frontend
- [x] Bootstrap Next.js project with Tailwind
- [x] Login page (email input → magic link sent → verify page)
- [x] Create community page (simple form)
- [x] Community detail page (member list, invite link copy button)
- [x] My communities dashboard

### Done when
- Organizer can sign up, create "Tuesday Football Crew", and share an invite link
- A friend can click the link and join the community
- Both see the community page with the member list

---

## Slice 2: Game Creation within Community
**Goal**: An organizer can create a game within their community, pre-confirm regulars.

### Backend
- [x] VenuesModule — create venue inline during game creation
- [x] GamesModule
  - POST /games — create game (sport, venue, datetime, maxPlayers, communityId)
  - GET /games/:slug — game detail with attendance list
- [x] AttendanceModule
  - Pre-confirm members during game creation
  - POST /games/:slug/attend — join a game
  - DELETE /games/:slug/attend — leave a game
  - DELETE /games/:slug/attend/:userId — organizer removes player
- [x] Generate shareable slug for game URL

### Frontend
- [x] Create game page (select community, sport, venue, datetime, max players)
- [x] Pre-confirm members UI (toggle switches next to member list)
- [x] Game detail page (game info, venue, attendance list with status indicators)
- [x] "I'm in" / "Can't make it" buttons + Accept/Decline for pre-confirmed

### Done when
- Organizer creates a game for their community
- They pre-confirm 3 regulars who show as "awaiting response"
- Pre-confirmed members get email, can click to confirm or decline
- Others can join via the game link

---

## Slice 3: Real-time Attendance & Response Flow
**Goal**: Attendance changes are live. Pre-confirmed members can respond from email link.

### Backend
- [ ] WebSocket gateway — game room subscriptions, attendance broadcasts
- [ ] NotificationsModule — email service for game invitations
- [ ] Magic attendance link — confirm/decline from email without login
- [ ] BullMQ setup — notification job queue

### Frontend
- [ ] Socket.io integration on game detail page
- [ ] Live attendance counter and player list updates
- [ ] Email confirm/decline landing page
- [ ] Attendance status indicators (confirmed ✓, pending ⏳, declined ✗)

### Done when
- When someone joins/leaves, all viewers see it update in real-time
- Pre-confirmed members get an email with confirm/decline links
- Clicking the email link updates their status without requiring login

---

## Slice 4: Escalation — Community to Public
**Goal**: Unfilled community games auto-open to the public.

### Backend
- [ ] EscalationProcessor — BullMQ job that flips visibility
- [ ] Schedule escalation job when community game is created
- [ ] Cancel escalation if game fills before deadline
- [ ] Manual escalation endpoint — organizer opens game early
- [ ] Public game listing endpoint — GET /games/explore (filter by sport, city)

### Frontend
- [ ] Explore page — browse public games
- [ ] Escalation indicator on game page ("Opens to public in 12h")
- [ ] Organizer controls: "Open now" button, auto-escalate toggle
- [ ] Filter by sport and date on explore page

### Done when
- A community game with 3 empty spots auto-opens to public 24h before
- The organizer is notified when escalation happens
- Public users can discover and join the game via the explore page

---

## Slice 5: Recurring Games & Team Balancing
**Goal**: Games can repeat weekly. Teams auto-balance before game time.

### Backend
- [ ] RecurringGameProcessor — auto-create next game from template
- [ ] TeamsModule — auto-balance algorithm based on skill ratings
  - POST /games/:slug/balance — generate balanced teams
- [ ] Team assignment stored in Attendance.teamId

### Frontend
- [ ] "Make recurring" toggle on game creation
- [ ] "Balance teams" button for organizer
- [ ] Team display on game page (Team A / Team B with player lists)
- [ ] Skill rating input in user profile

### Done when
- Organizer creates a recurring Tuesday game; next week's game auto-appears
- Before game time, organizer clicks "balance teams" and sees fair team splits
- Players see which team they're on
