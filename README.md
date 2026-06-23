# WishFlow AI - Frontend SaaS Application

WishFlow AI is a containerized agentic birthday automation platform. This repository contains the high-fidelity, responsive Next.js frontend built with React, TypeScript, Tailwind CSS, Zustand, and TanStack Query.

---

## Brand Personality & Palette
- **Design Style**: Deep dark glassmorphism, background grids, glowing light blobs, responsive cards, and clean typography.
- **Palettes**: Dark first (#070B18, #0B1020, #10182E) with violet-pink-blue accents.
- **Icons**: Lucide React.
- **Animations**: Framer Motion.

---

## Folder Structure

```text
app/
  (marketing)/
    layout.tsx           # Marketing landing layout
    page.tsx             # Animated SaaS landing page
  (auth)/
    layout.tsx           # Shared authentication background layout
    login/page.tsx       # Credential validated Login
    signup/page.tsx      # Registration screen
    forgot-password/...  # Password reset page
  dashboard/
    layout.tsx           # Collapsible sidebar protected dashboard layout
    page.tsx             # Overview dashboard (welcome, metrics, queues)
    birthdays/
      page.tsx           # Birthdays manager list & modals
      [id]/page.tsx      # Birthday detail files & history
    contacts/
      page.tsx           # Contacts grid & note logs
    messages/
      page.tsx           # List of drafted AI message queues
      [id]/page.tsx      # AI message writer workspace (tones, compose preview)
    calendar/
      page.tsx           # Google Calendar syncing connection panel
    delivery/
      page.tsx           # Dispatch history & Trace logs inspector drawer
    analytics/
      page.tsx           # Recharts graphs for delivery volumes and time saved
    settings/
      page.tsx           # Profile, Automation defaults, Billing quotas tabs

components/
  landing/               # 13 modular sections of the marketing page
  dashboard/             # Overview widgets (stats, feeds, calendars)
  shared/                # Reusable logos, theme toggler, load skeletons, modals

lib/
  api/
    client.ts            # Main API gateway client
    mock-data.ts         # In-memory database with 12 mock contacts
    birthdays.ts         # Birthdays endpoints mapping
    contacts.ts          # Contacts CRUD endpoints
    messages.ts          # AI messages generation mapping
    calendar.ts          # Google Calendar integration endpoints
    delivery.ts          # Logs retrieval & retry endpoints
    utils.ts             # Tailwind class mergers and age calculators
    constants.ts         # Drodown selection constants

stores/
  ui-store.ts            # Sidebar toggles & global toast alerts
  auth-store.ts          # Session profile configurations
```

---

## Setup & Running Locally

Since this environment operates under a sandbox, we run the app using a local Node.js runtime environment installed in `./node_env`.

### 1. Set Environment Variables
Copy the example environment file:
```bash
cp .env.example .env
```

### 2. Launch Development Server
```bash
export PATH=$(pwd)/node_env/node-v20.11.0-linux-x64/bin:$PATH
npm run dev
```
Open `http://localhost:3000` to inspect the live application. You will be logged in as a Pro User ("Deb") automatically.

### 3. Test Production Compilation
Verify TypeScript and Next.js compiler validity:
```bash
export PATH=$(pwd)/node_env/node-v20.11.0-linux-x64/bin:$PATH
npm run build
```

---

## FastAPI Integration Contract

This frontend is designed to easily connect to a FastAPI backend. The API layer (`lib/api/*`) interacts with endpoints through the central client `lib/api/client.ts`.

### Hooking up the FastAPI Backend:
1. Set the environment variable in `.env`:
   ```env
   NEXT_PUBLIC_USE_MOCK=false
   NEXT_PUBLIC_API_URL=http://localhost:8000/api
   ```
2. The client will automatically transition from local in-memory DB queries to actual network fetches on the following endpoints:
   - `POST /api/auth/register` (Account creation)
   - `POST /api/auth/login` (Credential session retrieval)
   - `GET /api/contacts` (Retrieve list of contacts)
   - `POST /api/contacts` (Create contact)
   - `PUT /api/contacts/{id}` (Update contact notes/interests)
   - `DELETE /api/contacts/{id}` (Delete contact profile)
   - `GET /api/birthdays/upcoming` (Retrieve sorted countdowns list)
   - `POST /api/messages/generate` (Call LLM agent to generate 3 variations)
   - `POST /api/messages/{id}/approve` (Approve sending queue)
   - `POST /api/messages/{id}/regenerate` (Trigger alternative drafts)
   - `GET /api/calendar/status` (Google Calendar link status check)
   - `POST /api/calendar/sync` (Trigger birthday event import scanner)
   - `GET /api/delivery/history` (Audit delivered dispatches logs)
