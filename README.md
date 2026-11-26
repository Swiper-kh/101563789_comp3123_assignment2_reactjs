# COMP3123 Assignment 2 – Full Stack Employee Management (MERN)

**Student:** Amran · **ID:** 101563789 · **Course:** COMP 3123 Full Stack Development I

A full stack MERN application. Users sign up, log in and manage **their own** employees: they can list, add, view, update and delete them, search by department or position, and upload a profile picture for each one.
The backend is the secured Assignment 1 API, updated with a search endpoint, picture upload and CORS. The React frontend talks to it through Axios, and Docker Compose runs the whole stack with one command.

---

## 1. Technologies

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, react-router-dom 7, Axios, Material UI 7, TanStack Query 5 |
| Backend | Node.js 22, Express 5, Mongoose 9, JWT (jsonwebtoken), bcryptjs, Helmet, express-rate-limit, express-validator, Multer, cors, Winston |
| Database | MongoDB 8 (database `comp3123_assignment2`) |
| DevOps | Docker, Docker Compose (mongo, mongo-express, backend, frontend), nginx |
| Testing | Postman / Newman |

## 2. Architecture

```
 Browser (http://localhost:3000)
   │  React app (static files served by nginx in the "frontend" container)
   │
   │  Axios  ->  http://localhost:5000/api/v1/...     Authorization: Bearer <JWT>
   │  <img>  ->  http://localhost:5000/uploads/<uuid>.jpg
   ▼
 backend container (Express API, port 5000)
   │  Helmet · CORS (frontend origin only) · rate limit · JWT auth · validation · Multer
   │  logs  -> ./backend/logs      pictures -> uploads-data volume
   │
   │  mongodb://<user>:<pass>@mongo:27017/comp3123_assignment2   (Compose service name)
   ▼
 mongo container (MongoDB, NOT published to the host)  <──  mongo-express (http://localhost:8081)
```

- Only the backend connects to MongoDB. The frontend has no database code or credentials.
- The browser calls the API on `localhost:5000`, which is a different origin from the frontend on `localhost:3000`. That is why the backend needs CORS.

### Project structure

```
101563789_comp3123_assignment2_reactjs/
├── docker-compose.yml        # mongo, mongo-express, backend, frontend
├── .env.example              # Compose settings (copy to .env)
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── .env.example          # for running without Docker
│   ├── server.js
│   ├── src/
│   │   ├── app.js            # Express app: helmet, cors, static /uploads, routes
│   │   ├── config/           # env.js (env vars), db.js (Mongo connection)
│   │   ├── routes/           # userRoutes, employeeRoutes, healthRoutes
│   │   ├── controllers/      # HTTP layer
│   │   ├── services/         # business logic, owner-scoped queries
│   │   ├── models/           # User, Employee (with profile_picture)
│   │   ├── middleware/       # auth, upload (Multer), validate, rateLimiters, requestLogger, errorHandler
│   │   ├── validators/       # express-validator rules (user, employee, search)
│   │   └── utils/            # logger (Winston), ApiError, asyncHandler
│   ├── uploads/              # local uploads (git-ignored, .gitkeep only)
│   ├── logs/                 # app.log / error.log (git-ignored)
│   └── postman/              # Postman collection, environment, test-files for uploads
└── frontend/
    ├── Dockerfile            # build with Node, serve with nginx
    ├── nginx.conf            # SPA fallback to index.html
    ├── .env.example
    └── src/
        ├── api/              # client.js (Axios instance + interceptors), authApi, employeeApi
        ├── context/          # AuthContext (session), NotifyContext (toasts)
        ├── components/       # NavBar, ProtectedRoute, PublicOnlyRoute, EmployeeForm, ConfirmDialog, ...
        ├── pages/            # Login, Signup, EmployeeList, AddEmployee, EmployeeDetails, EditEmployee, NotFound
        ├── hooks/            # useDebounce
        └── utils/            # validation, error messages, formatting
```

