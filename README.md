# GizmoCRM — Frontend

This is the frontend for GizmoCRM, a CRM app built with React, TypeScript, and Vite. It talks to a separate .NET backend API — this repo is just the interface people click around in: contacts, deals, activities, a dashboard, and built-in Telegram/Gmail/calling inboxes.

The README is split in two. If you're a developer poking around the code, jump to **Part 1**. If you just need to get the thing running and click buttons, skip to **Part 2**.

---

# Part 1 — For Developers

## Stack

- **React 18** + **TypeScript**, bundled with **Vite 5**
- **React Router v6** for routing
- **TanStack Query (React Query) v5** for server state — all API data fetching, caching, and refetching goes through this
- **Zustand** for client state — currently just holds auth (user + tokens), persisted to `localStorage`
- **Axios** as the HTTP client, with interceptors for auth headers and token refresh
- **react-hook-form** + **zod** for forms and validation
- **@hello-pangea/dnd** for the drag-and-drop pipeline board (this is the maintained fork of `react-beautiful-dnd`)
- **recharts** for the dashboard charts
- **react-hot-toast** for toast notifications
- **lucide-react** for icons
- **date-fns** for date formatting
- No CSS framework — styling is inline styles + CSS variables defined in `src/styles/theme.css`, no Tailwind, no CSS-in-JS library

There's no test setup in this repo (no Jest/Vitest config) and no linter config beyond what `tsc` catches. Worth adding if this grows.

## Project layout

```
crm-frontend/
├── index.html
├── package.json
├── vite.config.ts          ← dev server + /api proxy
├── tsconfig.json
└── src/
    ├── main.tsx             ← ReactDOM root
    ├── App.tsx              ← routes, QueryClient, Toaster
    │
    ├── types/index.ts       ← every TS interface/enum, mirrors the backend DTOs 1:1
    │
    ├── api/
    │   ├── client.ts        ← axios instance, auth header injection, 401 refresh flow
    │   └── index.ts         ← one exported object per resource (authApi, contactsApi, dealsApi, ...)
    │
    ├── store/
    │   └── authStore.ts     ← zustand store: user, accessToken, refreshToken (persisted)
    │
    ├── utils/index.ts       ← formatters, stageConfig/statusConfig/roleConfig lookup maps, cn() helper
    │
    ├── components/
    │   ├── auth/ProtectedRoute.tsx   ← route guard, optional role allowlist
    │   ├── layout/AppLayout.tsx      ← sidebar + topbar shell, nav items, logout
    │   └── ui/index.tsx              ← the whole design system in one file: Button, Card, Modal,
    │                                    Input, Badge, Avatar, Spinner, Pagination, LiveDot, etc.
    │
    └── pages/
        ├── LoginPage.tsx
        ├── DashboardPage.tsx
        ├── ContactsPage.tsx
        ├── ContactDetailPage.tsx
        ├── PipelinePage.tsx          ← the kanban board
        ├── ActivitiesPage.tsx
        ├── UsersPage.tsx             ← admin/manager only
        ├── IntegrationsPage.tsx      ← connect Telegram / Gmail / Calls
        ├── TelegramInboxPage.tsx
        ├── GmailInboxPage.tsx
        ├── CallsPage.tsx
        └── NotFoundPage.tsx
```

Nothing is broken out into feature folders — everything lives flat under `pages/`, and each page owns its own data fetching (via the hooks in `api/index.ts`) and its own local UI state. There's no separate `hooks/` folder; `useQuery`/`useMutation` calls happen directly inside the page components.

## Running it locally

```bash
npm install
npm run dev
```

Opens on `http://localhost:5173`.

The dev server proxies anything under `/api` to the backend, configured in `vite.config.ts`:

```ts
server: {
  port: 5173,
  proxy: {
    '/api': {
      target: 'https://localhost:7179',
      changeOrigin: true,
      secure: false,   // backend is running on a self-signed local cert
    },
  },
},
```

So the backend (the .NET API project) needs to be running on `https://localhost:7179` before the frontend will actually load data. There's no `.env` file involved — the proxy target is hardcoded in `vite.config.ts`, so if your backend runs on a different port, that's the line to change. The proxy config also has some console logging wired up (`🔀 Proxying:`, `📤`, `📥`) which is handy for debugging but a bit noisy — feel free to strip it for a cleaner terminal.

```bash
npm run build      # tsc typecheck + vite build, output in /dist
npm run preview    # serve the production build locally
```

## Routing and auth

Routes live in `App.tsx`. Everything except `/login` is wrapped in `ProtectedRoute`, which checks `useAuthStore().isAuthenticated()` and redirects to `/login` if there's no token. `/users` has a second layer on top — it's further wrapped in `ProtectedRoute allowedRoles={[UserRole.Admin, UserRole.Manager]}`, so sales reps get bounced if they try to hit it directly.

