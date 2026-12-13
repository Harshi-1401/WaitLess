# WaitLess

WaitLess is a queue booking and tracking application. Customers can find a service centre, reserve a queue token, follow their position, and plan when to leave. Assigned staff can manage waiting customers from a queue dashboard.

## Features

- Customer registration activates immediately. Staff registration waits for administrator review and centre assignment.
- Public browsing of active service centres and their services.
- Daily per-service token numbers assigned by an atomic MongoDB counter.
- Booking history, queue position, current token, approximate wait, and cancellation.
- Travel-time entry with a suggested departure time.
- Staff dashboard for assigned centres: waiting, serving, completed, and skipped customers.
- Separate admin dashboard for centre, service, and staff account management.
- Atomic call-next transitions and a database constraint limiting each service/day to one serving token.
- Responsive React pages, loading and empty states, and API error feedback.

## Technology

- Frontend: React 19, React Router 7, Axios, Vite 6.
- Backend: Node.js ES modules, Express 4, Mongoose 9, MongoDB.
- Authentication: bcrypt password hashing and signed JWTs.

## Architecture

The React app uses role-specific page routes, a shared authentication context, and Axios service modules. Express mounts route modules for health, authentication, public centre browsing, customer tokens, staff queue management, and admin management. Controllers validate and authorize requests; Mongoose models enforce data shape and queue uniqueness. Staff authorization checks the current account's assigned centre IDs against each service.

```text
client/src/
  components/       Shared UI components
  context/          Authentication state
  pages/            Landing, auth, directory, booking, admin, and staff pages
  services/         Axios API functions
  styles/           Global and page styles
server/src/
  config/           MongoDB connection
  controllers/      Request handlers
  middleware/       JWT and role authorization
  models/           User, centre, service, token, and counter schemas
  routes/           Express API routes
  services/         Authentication and queue calculations
server/scripts/     API tests, local admin/staff provisioning, and demo seed
```

## Requirements

- Node.js 20 or newer and npm.
- MongoDB running locally or a MongoDB connection URI.

## Installation and configuration

Install dependencies from the project root:

```sh
cd client
npm install
```

```sh
cd server
npm install
```

Create `server/.env` based on `server/.env.example`:

```dotenv
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/waitless
JWT_SECRET=replace-with-a-long-random-secret
```

Keep real `.env` files private. The repository ignores `.env` files, dependencies, build output, and generated test coverage. The example file is safe to commit. MongoDB must be reachable at `MONGODB_URI`; Mongoose creates the required collections and indexes when the models are first used.

## Run the application

In separate terminals from the project root:

```sh
cd server
npm run dev
```

```sh
cd client
npm run dev
```

Open <http://localhost:5173>. The API defaults to <http://localhost:5000>; set `VITE_API_URL` in the client environment to change its API base URL. Health check: `GET http://localhost:5000/api/health`.

Production frontend build:

```sh
cd client
npm run build
```

## Customer and staff pages

- `/` landing page
- `/register` and `/login`
- `/centres` directory and `/centres/:id` service details
- `/book-token` booking form
- `/booking-confirmation/:id` booking confirmation and tracking
- `/bookings` booking history
- `/bookings/:id` queue tracking
- `/staff` staff dashboard
- `/staff/queue/:serviceId` selected service queue
- `/admin` admin dashboard

## API reference

