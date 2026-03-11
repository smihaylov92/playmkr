# Backend — NestJS API

## Module Pattern
Every domain module follows this structure:
```
src/<domain>/
├── <domain>.module.ts           # NestJS module definition
├── <domain>.controller.ts       # HTTP endpoints (thin — validate + delegate)
├── <domain>.service.ts          # Business logic
├── <domain>.repository.ts       # Prisma queries — isolates DB access
├── <domain>.listener.ts         # Event handlers (only where needed)
├── dto/
│   ├── create-<domain>.dto.ts   # Zod schema + createZodDto()
│   └── update-<domain>.dto.ts
├── <domain>.service.spec.ts     # Service unit tests (mock repository)
└── <domain>.controller.spec.ts  # Controller unit tests (mock service)
```

## Conventions
- Controllers: use `@ApiTags()` decorator for Swagger grouping
- Services: inject the domain repository, NOT PrismaService directly
- Repositories: inject PrismaService; contain all Prisma queries and `include` logic
- DTOs: define Zod schemas in `packages/shared/src/validation/`, wrap with `createZodDto()` from `nestjs-zod`
- Return types: always type service method returns explicitly
- Naming: `findAll`, `findOne`, `create`, `update`, `remove` for standard CRUD
- Slugs: generate with `nanoid` (8 chars) appended to a slugified name
- API prefix: all routes under `/api/v1/`

## Validation
- Single validation library: **Zod** (shared between API and web via `packages/shared`)
- Use `nestjs-zod` to integrate Zod schemas as NestJS DTOs
- Define schemas once in `packages/shared/src/validation/<domain>.ts`
- API DTOs import and wrap shared schemas: `export class CreateGameDto extends createZodDto(createGameSchema) {}`
- Apply `ZodValidationPipe` globally in `main.ts`

## Repository Pattern
- Each domain has a `<domain>.repository.ts` that wraps Prisma calls
- Repositories handle `include`/`select` for eager loading — avoid N+1 queries
- Services depend on repositories, not PrismaService
- This makes services testable by mocking the repository interface instead of Prisma

## Event-Driven Architecture
- Use `@nestjs/event-emitter` (EventEmitter2) for cross-module side effects
- Emit domain events from services: `attendance.confirmed`, `game.escalated`, `game.updated`
- Listeners in consuming modules react to events (notifications, team rebalancing, WebSocket pushes)
- This prevents circular dependencies between modules (e.g., Attendance ↔ Games ↔ Notifications)

## Error Handling
- Controllers throw `HttpException` subclasses (NotFoundException, ForbiddenException, etc.)
- Services throw domain-specific errors that controllers catch and translate
- Use a global exception filter for unhandled errors
- Use `nestjs-zod` `ZodValidationException` for validation errors (auto-handled by global pipe)

## Security
- Auth: Passport.js with JWT strategy — short-lived access tokens (15min) + refresh tokens in Redis
- Magic link tokens: single-use, expire after 10 minutes
- Guards: `@UseGuards(JwtAuthGuard)` on all authenticated endpoints; role guards for admin actions
- Rate limiting: `@nestjs/throttler` applied globally, stricter limits on auth endpoints
- Input validation: Zod via global `ZodValidationPipe` — no unvalidated input reaches services

## Configuration
- Use `@nestjs/config` with `ConfigModule.forRoot()` in AppModule
- Validate all env vars at startup with a Zod schema — fail fast on missing config
- Inject `ConfigService` where needed, never read `process.env` directly

## Caching
- Use `@nestjs/cache-manager` with Redis store
- Cache public game listings, community details, venue lookups
- Invalidate on writes via event listeners
- Use `@CacheKey()` and `@CacheTTL()` decorators on controller endpoints

## Logging
- Use `nestjs-pino` for structured JSON logging
- Correlate logs with request IDs via middleware
- Log at appropriate levels: errors in exception filters, warnings for degraded paths, info for key business events

## WebSocket Gateway
- Single gateway at `src/gateway/events.gateway.ts`
- Clients join rooms by game ID: `game:<gameId>`
- Emit events: `attendance:updated`, `game:updated`, `team:assigned`
- Use Socket.io adapter for reconnection and room management
- Gateway listens to domain events and broadcasts to relevant rooms

## Queue Processing
- BullMQ queues registered in respective modules
- Processors: `@Processor('queue-name')` with `@Process('job-name')`
- Queue names: `notifications`, `escalation`, `recurring-games`

## Testing
- Unit tests for services (mock repositories, not PrismaService)
- Unit tests for controllers (mock services)
- E2E tests for critical flows (use test database)
- Run: `pnpm run test` (unit), `pnpm run test:e2e` (integration)