Auth state (`user`, `accessToken`, `refreshToken`) lives in `authStore.ts` (Zustand + `persist` middleware), which writes straight to `localStorage` under the key `crm-auth`.

The interesting part is in `api/client.ts`:

- Every outgoing request gets the access token attached via an axios request interceptor.
- **One thing to flag:** the token is attached as `config.headers.Authorization = token` — no `"Bearer "` prefix. That's intentional per the comments in the code, so if the backend expects a standard `Bearer <token>` header, that mismatch will cause 401s. Worth double-checking against whatever the backend actually expects.
- On a 401 response, a response interceptor automatically calls `/api/auth/refresh` with the current access + refresh tokens, updates the store, and retries the original request. If refresh itself fails, it logs the user out and the app kicks them back to `/login`.
- Concurrent 401s while a refresh is already in flight get queued (`failedQueue`) rather than firing multiple simultaneous refresh calls — a small but easy-to-miss detail if you're modifying this file.

## The API layer (`src/api/index.ts`)

Everything the frontend can call is grouped into one exported object per resource, all built on top of the shared `api` axios instance:

| Object | Covers |
|---|---|
| `authApi` | login, register, refresh, logout |
| `usersApi` | list, get self, get by id, update profile, change role, activate/deactivate |
| `contactsApi` | CRUD, paginated list with search/tag filters, timeline, assign to rep |
| `dealsApi` | CRUD, paginated list, kanban board fetch, move stage (with lost reason), reassign owner |
| `activitiesApi` | CRUD, list with filters (assignee/contact/deal/status/overdue), complete (with outcome), cancel |
| `dashboardApi` | single aggregate endpoint for all dashboard data |
| `settingsApi` | integration status + generic get/save/remove for integration config values, keyed by category |
| `telegramApi` | chats, messages, send, mark read, unread count, connect a contact to a Telegram user, webhook setup |
| `gmailApi` | OAuth connect URL, connected accounts, disconnect, send, sync (pull latest messages), list/get messages, mark read |
| `callsApi` | check if calling is configured, get a Twilio-style voice token, click-to-call, call history |

Every DTO returned by these matches an interface in `types/index.ts`, which is kept deliberately in sync with the backend's C# DTOs — if the backend shape changes, this file is the first place to update.

## State management approach

- **Server state** (contacts, deals, activities, dashboard numbers, etc.) — TanStack Query. Each page calls `useQuery`/`useMutation` directly against the `api/index.ts` functions. Query keys aren't centralized anywhere, so if you're refactoring, grep for `queryKey:` before renaming anything.
- **Client/UI state** — local `useState` inside each page/component. Nothing global except auth.
- Query defaults are set once in `App.tsx`: `staleTime` of 30 seconds, and no retry on 401/403/404 (only transient errors get retried, up to twice).

## Feature-by-feature notes

**Dashboard** — one call to `dashboardApi.get()` returns everything: summary counts, a stage breakdown for the bar chart, a pie chart split, a top-reps leaderboard, upcoming activities (next 7 days), and a recent activity feed. All rendered with `recharts`.

**Contacts** — paginated table (`contactsApi.getAll`) with search and tag filtering done server-side via query params. Full CRUD, plus reassigning a contact to a different rep.

**Contact Detail** — pulls the contact plus a merged, paginated timeline (`contactsApi.getTimeline`) that interleaves deals and activities into one chronological feed. Activities can be completed or cancelled inline from here.

**Pipeline** — a kanban board (`dealsApi.getKanban`) built with `@hello-pangea/dnd`. Dropping a card into a new column calls `dealsApi.moveStage`; dropping into "Lost" pops a modal asking for a reason before the API call goes out. Each column shows a running total value and deal count.

**Activities** — flat list with filters for status and overdue-only, plus the ability to log new activities against a contact and/or deal.

**Users** — admin/manager-only. Lists the team, lets you invite people, change roles inline, and activate/deactivate accounts. Sales reps never see this route in the sidebar (or in routing, if they try the URL directly).

**Integrations, Telegram Inbox, Gmail Inbox, Calls** — this is the part not documented in the previous version of this README, so worth calling out specifically:
- `IntegrationsPage` is a single settings screen with three sections (Telegram, Gmail, Calls), each showing a live connected/not-connected indicator (`LiveDot`) pulled from `settingsApi.getStatus()`.
- Gmail connection goes through OAuth — `gmailApi.getConnectUrl()` returns a URL to redirect the user to, and the backend redirects back to `/integrations?gmail=connected` (or `?gmail=error&reason=...`) when it's done, which `IntegrationsPage` listens for via `useSearchParams` to fire a toast and refresh the status query.
- `TelegramInboxPage` and `GmailInboxPage` are basic threaded inboxes — list of chats/messages per contact, send box, read/unread state.
- `CallsPage` supports click-to-call (dial a number through the backend, which presumably proxies to a telephony provider like Twilio) and shows call history with direction/status/duration.

