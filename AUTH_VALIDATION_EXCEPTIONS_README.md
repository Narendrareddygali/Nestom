# Authentication, Validation, Security & Exception Handling Guide — Nestom

This document explains how **Authentication**, **Security Hardening**, **Multi-Tier Validation**, and **Exception/Error Handling** are implemented across the Nestom MERN stack application.

---

## Table of Contents
1. [Authentication Architecture](#1-authentication-architecture)
2. [Security Hardening](#2-security-hardening)
3. [Multi-Tier Validation Architecture](#3-multi-tier-validation-architecture)
4. [Exception & Error Handling Architecture](#4-exception--error-handling-architecture)
5. [Summary Table](#5-summary-table)

---

## 1. Authentication Architecture

### Overview
Nestom uses stateless **JSON Web Tokens (JWT)** with **Role-Based Access Control (RBAC)** to separate standard customers from store administrators.

```text
React Client (:5173)  ── POST /api/auth/login ──►  Express Backend (:5000)
                      ◄── Signed JWT Token ─────
        │
        ▼ Stores JWT in localStorage ('nestom_token')
Axios Interceptor     ── Authorization: Bearer <token> ──► protect / adminOnly
```

### Password Security & Hashing (`Backend/src/models/User.js`)
- Passwords are salted and hashed with **`bcryptjs`** (`12` salt rounds) in a Mongoose `pre('save')` hook.
- The `password` field uses `select: false` so database queries never expose hashes by default.
- `User.toJSON` removes `password`, `reset_password_otp`, and `reset_password_expires`.
- `comparePassword()` verifies credentials strictly using `bcrypt.compare` (supporting `$2a$`, `$2b$`, and normalized `$2y$` hashes).

### JWT Token Lifecycle (`Backend/src/controllers/authController.js`, `Backend/src/middleware/security.js`)
- Tokens are signed with `getJwtSecret()` (requires `JWT_SECRET` of at least 16 characters in production; uses an ephemeral secret in dev if missing).
- Default expiry is `JWT_EXPIRES_IN=7d`.

### Backend Auth Middleware (`Backend/src/middleware/auth.js`)
- **`protect`**: Extracts `Bearer <token>`, verifies JWT signature, loads the user (`select('-password')`), and returns `401 Unauthorized` if missing, invalid, or expired.
- **`optionalAuth`**: Attaches `req.user` when a valid token is present and continues as a guest otherwise.
- **`adminOnly`**: Enforces `req.user.is_admin === true` or admin role; returns `403 Forbidden` otherwise.

### Frontend Auth State & Guards
- **`Frontend/src/context/AuthContext.jsx`**: Manages `user`, `isAdmin`, `loading`, `login`, `register`, `logout`, `updateProfile`, `getDetails`, and `changePassword`.
- **`Frontend/src/services/api.js`**: Injects `Authorization: Bearer <token>` on requests, removes `Content-Type` for `FormData` uploads so boundaries are set automatically, and clears `nestom_token` on `401` responses (excluding `/auth/login`).
- **`Frontend/src/components/ProtectedRoute.jsx` & `AdminRoute.jsx`**: Protect `/dashboard` and `/admin` routes on the client.

---

## 2. Security Hardening (`Backend/server.js`, `Backend/src/middleware/security.js`)

- **Security Headers:** Configured `helmet` (`crossOriginResourcePolicy: { policy: 'cross-origin' }`).
- **Rate Limiting:** Applied `authLimiter` (25 requests / 15 minutes) to `/api/auth/register`, `/login`, `/forgot-password`, `/verify-reset-otp`, and `/reset-password`, and `apiLimiter` (300 requests / 15 minutes) across `/api/*`.
- **CORS Allowlist:** Configured `cors` to allow `CLIENT_URL` and local development origins (`localhost:5173`, `127.0.0.1:5173`, `localhost:5000`, `127.0.0.1:5000`), rejecting unknown origins.
- **NoSQL Injection Defense:** `mongoSanitizeMiddleware` recursively strips `$` and `.` keys from `req.body`, `req.query`, and `req.params`; `escapeRegex()` escapes RegExp characters before `$regex` or `new RegExp(...)` queries; string type checks guard email/password inputs.
- **IDOR & Server-Side Pricing (`Backend/src/controllers/orderController.js`):**
  - `getOrder` and `cancelOrder` enforce authentication (`401`) and owner/admin checks (`403`) whenever `order.user` is linked.
  - `cartCheckout` recomputes catalog item prices + 18% GST on the server from MongoDB `Product` documents.

---

## 3. Multi-Tier Validation Architecture

### Tier 1: Client-Side Validation (React)
- **`Frontend/src/pages/RegisterPage.jsx`**: Live password strength checklist (`length >= 8`, uppercase, lowercase, digit, symbol) and confirmation match.
- **`Frontend/src/pages/LoginPage.jsx`**: Email/password inputs and 6-digit OTP reset flow.
- **`Frontend/src/pages/CartPage.jsx`**: Delivery details validation before payment modal.
- **`Frontend/src/pages/AIDesignerPage.jsx`**: Validates non-empty design objective and image MIME types (`JPEG`, `PNG`, `GIF`, `WebP`) under `10MB`.

### Tier 2: Express Controller & Upload Validation
- **`authController.js`**: Enforces strong password complexity across `register`, `changePassword`, and `resetPassword`, validates safe `profile_image` / `avatar` URLs, and rejects email changes.
- **`adminController.js`**: Validates categories, non-negative prices, forward-only order status progression (`placed` → `processing` → `shipping` → `delivered`, locking customer-cancelled orders), and `ObjectId.isValid`.
- **`Backend/src/middleware/upload.js` & `Backend/src/routes/ai.js`**: Enforces `image/jpeg`, `image/png`, `image/gif`, `image/webp` MIME filter and `10MB` max file size, returning `400 Bad Request` on invalid uploads.

### Tier 3: Mongoose Schema Constraints
- **`User.js`**: Required trimmed `name`, unique lowercase regex-matched `email`, min 8-char hashed `password`.
- **`Product.js`**: Unique `name`, enum `category`, non-negative `base_price`, compound `{ category, is_active }` index.
- **`Order.js`**: Unique `order_number`, non-negative `total_price`, enum `status` and `payment_status`, `{ user, createdAt }` and `{ status }` indexes.
- **`CustomDesign.js`**: Required `Product` ObjectId ref, `design_json`, enum `status`, `{ user, createdAt }` index.
- **`Newsletter.js`**: Unique lowercase regex-matched `email`.

---

## 4. Exception & Error Handling Architecture

- **Standard Status Codes:** `200`, `201`, `400`, `401`, `403`, `404`, `422`, `429`, `500`.
- **Invalid `ObjectId` Handling:** Controllers check `mongoose.Types.ObjectId.isValid(...)` and return `404 Not Found` rather than triggering Mongoose `CastError` `500` responses.
- **Global Error Handler (`Backend/server.js`):** Returns `403` for CORS rejections and suppresses internal error messages and stack traces on `500` responses when `NODE_ENV=production`.
- **Database Connection Resilience (`Backend/src/config/db.js`, `run-dev.js`):** Retries MongoDB connections (up to 5 attempts), cleans stale `mongod.lock` files locally, and enforces IPv4 (`family: 4`) for local `127.0.0.1` connections.
- **AI Service Fallbacks (`Backend/src/controllers/aiController.js`):** If `GEMINI_API_KEY` is absent or external requests fail, `/api/ai/generate-art` and `/api/ai/analyze-room` fall back cleanly to Nestom's deterministic design/spatial engines.

---

## 5. Summary Table

| Area | Implementation | Key Files |
|---|---|---|
| **Authentication** | JWT Bearer tokens + `bcryptjs` (12 rounds) | `Backend/src/middleware/auth.js`, `Backend/src/models/User.js` |
| **Security Middleware** | `helmet`, `express-rate-limit`, CORS allowlist, NoSQL sanitizer | `Backend/src/middleware/security.js`, `Backend/server.js` |
| **Client Auth & API** | React Context + Axios interceptors + Route Guards | `Frontend/src/context/AuthContext.jsx`, `Frontend/src/services/api.js` |
| **Order & IDOR Guards** | Owner/admin enforcement + server-side price calculation | `Backend/src/controllers/orderController.js` |
| **Upload Validation** | Multer MIME whitelist + 10MB limit | `Backend/src/middleware/upload.js`, `Backend/src/routes/ai.js` |
| **Error Handling** | Global Express middleware + production stack redaction | `Backend/server.js` |