## 3. Installation and running

### Option A: Docker Compose (recommended)

Requires Docker Desktop.

```bash
# 1. Clone
git clone https://github.com/Swiper-kh/101563789_comp3123_assignment2_reactjs.git
cd 101563789_comp3123_assignment2_reactjs

# 2. Configure environment variables
cp .env.example .env
#    then edit .env: set MONGO_ROOT_PASSWORD, JWT_SECRET, ME_PASSWORD
#    (generate a JWT secret with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")

# 3. Build and start everything
docker compose up --build

# 4. Open the app
#    Frontend       http://localhost:3000
#    Backend API    http://localhost:5000      (health: http://localhost:5000/health)
#    mongo-express  http://localhost:8081      (login = ME_USERNAME / ME_PASSWORD from .env)
```

Stop with `Ctrl+C` or `docker compose down`. Add `-v` (`docker compose down -v`) to also delete the database and uploaded pictures.

Check the containers with `docker compose ps`. The backend shows `healthy` once `/health` returns 200.

### Option B: Run locally without Docker

Requires Node 22+ and a local MongoDB on port 27017.

```bash
cd backend
cp .env.example .env          # set JWT_SECRET; MONGODB_URI=mongodb://127.0.0.1:27017
npm install
npm run dev                   # API on http://localhost:5000

cd ../frontend
cp .env.example .env          # VITE_API_URL=http://localhost:5000
npm install
npm run dev                   # React app on http://localhost:3000
```

The frontend uses **Vite** instead of create-react-app. `npm run dev` starts the dev server, and `npm run build` creates the production bundle that the Docker image serves.

### 5. Run the API tests

- **Postman app:** import `backend/postman/COMP3123_Assignment2.postman_collection.json` and `backend/postman/local.postman_environment.json`, select the environment and run the collection. For the upload requests, set *Settings → General → Working directory* to the `backend/postman` folder.
- **Command line** (with the stack running):
  ```bash
  cd backend && npm install && npm run test:api
  ```
Restart the backend before you run the collection a second time. The login and signup rate limits (10 requests per 15 minutes) count every run.

## 4. Configuration

### Root `.env` (Docker Compose)

| Variable | Purpose | Example |
|---|---|---|
| `MONGO_ROOT_USERNAME` / `MONGO_ROOT_PASSWORD` | MongoDB root user, created when the volume is first initialised | `comp3123admin` / *(your value)* |
| `JWT_SECRET` | Secret that signs JWTs | long random string |
| `JWT_EXPIRES_IN` | Token lifetime | `1h` |
| `CORS_ORIGIN` | Frontend origin allowed by CORS (no wildcard) | `http://localhost:3000` |
| `VITE_API_URL` | API URL built into the React bundle (as the browser sees it) | `http://localhost:5000` |
| `ME_USERNAME` / `ME_PASSWORD` | Login for mongo-express | *(your value)* |
| `AUTH_RATE_LIMIT_MAX` / `AUTH_RATE_LIMIT_WINDOW_MIN` | Signup and login limit per IP | `10` / `15` |
| `API_RATE_LIMIT_MAX` / `API_RATE_LIMIT_WINDOW_MIN` | Limit for all `/api` traffic per IP | `500` / `15` |

### Backend (`backend/.env`, local run only)

