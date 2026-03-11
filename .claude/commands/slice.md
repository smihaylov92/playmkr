Implement a complete vertical slice for: $ARGUMENTS

A vertical slice means implementing the full feature from database to UI:

1. **Schema**: Check if `prisma/schema.prisma` needs changes. If so, add them and run `npx prisma migrate dev --name <descriptive-name>` followed by `npx prisma generate`.

2. **Backend**: Implement the NestJS endpoint(s) needed — service logic, controller endpoint, DTOs with validation. Follow existing module patterns.

3. **Frontend**: Create or update the Next.js page/component that consumes the API. Use Server Components for data display, Client Components for interactivity.

4. **Types**: If new API response shapes are needed, add them to `packages/shared/src/types/index.ts`.

5. **Test**: Write at least one unit test for the service method and run `pnpm run test` to verify nothing is broken.

6. **Commit**: After everything works, commit with a meaningful message describing the slice.

Before starting, present your implementation plan and wait for approval.