## Design system (`components/ui/index.tsx`)

All the shared primitives — `Button`, `Card`, `Modal`, `Input`, `Badge`, `Avatar`, `Spinner`, `Pagination`, `LiveDot`, and a few others — live in this one file rather than being split into individual component files. Styling is done via inline `style` objects reading CSS variables from `src/styles/theme.css` (colors, spacing, shadows, font stacks). If you're adding a new shared component, this is where it goes; if you're adding a one-off page-specific bit of UI, keep it inside that page file — that's the existing convention.

## A few things worth knowing before you touch this

- Enums (`UserRole`, `DealStage`, `ActivityType`, `ActivityStatus`, `CallDirection`, `CallStatus`) are numeric and deliberately match the backend's C# enums value-for-value. Don't reorder them.
- There's no `.env` / environment variable setup at all — the only "config" is the proxy target in `vite.config.ts`. If this ever needs to point at different environments (staging, prod), that's a gap to fill in (e.g. via Vite's `import.meta.env` and actual `.env` files) rather than editing the proxy target by hand each time.
- No automated tests currently exist in this repo.
- The `Authorization` header without the `Bearer ` prefix (mentioned above) is the single easiest thing to trip over if auth suddenly starts failing after a backend change — check that first.

---

# Part 2 — For Everyone Else

This part assumes no coding background. It's the "how do I get this open on my screen and start using it" guide.

## What this actually is

GizmoCRM is a customer relationship management tool — a place to keep track of your contacts, your sales deals, and the follow-up tasks (calls, meetings, emails) tied to them. It also has a dashboard that shows how things are going at a glance, and it can plug directly into Telegram, Gmail, and phone calling so your team doesn't have to jump between five different apps.

## What you need before starting

1. **The backend server running.** This app (the part you look at and click on) is only half the picture — it needs a separate server running in the background to actually store and fetch your data. Whoever set this up for you should have that running already, or can tell you where it's hosted.
2. **Node.js installed** on the computer that will run this (only needed if you're running it locally, not if it's already hosted somewhere for you).

## Getting it running

If someone has already deployed this for your team, you'll just get a web address (URL) to open in your browser — nothing below is needed, skip straight to "Logging in."

If you're setting it up yourself on a computer:

1. Open a terminal in the project folder.
2. Install the dependencies:
   ```bash
   npm install
   ```
3. Make sure the backend server is running first (this is a separate piece — ask your developer where/how to start it).
4. Start the app:
   ```bash
   npm run dev
   ```
5. Open your browser to `http://localhost:5173`.

## Logging in

You'll land on a login screen. Use the email and password given to you by whoever administers your CRM. There are three levels of access:

- **Admin** — sees and manages everything, including the team list.
- **Manager** — sees their team's data, can manage users.
- **Sales** — sees only their own contacts, deals, and activities.

## What you can do once you're in

**Dashboard** — your homepage. Shows how many contacts and deals you have, how much money is sitting in your pipeline, what's been won this month, a leaderboard of top performers, and what's coming up in the next week.

**Contacts** — your address book. Add people, tag them, search for them, assign them to a specific salesperson, and click into any one of them to see their full history.

**Pipeline** — a visual board of your deals, organized by stage (Lead → Qualified → Proposal → Negotiation → Won/Lost). Drag a deal card from one column to the next as it progresses. If you drag a deal into "Lost," it'll ask you why — worth filling in, it helps spot patterns later.

**Activities** — your to-do list, tied to contacts and deals. Log a call you need to make, a meeting you're planning, or a follow-up task. Mark things complete (and note the outcome), cancel them, or set a reminder.

**Users** *(Admin/Manager only)* — invite new team members, assign their role, and turn accounts on or off.

**Integrations** — this is where you connect the app to the outside world:
- **Telegram** — connect a bot so Telegram conversations with your contacts show up right inside the CRM.
- **Gmail** — connect your Google account so emails sync in automatically and you can send/reply without leaving the app.
- **Calls** — set up click-to-call so you can dial contacts directly from their profile, and every call gets logged automatically.

Once connected, each of these gets its own inbox in the sidebar (Telegram, Email, Calls) where you can see and respond to everything in one place.

## Common questions

**"I can't log in."**
Double-check your email and password with your admin. If the backend server isn't running (ask your developer), the login screen also won't be able to reach it.

**"I got logged out out of nowhere."**
Sessions expire after a while for security. Just log back in — your data is all still there.

**"Why can't I see the Users page?"**
That page is limited to Admins and Managers. If you need access changed, ask whoever administers your account.

**"Integrations show as disconnected."**
Head to the Integrations page and follow the connect steps for whichever service (Telegram, Gmail, or Calls) isn't lit up yet. Each has its own short setup flow.

---

That's the full picture. If something in here goes stale as the project evolves — especially the integrations, since that's the part most likely to grow — treat this file as due for an update, not gospel.