All request and response bodies use JSON. Protected routes require `Authorization: Bearer <JWT>`. Successful responses include `success: true`; errors include `success: false` and a `message`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | API health |
| POST | `/api/auth/register` | Public | Create a customer (`role: "customer"`) or pending staff (`role: "staff"`) account; admin and unknown roles are rejected |
| POST | `/api/auth/login` | Public | Sign in and receive a JWT |
| GET | `/api/auth/me` | Signed in | Current account |
| GET | `/api/centres` | Public | Browse active centres |
| GET | `/api/centres/:id` | Public | Centre details |
| GET | `/api/centres/:id/services` | Public | Active services for a centre |
| GET | `/api/admin/centres` | Admin | List active and inactive centres |
| POST | `/api/admin/centres` | Admin | Create a centre |
| PUT/PATCH | `/api/admin/centres/:id` | Admin | Edit or activate/deactivate a centre |
| DELETE | `/api/admin/centres/:id` | Admin | Delete a centre and its services |
| GET | `/api/admin/centres/:centreId/services` | Admin | List active and inactive services |
| POST | `/api/admin/centres/:centreId/services` | Admin | Add a service |
| PATCH | `/api/admin/services/:serviceId` | Admin | Edit or activate/deactivate a service |
| GET | `/api/admin/staff` | Admin | List staff and their centre assignments |
| PATCH | `/api/admin/staff/:staffId/review` | Admin | Approve a pending request with an assigned `centreIds` array, or reject it with `action: "reject"` |
| POST | `/api/admin/staff` | Admin | Provision a staff account and assign active centres |
| PATCH | `/api/admin/staff/:staffId/centres` | Admin | Update a staff member's active centre assignments |
| POST | `/api/tokens/book` | Customer | Book with `{ "centreId": "...", "serviceId": "..." }` |
| GET | `/api/tokens/my-bookings` | Customer | List own bookings and queue calculations |
| GET | `/api/tokens/:id` | Booking owner | View own booking and current queue calculations |
| PATCH | `/api/tokens/:id/cancel` | Booking owner | Cancel an active booking |
| GET | `/api/staff/services` | Assigned staff | List active services at assigned centres |
| GET | `/api/staff/queue/:serviceId` | Assigned staff | View current waiting, serving, completed, and skipped tokens |
| PATCH | `/api/staff/queue/:serviceId/next` | Assigned staff | Call the lowest-numbered waiting token |
| PATCH | `/api/staff/tokens/:tokenId/complete` | Assigned staff | Complete the serving token |
| PATCH | `/api/staff/tokens/:tokenId/skip` | Assigned staff | Skip the serving token |

Estimated waiting time is waiting customers ahead multiplied by the service average duration. The figure is approximate and changes as staff update the queue. The customer-entered travel time is used in the browser to suggest a departure time.

## Staff provisioning

Roles are `customer`, `staff`, and `admin`. Public registration accepts only customer and staff; there is no public admin registration. Customers are active immediately. Admins are created locally by a trusted operator; the command asks for the password without echoing it and uses the User model's password hashing:

```sh
cd server
npm run provision:admin -- admin@example.com "WaitLess Admin"
```

There is no public admin registration endpoint and no default admin password. Sign in with this account and use `/admin` to manage centres, services, and staff.

Public staff registration creates a pending account with no staff permissions. Staff cannot sign in or use staff APIs until an administrator approves the request and assigns at least one active centre. The admin dashboard lists pending requests and provides approve/reject actions. Staff APIs recheck approval and active centre assignment on every request. Admin provisioning and the local staff command continue creating approved accounts with validated centre assignments. The local staff command prompts for the initial password without echoing it:

```sh
cd server
npm run provision:staff -- staff@example.com "Staff Name" 65a000000000000000000001
```

Replace the example email, name, and 24-character ObjectId with the account details and an existing active centre ID. Add further centre IDs as additional arguments. Run it in an interactive terminal. Staff can only manage services at their assigned centres; the server checks the assignment for every staff queue request. Admins can change assignments in the dashboard or through the admin-only assignment API. No unauthenticated assignment API is exposed.

Create or refresh the built-in demo centre and services locally with:

```sh
cd server
npm run seed:demo
```

The command uses stable centre/service selectors and updates the same records on each run. It does not create an API endpoint or any user accounts.

## Tests and verification

With MongoDB and the backend running, run the integration suite:

```sh
cd server
npm test
```

The suite covers public admin-role escalation attempts, admin and staff role separation, admin centre/service/staff management, customer browsing, booking and cancellation, concurrent token assignment, queue positions and wait estimates, staff assignment authorization, queue transitions, invalid transitions, concurrent Call Next requests, and repeatable demo seeding. It creates temporary records and removes them after each script; the seed idempotency check uses and drops a separate random test database.

Role setup verification run on 2026-12-12:

- Backend integration suite: all **79 checks passed** against the configured MongoDB instance, covering auth and admin-role escalation, customer/staff denial from admin operations, centre and service administration, staff provisioning and assignment, public browsing, token booking/cancellation and concurrency, staff queue authorization/transitions/concurrency, and demo seed idempotence.
- Frontend production build: `npm run build` passed; Vite transformed 118 modules.
- Backend health check: `GET /api/health` returned `{"success":true,"message":"WaitLess API is healthy."}`.
- Ignore checks confirmed real `.env` files, node_modules, and build outputs are ignored; `.env.example` remains commit-eligible.
