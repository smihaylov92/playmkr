# Frontend — Next.js Web App

## Structure
```
app/
├── (public)/           # Public routes (no auth required)
│   ├── game/[slug]/    # Game detail page (SSR for OpenGraph)
│   ├── community/[slug]/ # Community page
│   └── explore/        # Browse public games
├── (auth)/             # Auth routes
│   ├── login/
│   └── verify/         # Magic link verification
├── (dashboard)/        # Authenticated routes
│   ├── create/         # Create game or community
│   ├── my-games/       # User's upcoming and past games
│   └── my-communities/ # User's communities
├── api/                # Next.js API routes (if needed for BFF)
├── layout.tsx
└── page.tsx            # Landing page
```

## Conventions
- Server Components by default — only add `"use client"` for interactivity
- Data fetching: use `fetch()` in Server Components calling the NestJS API
- Mutations: use server actions or direct API calls from client components
- Shared UI components in `components/ui/` (buttons, inputs, cards)
- Domain components in `components/<domain>/` (GameCard, AttendanceList, etc.)
- Hooks in `hooks/` (useSocket, useAuth, useAttendance)

## Styling
- Tailwind CSS only — no custom CSS files
- Dark theme by default, respect system preference
- Mobile-first responsive design — most users are on phones
- Use shadcn/ui patterns for consistent component design

## Real-time
- Socket.io client connects on game detail pages
- Custom `useSocket` hook manages connection lifecycle
- Reconnection handled automatically by Socket.io client

## OpenGraph / SEO
- Game detail pages MUST render with full meta tags server-side
- Include: game title, sport, date, venue, player count, spots remaining
- This is critical for WhatsApp/Telegram link previews

## Environment
- `NEXT_PUBLIC_API_URL` — NestJS API base URL
- `NEXT_PUBLIC_WS_URL` — WebSocket endpoint
- `NEXT_PUBLIC_APP_URL` — canonical URL for meta tags
