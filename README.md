# Authentication POC

This repository contains a local authentication proof of concept with three parts:

- `backend`: Node.js + Express API that handles authentication, JWT cookies, protected routes, and JSON-file data.
- `app-1`: React app with login/signup screens and a protected home page.
- `app-2`: React app that validates the same backend session after navigating from `app-1`.

The current workflow uses an HTTP-only cookie set by the backend. The frontend apps do not pass the JWT to each other through the URL and do not read the JWT in JavaScript.

## Project Structure

```txt
authentication/
  app-1/
    src/
      api/
      components/
      context/
      pages/
      App.tsx
  app-2/
    src/
      App.tsx
  backend/
    data/
      dummyData.json
      users.json
    src/
      db/
      middleware/
      routes/
      server.js
```

## Local URLs

The default local ports are:

```txt
Backend: http://localhost:3000
App 1:   http://localhost:5173
App 2:   http://localhost:5174
```

If Vite chooses a different port, update the matching `.env` values.

## Environment Variables

Backend example:

```env
PORT=3000
JWT_SECRET=replace-this-with-a-long-random-secret
JWT_EXPIRES_IN=1h
CLIENT_ORIGINS=http://localhost:5173,http://localhost:5174
```

App 1 example:

```env
VITE_API_URL=http://localhost:3000
VITE_APP_2_URL=http://localhost:5174
```

App 2 example:

```env
VITE_API_URL=http://localhost:3000
VITE_APP_1_URL=http://localhost:5173
```

## Running Locally

Install dependencies in each folder if needed:

```powershell
cd backend
npm install
```

```powershell
cd app-1
npm install
```

```powershell
cd app-2
npm install
```

Start the backend:

```powershell
cd backend
npm run dev
```

Start App 1:

```powershell
cd app-1
npm run dev
```

Start App 2:

```powershell
cd app-2
npm run dev
```

## Authentication Flow

### 1. Login or Signup in App 1

The user signs up or logs in from `app-1`.

App 1 calls the backend:

```http
POST /auth/register
```

or:

```http
POST /auth/login
```

The frontend request uses:

```ts
credentials: 'include'
```

This allows the browser to accept cookies from the backend response.

### 2. Backend Creates a JWT

After successful login/signup, the backend creates a JWT containing basic user identity:

```js
{
  id: user.id,
  email: user.email
}
```

The token is signed using `JWT_SECRET`.

### 3. Backend Sets an HTTP-Only Cookie

The backend sends the JWT to the browser as a cookie named:

```txt
authToken
```

The cookie is configured as HTTP-only:

```js
httpOnly: true
```

That means frontend JavaScript cannot read it with `document.cookie`.

Important: the cookie is stored by the browser, not by App 1 or App 2. Chrome DevTools may show the cookie while inspecting either app because all local services use the shared `localhost` host.

### 4. App 1 Stores Only User Session Metadata

App 1 stores a lightweight local session object in localStorage:

```json
{
  "user": {
    "id": "...",
    "email": "...",
    "name": "..."
  }
}
```

The JWT itself is not stored in localStorage.

### 5. App 1 Loads Protected Data

After login, App 1 calls:

```http
GET /api/dummy-data
```

The browser automatically includes the backend cookie because the request uses:

```ts
credentials: 'include'
```

The backend validates the JWT from the cookie and returns data from:

```txt
backend/data/dummyData.json
```

### 6. Navigate From App 1 to App 2

The App 1 home page contains a link to App 2:

```txt
http://localhost:5174
```

No token is added to the URL.

No token is manually transferred from App 1 to App 2.

### 7. App 2 Validates the Same Backend Session

When App 2 loads, it calls:

```http
GET /auth/me
```

with:

```ts
credentials: 'include'
```

The browser sends the backend cookie with that request. The backend verifies the JWT and returns the current user.

If `/auth/me` succeeds, App 2 treats the user as authenticated and loads:

```http
GET /api/dummy-data
```

## Cookie Behavior in Local Development

The local setup uses:

```txt
localhost:5173
localhost:5174
localhost:3000
```

These are different origins because the ports are different, but they share the same host: `localhost`.

The backend sets the auth cookie for `localhost`. Because both frontend apps also run on `localhost`, browser DevTools may show the cookie while inspecting App 1 or App 2.

That does not mean the apps can read the token. The cookie is HTTP-only, so frontend JavaScript cannot access it.

## Backend Endpoints

### Public

```http
GET /
```

Returns a basic API message.

```http
GET /health
```

Returns API health status.

### Auth

```http
POST /auth/register
```

Creates a user in `data/users.json`, sets the auth cookie, and returns the safe user object.

Body:

```json
{
  "name": "Rahul",
  "email": "rahul@example.com",
  "password": "password123"
}
```

```http
POST /auth/login
```

Validates email/password, sets the auth cookie, and returns the safe user object.

Body:

```json
{
  "email": "rahul@example.com",
  "password": "password123"
}
```

```http
GET /auth/me
```

Reads the JWT from the HTTP-only cookie and returns the current user.

```http
POST /auth/logout
```

Clears the auth cookie.

### Protected

```http
GET /api/protected
```

Requires authentication and returns the verified JWT payload.

```http
GET /api/dummy-data
```

Requires authentication and returns records from `data/dummyData.json`.

```http
GET /api/protected/dummy-data
```

Compatibility route for protected dummy data.

## JSON File Data

The backend uses one JSON file per table:

```txt
backend/data/users.json
backend/data/dummyData.json
```

The helper in `backend/src/db/jsonTable.js` provides basic table-style operations:

- `findAll()`
- `findOne(predicate)`
- `insert(row)`

This is intentionally simple for the POC.

## App 1 Responsibilities

App 1 contains:

- Login page
- Signup page
- Protected home page
- React Router navigation
- Auth context
- API helpers
- Protected dummy data display
- Link to App 2

Routes:

```txt
/login
/signup
/
```

The home route is protected. If the backend session is not valid, the user is redirected to `/login`.

## App 2 Responsibilities

App 2 is a separate frontend app. It does not receive a token from App 1.

On load, it calls the backend:

```http
GET /auth/me
```

If the cookie is valid, it displays the authenticated user and protected dummy data.

If the cookie is missing or invalid, it shows a session-required screen with a link back to App 1.

## Production Notes

This project is a proof of concept and is not production-ready as-is.

Before production use, replace or improve:

- JSON files with a real database.
- Development JWT fallback secret with required environment configuration.
- Basic validation with schema validation such as Zod, Joi, or express-validator.
- No rate limiting on login/signup.
- No CSRF protection for cookie-based auth.
- No refresh-token/session-revocation strategy.
- Minimal password policy.
- Minimal error handling and logging.

For production cookies, use HTTPS and configure cookie settings carefully:

```js
httpOnly: true
secure: true
sameSite: "none"
```

If App 1 and App 2 are subdomains of the same parent domain, a shared cookie domain may be possible:

```txt
app1.example.com
app2.example.com
api.example.com
```

Example cookie domain:

```txt
Domain=.example.com
```

If App 1 and App 2 are on completely different domains, this cookie approach may be blocked by browser third-party cookie rules. In that case, use an OAuth-style authorization code or short-lived transfer-code flow.

## Verification Commands

Build App 1:

```powershell
cd app-1
npm run build
```

Build App 2:

```powershell
cd app-2
npm run build
```

Check backend syntax:

```powershell
cd backend
node --check src/server.js
node --check src/routes/auth.js
node --check src/middleware/authenticateToken.js
```