`NODE_ENV`, `PORT` (5000), `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `BCRYPT_SALT_ROUNDS`, `CORS_ORIGIN`, `TRUST_PROXY`, the rate-limit variables above, `UPLOAD_DIR` (`uploads`), `MAX_UPLOAD_MB` (2), `LOG_DIR` (`logs`), `LOG_LEVEL`.
The backend refuses to start if `MONGODB_URI`, `JWT_SECRET` or `CORS_ORIGIN` is missing, or if `CORS_ORIGIN` is `*`.

### Frontend (`frontend/.env`)

`VITE_API_URL` is the only setting. Every `VITE_` variable ends up in the browser bundle, so no secrets go here.

## 5. API

Base paths: `/api/v1/user` and `/api/v1/emp`. All employee routes require `Authorization: Bearer <jwt>`.
Errors always come back as `{ "status": false, "message": "...", "errors": [{ "field", "message" }]? }`.

| # | Method | Endpoint | Success | Notes |
|---|---|---|---|---|
| 1 | POST | `/api/v1/user/signup` | 201 | `{ username, email, password }`. 409 if the username or email exists. Rate limited |
| 2 | POST | `/api/v1/user/login` | 200 | `{ username or email, password }` returns `{ token, token_type, expires_in, user }`. Rate limited |
| 3 | GET | `/api/v1/emp/employees` | 200 | Only the logged-in user's employees |
| 4 | POST | `/api/v1/emp/employees` | 201 | JSON **or** `multipart/form-data` with an optional `profile_picture` file |
| 5 | GET | `/api/v1/emp/employees/{eid}` | 200 | 403 if another user owns it, 404 if it does not exist |
| 6 | PUT | `/api/v1/emp/employees/{eid}` | 200 | Partial update. JSON or multipart; new `profile_picture` replaces the old one; `remove_picture=true` clears it |
| 7 | DELETE | `/api/v1/emp/employees?eid=xxx` | 204 | Also deletes the stored picture file |
| 8 | GET | `/api/v1/emp/employees/search?department=&position=` | 200 | **NEW.** At least one parameter; returns `[]` when nothing matches |
| – | GET | `/health` | 200 / 503 | API and database status |
| – | GET | `/uploads/{file}` | 200 | Uploaded pictures (static files) |

Employee fields: `first_name`, `last_name`, `email`, `position`, `salary`, `date_of_joining` (YYYY-MM-DD), `department`, `profile_picture` (read-only path such as `/uploads/3f1c…e2.jpg`, or `null`), plus `user` (owner), `created_at` and `updated_at`.

### Search

`GET /api/v1/emp/employees/search?department=Engineering&position=Developer`

- Accepts `department`, `position` or both. Missing or unknown parameters, repeated parameters, or values over 100 characters get a 400.
- Matching is **case-insensitive and partial**. User text is **regex-escaped** before the query, so `.*` is matched literally.
- The query always includes `{ user: <id from JWT> }`, so it can never return another user's employees.
- The route is registered **before** `/employees/:eid`, so `search` is not treated as an id.

### Profile picture upload

- Field name `profile_picture` in a `multipart/form-data` request; the other employee fields are sent as normal form fields.
- **Allowed:** JPEG, PNG and WebP only. Anything else gets a 400. The first bytes of the file are also checked, so a renamed script is rejected too.
- **Maximum size:** 2 MB. Larger files get a 413 with a clear message.
- **File names:** random UUID plus an extension based on the file type. The original name is never used, which prevents path traversal and overwriting.
- **Storage:** local disk (`uploads/`, a Docker volume). Only the path is stored in MongoDB, never the image bytes. Files are served with `express.static` (no directory listing, no dotfiles).
- **Ownership:** authentication runs before Multer, and the update checks the owner. A rejected request (wrong user, failed validation) deletes the uploaded file.
- **Clean-up:** replacing or removing a picture, or deleting the employee, deletes the old file.

## 6. Authentication and authorization

1. **Signup:** the password is validated (8–64 characters with uppercase, lowercase and a number) and hashed with **bcrypt** before saving. The password is never returned or logged.
2. **Login:** accepts username or email plus password. On success the API returns a **JWT** (HS256) signed with `JWT_SECRET`, with the user id in `sub`, expiring after `JWT_EXPIRES_IN`.
3. **Frontend storage:** the token goes in `localStorage` (key `token`) and the session state lives in React Context (`AuthContext`). It survives a page refresh. On load, expired tokens are discarded, and the app logs out automatically when the token's expiry time is reached.
4. **Sending the token:** an Axios **request interceptor** adds `Authorization: Bearer <jwt>` to every call.
5. **401 handling:** an Axios **response interceptor** watches for 401 from protected endpoints (missing, invalid or expired token). It clears the session and cached data and redirects to `/login` with the message "Your session has expired".
6. **Per-user access:** the backend `auth` middleware takes the user id **only from the verified JWT**. Every employee query is filtered by `{ user: req.user.id }`, and a client cannot set `user`. Mass-assignment is blocked. Another user's employee returns 403, and one that does not exist returns 404.

**localStorage trade-off:** any JavaScript running on the page can read `localStorage`. An XSS bug could therefore steal the token. React escapes output by default, and the app never renders raw HTML, which reduces that risk. A safer design is a `Secure; HttpOnly; SameSite` cookie set by the backend, which JavaScript cannot read. That requires CSRF protection and credentialed CORS. This app keeps `localStorage` because the assignment suggests it and it keeps the API stateless for Postman.

## 7. Security summary

| Control | Implementation |
|---|---|
| Password hashing | bcrypt (10 salt rounds); constant-time comparison against a dummy hash to avoid revealing which users exist |
| JWT | HS256, expiry, algorithm pinned during verification |
| Helmet | Default security headers. `Cross-Origin-Resource-Policy: cross-origin` is set **only** on `/uploads`, so the React app on another origin can display the images while every other route keeps `same-origin` |
| CORS | `cors({ origin: CORS_ORIGIN })`: only the frontend origin; methods GET/POST/PUT/DELETE/OPTIONS; `Authorization` and `Content-Type` headers allowed; no wildcard |
| Rate limiting | Separate limits for signup and login (10 per 15 min per IP) and a general `/api` limit. Responses are 429 with `retry_after_seconds`, which the UI turns into a friendly message |
| Input validation | express-validator on body, params and query, including the multipart fields. Unknown fields are rejected. Mongoose schema validation as well |
| File upload | Type allow-list plus content check, 2 MB limit, random names, one file only, files outside `uploads/` can't be reached |
| Secrets | Read from environment variables only. `.env` is git-ignored. `.env.example` files are provided. Compose reads them from `.env` |
| MongoDB | Requires authentication (root user from `.env`) and is not published to the host. Only reachable inside the Compose network |
| Containers | The backend runs as the non-root `node` user |

## 8. Frontend

| Route | Screen | Access |
|---|---|---|
| `/login` | Login (username or email) | Public (logged-in users go to `/employees`) |
| `/signup` | Signup | Public |
| `/employees` | Employee table with search, view, edit and delete | Protected |
| `/employees/add` | Add employee, with picture preview | Protected |
| `/employees/:id` | Employee details | Protected |
| `/employees/:id/edit` | Update employee (pre-filled; replace or remove picture) | Protected |
| `*` | 404 Not Found | Any |

- **Protected routes:** `ProtectedRoute` sends logged-out users to `/login`, and `PublicOnlyRoute` sends logged-in users away from login and signup. Logout uses `navigate(..., { replace: true })` and clears the session and query cache, so the browser **Back** button can't show protected pages afterwards.
- **Axios:** one shared instance in `src/api/client.js`. `baseURL` comes from `VITE_API_URL`, with a 15 s timeout and the request and response interceptors described above. Every call lives in `src/api/*`.
- **Server state:** TanStack Query handles fetching, caching, loading and error states, and cache invalidation after add, update and delete.
- **Search:** department and position fields are **debounced (400 ms)** and call the backend search API. The full list is never filtered in the browser. Results use the same table, and **Clear search** returns to the full list.
- **Forms:** controlled components with client-side validation that mirrors the backend rules. Backend field errors appear next to the matching inputs. Submit buttons are disabled while a request is running.
- **Pictures:** file type and size are checked in the browser, then previewed before submit. The table and details page show the thumbnail, or a placeholder when there is no picture.
- **UX:** Material UI with a responsive layout (columns hide on small screens, and the nav becomes a menu). Toast messages confirm success and failure. Loading, empty and error states are shown, and the delete action asks for confirmation. Salaries display as CAD and dates as "May 15, 2023". Forms have labels, and icon buttons have `aria-label`s.

### Error messages shown in the UI

| Situation | Message |
|---|---|
| 401 on login | "Invalid username/email or password." |
| 401 elsewhere | Session cleared, redirect to login: "Your session has expired. Please log in again." |
| 409 | "A user with this username already exists" (from the API) |
| 400 | Field errors next to the inputs, plus the API message |
| 403 / 404 | "You do not have permission to access this employee." / "Employee not found" |
| 413 / bad type | "File too large. Maximum size is 2 MB" / "Only JPEG, PNG or WebP images are allowed" |
| 429 | "Too many requests. Please wait about 15 minutes and try again." |
| Network down | "Cannot reach the server. Check your connection or try again in a moment." |

Raw error objects and stack traces are never shown to the user.

## 9. Logging and health check

- **Where:** `backend/logs/app.log` (all levels) and `backend/logs/error.log` (errors only), as JSON lines from Winston. In Docker, `./backend/logs` is mounted, so the files appear on the host. Console output is visible with `docker compose logs backend`.
- **What is logged:** every request (method, path **without the query string**, status, duration, IP, user id), signups and logins (success and failure), authorization failures, validation failures, rejected uploads, rate-limit hits, and employee create, update and delete.
- **What is never logged:** passwords, JWTs, `Authorization` headers and secrets. A Winston format redacts any key containing `password`, `token`, `authorization`, `jwt` or `secret`. Request bodies are not logged.
- **Health check:** `GET http://localhost:5000/health`
  ```json
  { "status": "ok", "service": "comp3123-assignment2-api", "uptime_seconds": 42,
    "timestamp": "2026-11-26T18:00:00.000Z", "database": { "name": "comp3123_assignment2", "state": "connected" } }
  ```
  It returns 503 with `"status": "degraded"` when MongoDB is unreachable. The Docker `HEALTHCHECK` and the Compose `healthcheck` use it, and the frontend container waits until the backend is healthy.

## 10. Testing

- **Postman:** `backend/postman/COMP3123_Assignment2.postman_collection.json` covers health, signup and login (valid, duplicate, invalid), employee CRUD and validation, **search** (department, position, both, no match, regex escaping, bad parameters, missing JWT), **picture upload** (success, file served, wrong type, fake image, too large, wrong owner, replace, remove, delete clean-up), **CORS**, cross-user access (403), delete, 404 and rate limiting (429).
- **Two-user security scenario (UI):** create User A and User B, then add employees for each. As User A, the list and search show only A's employees. Opening `/employees/<B's id>` or `/employees/<B's id>/edit` shows "You do not have permission". Repeat as User B.

### Sample test credentials (non-sensitive, create them through Signup)

| User | Username | Email | Password |
|---|---|---|---|
| User A | `alice_demo` | `alice@example.com` | `Alice12345` |
| User B | `bob_demo` | `bob@example.com` | `Bob1234567` |

## 11. Known limitations

- The JWT is stored in `localStorage` (see the trade-off above). There are no refresh tokens, so the user logs in again after `JWT_EXPIRES_IN`.
- Pictures are stored on a local Docker volume, not cloud storage. They persist across restarts but are not shared between machines.
- Rate limits are stored in memory per backend process, so they reset when the backend restarts.
- mongo-express is meant for development and marking only. It is bound to `127.0.0.1` and protected with basic auth.
- If you change `MONGO_ROOT_PASSWORD` after the first run, recreate the database volume with `docker compose down -v`, because MongoDB only reads the root user on first initialisation.
