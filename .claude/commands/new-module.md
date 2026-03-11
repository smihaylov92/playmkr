Create a new NestJS module for the `$ARGUMENTS` domain entity.

Follow the exact pattern established in existing modules under `apps/api/src/`:

1. Create `apps/api/src/$ARGUMENTS/$ARGUMENTS.module.ts` — NestJS module with controller and service as providers
2. Create `apps/api/src/$ARGUMENTS/$ARGUMENTS.controller.ts` — thin controller with standard CRUD endpoints
3. Create `apps/api/src/$ARGUMENTS/$ARGUMENTS.service.ts` — business logic using PrismaService
4. Create `apps/api/src/$ARGUMENTS/dto/` directory with create and update DTOs using class-validator
5. Register the new module in `apps/api/src/app.module.ts`

Use the existing modules as reference for patterns and conventions.
Always use strict TypeScript typing — no `any`.
