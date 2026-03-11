Execute the full agent pipeline for this feature: $ARGUMENTS

Follow these phases IN ORDER. Complete each phase fully before moving to the next. After each phase, present a summary and wait for my approval before proceeding.

---

## Phase 1: Requirements (BA Agent)
Use the ba agent to:
- Define the user problem, user stories, and acceptance criteria
- Split work into separate BE-* (backend) and FE-* (frontend) work items
- List schema changes, WebSocket events, and background jobs needed
- Provide the page inventory check — list all pages that should exist
- Identify dependencies between BE and FE items

**STOP and present the BA output. Wait for my approval or adjustments.**

---

## Phase 2: Design (Architect Agent)
Use the architect agent to:
- Read the approved requirements from Phase 1
- Check the current Prisma schema and existing modules
- Produce an Architecture Decision Record:
  - Schema changes with indexes
  - API endpoint contracts (method, path, request/response shapes)
  - Module structure changes
  - WebSocket events (if applicable)
  - Queue jobs (if applicable)

**STOP and present the design. Wait for my approval or adjustments.**

---

## Phase 3: Backend Implementation (Backend Dev Agent)
Use the backend-dev agent to:
- Implement ALL BE-* work items from Phase 1
- Apply schema changes: `prisma migrate dev` + `prisma generate`
- Build NestJS modules, services, controllers, DTOs
- Update shared types in `packages/shared/src/types/`
- Run `pnpm run test` and `pnpm run lint` in `apps/api`

**STOP and confirm backend is complete. List created/modified files.**

---

## Phase 4: Frontend Implementation (Frontend Dev Agent)
Use the frontend-dev agent to:
- Implement ALL FE-* work items from Phase 1
- Build pages, components, hooks following Next.js App Router patterns
- Ensure OpenGraph meta tags on shareable pages
- Add loading, error, and empty states to all pages
- Add `data-testid` attributes on interactive elements for QA
- Run `pnpm run lint` in `apps/web`
- **RUN PAGE INVENTORY CHECK** — list all pages and flag any missing

**STOP and confirm frontend is complete. Show the page inventory status.**

---

## Phase 5: Code Review (Code Reviewer Agent)
Use the code-reviewer agent to:
- Review ALL files created or modified in Phase 3 and Phase 4
- Check backend: security, validation, auth guards, N+1 queries, error handling
- Check frontend: SSR correctness, mobile responsiveness, proper component split
- Check cross-cutting: shared types in sync, API contracts match between FE and BE
- Output structured review with Critical / Warning / Suggestion categories

**STOP and present the review. I'll decide which issues to fix.**

---

## Phase 6: Fix Review Issues
Use the backend-dev agent to fix backend issues from the review.
Use the frontend-dev agent to fix frontend issues from the review.

---

## Phase 7: QA Testing (QA Agent)
Use the qa agent to:
- Ensure both apps are running (`pnpm run dev`)
- Use Playwright MCP to open the browser and test the feature
- Walk through EVERY acceptance criterion from Phase 1 in the real browser
- Test at mobile viewport (375px)
- Check OpenGraph meta tags on shareable pages
- Run regression tests on features from previous slices
- Write Playwright test files in `apps/web/e2e/` for the new feature
- Produce a structured QA report

**STOP and present the QA report.**

---

## Phase 8: Bug Fixes
For any bugs found by QA:
- Use the backend-dev agent for API/data bugs
- Use the frontend-dev agent for UI/display bugs
- After fixes, have the qa agent re-verify the specific bugs

---

## Phase 9: Final Commit
After all tests pass and QA approves:
- Commit with message: "feat: [concise description of $ARGUMENTS]"
- Update ROADMAP.md to check off completed items
