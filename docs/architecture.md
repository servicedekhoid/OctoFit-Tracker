# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: React components use the shared `getJson` API client and expose accessible loading, empty, success, and error states. Routes remain separated for activities, teams, leaderboard, and workout suggestions.
- Logic tier decision: Express routes retain the HTTP contract under `/api`, while services validate inputs and references, synchronize team membership, aggregate points, and select workout suggestions.
- Data tier decision: Mongoose schemas require the fields needed by each capability. Seed operations use stable upserts and preserve unrelated records and existing application data.
- Activity tracking approach: POST requests require valid existing user and team IDs, an activity type, and positive minutes. The service stores the submitted values, assigns points equal to minutes, and sets the creation timestamp.
- Team management approach: Teams require a name and mascot and accept an optional list of valid, existing member IDs. Creating or updating team membership also updates the referenced users' team field.
- Leaderboard approach: Sum activity points by team, sort totals from highest to lowest, break ties by team name, and return a 1-based rank for each team.
- Workout suggestions approach: Find the requested user; prefer a workout matching the user's fitness goal, then their most recent activity type, and return a fallback workout when no specific match exists. Add a reason that explains the match.

## Test plan

Run the narrow contract first, then broaden verification to the full backend suite and both builds.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - A failure means a Mongoose schema or seed contract is incomplete, including required fields, seed counts, idempotency, or preservation of unrelated records.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - A failure means an HTTP contract or service behavior is wrong, including invalid input, missing references, team creation, ranking, or workout matching.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - A failure means a presentation contract is wrong, including API URL usage or loading, empty, success, and accessible error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - A failure means the backend has a TypeScript type or compilation issue outside the Vitest contract assertions.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - A failure means the React, TypeScript, or Vite production build has a type or bundling issue.
- Full backend suite: `npm test --prefix octofit-tracker/backend`
  - Run after the targeted data and API contracts pass to verify all backend contracts together.
