# Authentication POC

This repository contains a local authentication proof of concept with three parts:

- `backend`: Node.js + Express API for JWT authentication, protected routes, transfer codes, and JSON-file data.
- `app-1`: React app with login/signup screens, protected home page, and navigation to App 2.
- `app-2`: React app that receives a short-lived transfer code, exchanges it for its own JWT session, and reads protected data.

The current workflow uses traditional JWT authentication with `Authorization: Bearer <token>`. App 1 does not pass the full JWT to App 2 through the URL. Instead, App 1 asks the backend for a short-lived one-time transfer code and redirects App 2 with that code.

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
      transferCodes.json
      users.json
    src/
      db/
      middleware/
      routes/
      server.js
```

## Local URLs

Default local ports:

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
TRANSFER_CODE_TTL_MS=120000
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

### 1. User Logs In or Signs Up in App 1

App 1 calls the backend:

```http
POST /auth/login
```

or:

```http
POST /auth/register
```

The backend validates the request and returns:

```json
{
  "message": "Login successful",
  "token": "jwt-token",
  "user": {
    "id": "user-id",
    "email": "rahul@example.com",
    "name": "Rahul"
  }
}
```

### 2. App 1 Stores One Local Session Object

App 1 stores the auth data in one localStorage key:

```txt
authSession
```

Shape:

```json
{
  "token": "jwt-token",
  "user": {
    "id": "user-id",
    "email": "rahul@example.com",
    "name": "Rahul"
  }
}
```

This is scoped to App 1's origin. Since App 1 and App 2 run on different ports, App 2 cannot read App 1's localStorage.

### 3. App 1 Calls Protected APIs With Bearer Token

Protected requests include:

```http
Authorization: Bearer <token>
```

Example:

```http
GET /api/dummy-data
Authorization: Bearer <token>
```

The backend middleware verifies the JWT before returning protected JSON data.

## App 1 to App 2 Navigation Flow

App 1 and App 2 are separate frontend apps. App 1 cannot directly share localStorage with App 2.

To avoid putting the full JWT in the URL, the app uses a short-lived transfer code.

### 1. User Clicks "Go to App 2"

App 1 calls:

```http
POST /auth/transfer-code
Authorization: Bearer <app-1-token>
```

The backend verifies the JWT, creates a random one-time code, stores it in:

```txt
backend/data/transferCodes.json
```

and returns:

```json
{
  "code": "short-lived-random-code",
  "expiresAt": "2026-05-25T13:00:00.000Z"
}
```

### 2. App 1 Redirects to App 2

App 1 redirects the browser to:

```txt
http://localhost:5174/auth/callback?code=<short-lived-random-code>
```

Only the transfer code is sent through the URL. The JWT is not sent through the URL.

### 3. App 2 Exchanges the Code

When App 2 loads `/auth/callback`, it reads the `code` query parameter and calls:

```http
POST /auth/exchange-code
Content-Type: application/json

{
  "code": "short-lived-random-code"
}
```

The backend verifies:

- the code exists
- the code has not expired
- the code has not already been used
- the user still exists

If valid, the backend deletes the code and returns a normal JWT auth response:

```json
{
  "message": "Transfer code exchanged successfully",
  "token": "new-jwt-token",
  "user": {
    "id": "user-id",
    "email": "rahul@example.com",
    "name": "Rahul"
  }
}
```

### 4. App 2 Stores Its Own Session

App 2 stores its own `authSession` object in its own localStorage:

```json
{
  "token": "new-jwt-token",
  "user": {
    "id": "user-id",
    "email": "rahul@example.com",
    "name": "Rahul"
  }
}
```

Then App 2 removes the code from the address bar with:

```ts
window.history.replaceState({}, '', '/')
```

### 5. App 2 Calls Protected APIs

App 2 now uses its own JWT:

```http
GET /api/dummy-data
Authorization: Bearer <app-2-token>
```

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

Creates a user in `data/users.json` and returns a JWT.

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

Validates email/password and returns a JWT.

Body:

```json
{
  "email": "rahul@example.com",
  "password": "password123"
}
```

```http
GET /auth/me
Authorization: Bearer <token>
```

Returns the current user for a valid JWT.

```http
POST /auth/transfer-code
Authorization: Bearer <token>
```

Creates a short-lived one-time transfer code for App 1 to App 2 navigation.

```http
POST /auth/exchange-code
```

Exchanges a valid transfer code for a JWT auth response.

Body:

```json
{
  "code": "short-lived-random-code"
}
```

```http
POST /auth/logout
```

Returns a logout success response. Since JWT is stored in frontend localStorage for this POC, frontend apps clear their own `authSession`.

### Protected

```http
GET /api/protected
Authorization: Bearer <token>
```

Requires authentication and returns the verified JWT payload.

```http
GET /api/dummy-data
Authorization: Bearer <token>
```

Requires authentication and returns records from `data/dummyData.json`.

```http
GET /api/protected/dummy-data
Authorization: Bearer <token>
```

Compatibility route for protected dummy data.

## JSON File Data

The backend uses one JSON file per table:

```txt
backend/data/users.json
backend/data/dummyData.json
backend/data/transferCodes.json
```

The helper in `backend/src/db/jsonTable.js` provides basic table-style operations:

- `findAll()`
- `findOne(predicate)`
- `insert(row)`
- `replaceAll(rows)`

This is intentionally simple for the POC.

## Why Transfer Code Instead of URL Token?

Avoid this:

```txt
http://localhost:5174?token=<full-jwt>
```

Problems with putting JWTs in URLs:

- URLs can appear in browser history.
- URLs can be copied or screenshotted.
- URLs may be logged by tools or proxies.
- Very long JWTs can hit URL-length limits.

The transfer-code flow sends only a short-lived one-time code through the URL. The actual JWT is returned directly from the backend to App 2 after the code is exchanged.

## Production Notes

This project is a proof of concept and is not production-ready as-is.

Before production use, replace or improve:

- JSON files with a real database.
- Development JWT fallback secret with required environment configuration.
- Basic validation with schema validation such as Zod, Joi, or express-validator.
- No rate limiting on login/signup/transfer-code endpoints.
- No refresh-token/session-revocation strategy.
- Minimal password policy.
- Minimal error handling and logging.
- localStorage token storage, depending on your threat model.

For a production SSO-style setup across apps, consider OAuth 2.0 / OpenID Connect authorization-code flow with PKCE.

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
