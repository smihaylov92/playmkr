# Pickup Game — Project Guide

## Overview
A web app for organizing casual pickup sports games. Users create communities (persistent groups), organize games within them, and manage attendance. Games can escalate from community-only to public if spots remain unfilled.

## Architecture
- **Monorepo** with pnpm workspaces: `apps/api`, `apps/web`, `packages/shared`
- **Backend**: NestJS 10+ with TypeScript (strict mode)
- **Frontend**: Next.js 14+ with App Router and TypeScript
- **Database**: PostgreSQL 16 via Prisma ORM
- **Cache/Queues**: Redis 7 + BullMQ
- **Real-time**: NestJS WebSocket gateway with Socket.io adapter
- **Auth**: Passport.js — magic link (passwordless email) + Google OAuth

## Code Standards

### General
- Strict TypeScript everywhere — no `any`, no `as` escape hatches unless truly necessary
- Named exports only, no default exports (except Next.js pages)
- Use Zod for runtime validation; share schemas via `packages/shared`

### Backend (NestJS)
- One module per domain entity: games, venues, users, communities, attendance, teams, notifications, auth
- Services contain business logic; controllers are thin (validation + delegation)
- Use DTOs with class-validator for request validation
- Use Prisma client injected via a shared PrismaService in a PrismaModule
- Error handling: throw NestJS HttpExceptions from controllers, domain errors from services
- Follow the existing patterns in `src/communities/` and `src/games/` for new modules

### Frontend (Next.js)
- App Router with Server Components by default; add `"use client"` only when needed
- Functional components with hooks only
- Tailwind CSS for styling — utility classes, no custom CSS unless absolutely necessary
- Keep components small: if a component exceeds ~100 lines, extract sub-components
- Use server actions or API route handlers for data mutations

### Shared Package
- `packages/shared/src/types/` — shared TypeScript interfaces and enums
- `packages/shared/src/validation/` — Zod schemas reused by both apps
- `packages/shared/src/constants/` — sport types, status enums, config

## Key Entities
- **User** — a person using the app (auth via magic link or Google)
- **Community** — a persistent group of players (e.g., "Tuesday Football Crew")
- **CommunityMember** — membership with role (OWNER, ADMIN, MEMBER)
- **Game** — a scheduled pickup game, optionally linked to a community
- **Venue** — a physical location where games happen (community-sourced)
- **Attendance** — a user's participation in a game (confirmed, pending, declined, waitlisted)
- **Team** — auto-balanced teams within a game

## Core Product Flow
1. Organizer creates a Community and invites their regular group
2. Organizer creates a Game within the community, pre-confirms regulars
3. Community members get notified, confirm or decline
4. If spots remain, game auto-escalates to public after configurable hours
5. Before game: teams auto-balance based on skill ratings
6. Shareable game link works for anyone — community or public

## Database
- Schema lives in `prisma/schema.prisma` — single source of truth
- Migrations: `npx prisma migrate dev --name <description>`
- Generate client: `npx prisma generate`
- Seed: `npx prisma db seed`

## Commands
- **Root**: `pnpm install` (install all workspaces)
- **API dev**: `cd apps/api && pnpm run start:dev`
- **Web dev**: `cd apps/web && pnpm run dev`
- **Both**: `pnpm run dev` (from root, runs both via turbo/concurrently)
- **Tests**: `cd apps/api && pnpm run test`
- **Lint**: `pnpm run lint` (from root)
- **Prisma migrate**: `cd prisma && npx prisma migrate dev`
- **Prisma generate**: `npx prisma generate`

## Environment Variables
- `DATABASE_URL` — PostgreSQL connection string
- `REDIS_URL` — Redis connection string
- `JWT_SECRET` — secret for JWT token signing
- `MAGIC_LINK_SECRET` — secret for magic link tokens
- `APP_URL` — frontend URL (for magic link emails and CORS)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` — email delivery

## Agent Team

This project uses 5 specialized agents in `.claude/agents/`. Claude auto-delegates based on the task, but you can also invoke explicitly.

| Agent | Model | Role | Can Edit Code? | Scope |
|-------|-------|------|---------------|-------|
| **ba** | Opus | User stories, acceptance criteria, FE/BE work splitting | No | Product |
| **architect** | Opus | System design, schema, API design, trade-offs | No | Technical |
| **backend-dev** | Sonnet | NestJS modules, API endpoints, Prisma, queues | Yes | `apps/api/`, `prisma/` |
| **frontend-dev** | Sonnet | Next.js pages, components, styling, Socket.io client | Yes | `apps/web/` |
| **code-reviewer** | Opus | Bug detection, security, performance, consistency | No | Read-only |
| **qa** | Sonnet | Browser testing via Playwright MCP, regression suites | Yes | `apps/web/e2e/` |

### Standard Workflow Per Feature

```
1. BA            → Define user story + acceptance criteria + split into BE/FE work items
2. Architect     → Design the solution (schema, API, module changes)
3. Backend Dev   → Implement BE-* work items (API, schema, services)
4. Frontend Dev  → Implement FE-* work items (pages, components, hooks)
5. Code Review   → Review both backend and frontend (read-only)
6. Backend Dev   → Fix backend issues from review
7. Frontend Dev  → Fix frontend issues from review
8. QA            → Test in browser via Playwright MCP, regression check
9. Backend/Frontend Dev → Fix bugs found by QA
10. Commit       → "feat: [description]"
```

### Invoking Agents
- Automatic: Claude routes tasks to agents based on their descriptions
- Explicit: "Use the backend-dev agent to implement the communities module"
- Explicit: "Use the frontend-dev agent to build the community detail page"
- Explicit: "Use the qa agent to test the community creation flow in the browser"

### Playwright MCP Setup (required for QA agent)
Run once in your project directory:
```bash
claude mcp add playwright npx @playwright/mcp@latest
```

## Development Workflow
- Work in vertical slices: schema → API → frontend for each feature
- Follow the agent workflow above for each feature within a slice
- Commit after each completed slice with a meaningful message
- Use Plan Mode (Shift+Tab) before any multi-file change
