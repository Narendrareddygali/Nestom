# Nestom — AI-Powered Personalized Home Décor E-Commerce Platform

**Nestom** is a full-stack MERN (MongoDB, Express.js, React, Node.js) e-commerce and spatial customization platform for bespoke home décor. Shoppers can browse curated collections, inspect product details, personalize artwork, frames, lighting, and textiles on a live HTML5 canvas against room backdrops, run AI-assisted room diagnostics, and manage orders—backed by JWT authentication, role-based access control, and an administrative management portal.

---

## 1. Project Introduction

Nestom bridges standard online furniture/décor shopping with interactive studio customization. Instead of ordering static catalog items blindly, customers can:
- Preview bespoke pieces against living room, bedroom, study office, or uploaded wall photos.
- Generate abstract art specifications and color palettes via Gemini AI (with deterministic algorithmic fallback when an external API key is not configured).
- Carry recommended palettes, frame finishes, and uploaded wall photos directly from the AI Spatial Harmonizer into the Customization Studio.

---

## 2. Problem Statement

Online home décor shoppers frequently face uncertainty around scale, color harmony, and finish coordination with their existing rooms. Static product galleries lack interactive spatial context, while bespoke customization tools are often disconnected from inventory, pricing, and order tracking. Nestom addresses this gap by combining catalog e-commerce, live room-backdrop visualization, AI spatial recommendations, and end-to-end order lifecycle management in one unified MERN application.

---

## 3. Main Features

### Customer Experience
- **Showroom & Curated Discovery (`HomePage`, `ProductsPage`, `ProductDetailPage`):** Filter by category (`Wall Decor`, `Lighting`, `Soft Furnishings`, `Decorative Accents`, `Rugs & Mats`), room collection, aesthetic style, or saved wishlist items; inspect Quick View modals or dedicated `/products/:id` detail pages.
- **Interactive Customization Studio (`CustomizeIndexPage`, `CustomizePage`, `DesignPreviewPage`):** Live HTML5 canvas visualizer supporting color palettes, frame styles (`gold`, `oak`, `black`, `none`), dimensions/scaling, drag-and-drop placement, AI Art Spec generation, and room backdrop previews (including uploaded wall photos).
- **AI Bespoke Spatial Harmonizer (`AIDesignerPage`):** Accepts a design objective, room template, and optional wall photo; outputs a harmony score, architectural style, lighting calibration, tactile materials, color swatches, and a direct handoff link into the studio.
- **Catalog-Aware `NestomConcierge` Chatbot:** Floating assistant connected to `/api/ai/chat` that matches shopper queries (keywords, categories, and price limits) to live catalog pieces with direct studio links.
- **Cart, Checkout & Order Tracking (`CartPage`, `OrderConfirmationPage`, `DashboardPage`):** Persistent cart (`nestom_cart`), 18% GST calculation, Razorpay sandbox checkout simulation, customer order history, order cancellation, and profile/password management.
- **Authentication & Recovery (`LoginPage`, `RegisterPage`):** JWT login/registration, strong password rules, and 6-digit OTP password reset flow.

### Administrator Experience
- **Admin Dashboard (`AdminDashboardPage`):** Protected by JWT + `adminOnly` middleware (`is_admin` / `role`).
- **Telemetry & Analytics:** Live counts for users, administrators, orders, custom designs, catalog products, newsletter subscribers, and paid vs. cancelled revenue.
- **Full Product CRUD:** Create products, edit title/category/price/description/image (`PUT /api/admin/products/:id`), toggle stock and visibility, and delete products.
- **Order Lifecycle Workflow:** Forward-only status progression (`placed` → `processing` → `shipping` → `delivered`, or `cancelled`), locking customer-cancelled orders against modification.
- **Newsletter Directory:** View inner-circle subscribers collected from the storefront footer.

---

## 4. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 5, React Router DOM 6, Tailwind CSS 3, Axios, React Markdown |
| **Backend** | Node.js 20+, Express.js 4, Mongoose 8, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `multer`, `nodemailer`, `node-fetch` |
| **Security** | `helmet`, `express-rate-limit`, `cors` (origin allowlist), recursive NoSQL operator sanitization, `dotenv` |
| **Database** | MongoDB 7/8 (local WiredTiger daemon or MongoDB Atlas) |
| **AI & Media** | Google Gemini API (`gemini-2.0-flash` / `gemini-1.5-flash`, optional) with deterministic algorithmic fallback; Pollinations image preview (optional) |
| **Testing & Containers** | Node built-in test runner (`node --test`), multi-stage `Dockerfile` |

---

## 5. System Architecture

```text
┌─────────────────────────────┐         HTTP / JSON + FormData         ┌──────────────────────────────────┐
│   React SPA (Vite / :5173)  │ ─────────────────────────────────────► │   Express API Server (:5000)     │
│  • AuthContext (JWT Bearer) │   Vite /api & /uploads proxy (dev)     │  • Helmet + CORS + Rate Limiters │
│  • HTML5 Canvas Studio      │ ◄───────────────────────────────────── │  • NoSQL Sanitizer Middleware    │
│  • Spatial Harmonizer UI    │        JSON Responses / Static         │  • REST Controllers & Multer     │
└─────────────────────────────┘                                        └────────────────┬─────────────────┘
                                                                                        │ Mongoose ODM
                                                                                        ▼
                                                                       ┌──────────────────────────────────┐
                                                                       │     MongoDB (:27017 / Atlas)     │
                                                                       │  users, user_details, products,  │
                                                                       │  customdesigns, orders,          │
                                                                       │  roomimages, newsletters         │
                                                                       └──────────────────────────────────┘
```

In production (`NODE_ENV=production`), Express serves the compiled Vite bundle from `Frontend/dist` on the same origin alongside `/api/*` and `/uploads/*`.

---

## 6. Actual Folder Structure

```text
Nestom/
├── Backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                      # MongoDB connection with retry & IPv4 local handling
│   │   ├── controllers/
│   │   │   ├── adminController.js         # Telemetry, order status workflow, product CRUD, newsletter
│   │   │   ├── aiController.js            # Art spec gen, room spatial harmonizer, concierge chat
│   │   │   ├── authController.js          # Register, login, profile, password change & OTP reset
│   │   │   ├── customizationController.js # Save/fetch custom canvas designs & room images
│   │   │   ├── orderController.js         # Order creation, server-verified cart checkout, cancel
│   │   │   └── productController.js       # Public & admin product queries with escaped search
│   │   ├── middleware/
│   │   │   ├── auth.js                    # protect, optionalAuth, adminOnly
│   │   │   ├── security.js                # getJwtSecret, escapeRegex, NoSQL sanitizer, rate limiters
│   │   │   └── upload.js                  # Multer disk storage, MIME filter, 10MB file limit
│   │   ├── models/
│   │   │   ├── CustomDesign.js
│   │   │   ├── Newsletter.js
│   │   │   ├── Order.js
│   │   │   ├── Product.js
│   │   │   ├── RoomImage.js
│   │   │   ├── User.js
│   │   │   └── UserDetails.js
│   │   ├── routes/
│   │   │   ├── admin.js
│   │   │   ├── ai.js
│   │   │   ├── auth.js
│   │   │   ├── designs.js
│   │   │   ├── orders.js
│   │   │   └── products.js
│   │   ├── services/
│   │   │   └── emailService.js            # Nodemailer OTP dispatcher (console fallback in dev)
│   │   └── utils/
│   │       ├── migrate_sqlite_to_mongodb.js
│   │       ├── migrate_to_atlas.js
│   │       ├── seed.js
│   │       ├── seed_master.js
│   │       ├── set_admin_credentials.js
│   │       └── update_products_images.js
│   ├── tests/
│   │   └── api.test.js                    # Automated API, auth, RBAC, IDOR & CRUD test suite
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── Frontend/
│   ├── public/                            # Favicon and curated product/backdrop image assets
│   ├── src/
│   │   ├── components/
│   │   │   ├── AdminRoute.jsx
│   │   │   ├── NestomConcierge.jsx
│   │   │   ├── ProductImageWithFallback.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── ThemePullChain.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── layouts/
│   │   │   ├── AdminLayout.jsx
│   │   │   └── AppLayout.jsx
│   │   ├── pages/
│   │   │   ├── AdminDashboardPage.jsx
│   │   │   ├── AIDesignerPage.jsx
│   │   │   ├── CartPage.jsx
│   │   │   ├── CustomizeIndexPage.jsx
│   │   │   ├── CustomizePage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── DesignPreviewPage.jsx
│   │   │   ├── HomePage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── OrderConfirmationPage.jsx
│   │   │   ├── ProductDetailPage.jsx
│   │   │   ├── ProductsPage.jsx
│   │   │   └── RegisterPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .dockerignore
├── .editorconfig
├── .env.example
├── .gitattributes
├── .gitignore
├── AUTH_VALIDATION_EXCEPTIONS_README.md
├── Dockerfile
├── package.json
└── run-dev.js
```

---

## 7. Database Models

| Model | Collection | Key Fields & Relationships |
| :--- | :--- | :--- |
| **`User`** | `users` | `name`, `email` (unique, lowercase), `password` (`bcryptjs` 12-round hash, `select: false`), `is_admin`, `role`, `details` (`ref: UserDetails`), `reset_password_otp`, `reset_password_expires` |
| **`UserDetails`** | `user_details` | `user` (`ref: User`, unique), `phone`, `address`, `city`, `state`, `postal_code`, `country`, `bio`, `profile_image`, `preferred_style`, `design_firm` |
| **`Product`** | `products` | `name` (unique), `description`, `category` (`Wall Decor`, `Lighting`, `Soft Furnishings`, `Decorative Accents`, `Rugs & Mats`), `base_price`, `image_path`, `is_active`, `in_stock` |
| **`CustomDesign`** | `customdesigns` | `user` (`ref: User`), `product` (`ref: Product`), `design_json` (`Mixed`), `preview_image_path`, `room_image_path`, `status` (`saved` \| `ordered`) |
| **`Order`** | `orders` | `user` (`ref: User`), `custom_design` (`ref: CustomDesign`), `order_number` (unique), `total_price`, `status` (`placed`, `processing`, `shipping`, `delivered`, `cancelled`), `cancelled_by`, `cart_items`, `payment_id`, `payment_status`, `shipping_address` |
| **`RoomImage`** | `roomimages` | `user` (`ref: User`), `path` |
| **`Newsletter`** | `newsletters` | `email` (unique, lowercase), `subscribed_at` |

---

## 8. API Documentation

### System & Newsletter
- `GET /api/health` — Returns service health, environment, timestamp, and uptime.
- `POST /api/newsletter` — Validates and stores a newsletter subscriber email.

### Authentication (`/api/auth`, rate-limited on public auth routes)
- `POST /api/auth/register` — Register a new customer account and initialize `UserDetails`.
- `POST /api/auth/login` — Authenticate with email/password and return signed JWT.
- `POST /api/auth/forgot-password` — Generate a 10-minute 6-digit reset OTP (dispatched via SMTP or server console in dev).
- `POST /api/auth/verify-reset-otp` — Validate the 6-digit OTP.
- `POST /api/auth/reset-password` — Reset password after OTP verification.
- `GET /api/auth/me` *(Protected)* — Fetch authenticated user + details.
- `GET /api/auth/details` | `GET /api/auth/profile` *(Protected)* — Fetch profile details.
- `PUT|PATCH /api/auth/profile` | `PUT|PATCH /api/auth/details` *(Protected)* — Update profile details (email is immutable).
- `PUT|POST /api/auth/change-password` *(Protected)* — Change password after verifying current password.

### Products (`/api/products`)
- `GET /api/products` — List active products (supports `?category=` and escaped `?search=`).
- `GET /api/products/all` *(Admin)* — List all products including inactive items.
- `GET /api/products/:id` — Get single product details (`404` on invalid ObjectId or missing item).

### Custom Designs (`/api/designs`)
- `POST /api/designs` *(Optional Auth, Multer `room_image`)* — Save a customized product specification.
- `GET /api/designs/my-designs` *(Protected)* — List the current user's saved designs.
- `GET /api/designs/:id` — Fetch a saved design with populated product.
- `POST /api/designs/room-image` *(Optional Auth, Multer `image`)* — Upload a room wall photo.

### Orders (`/api/orders`)
- `GET /api/orders` | `GET /api/orders/my-orders` *(Protected)* — Fetch authenticated user's orders.
- `GET /api/orders/:id` *(Optional Auth; enforces owner/admin when `order.user` is set)* — Fetch order by `_id` or `order_number`.
- `POST /api/orders` *(Optional Auth)* — Place order for a `custom_design_id` (server computes price + 18% GST).
- `POST /api/orders/cart-checkout` *(Optional Auth)* — Place multi-item cart order (recomputes catalog prices + 18% GST server-side).
- `PATCH /api/orders/:id/cancel` *(Optional Auth; enforces owner/admin when `order.user` is set)* — Cancel an order in `placed`, `processing`, or `shipping` status.

### AI & Spatial Engine (`/api/ai`)
- `POST /api/ai/generate-art` — Generate canvas art specification (`GEMINI_API_KEY` or algorithmic fallback).
- `POST /api/ai/analyze-room` *(Multer `custom_image` / `image`)* — Analyze room objective, scene, and optional wall photo; returns curated report + `uploaded_wall_url`.
- `POST /api/ai/chat` — Catalog-aware concierge query handler matching live MongoDB products.

### Admin (`/api/admin`, Protected + `adminOnly`)
- `GET /api/admin` | `GET /api/admin/dashboard` — Fetch users, orders, designs, products, newsletter subscribers, and stats.
- `GET /api/admin/newsletter` — List newsletter subscribers.
- `PATCH /api/admin/orders/:id/status` — Update order status (forward-only unless cancelled; customer-cancelled orders are locked).
- `POST /api/admin/products` — Create a new catalog product.
- `PUT /api/admin/products/:id` — Update product details.
- `PATCH /api/admin/products/:id/toggle-stock` — Toggle `in_stock`.
- `PATCH /api/admin/products/:id/toggle-active` — Toggle `is_active`.
- `DELETE /api/admin/products/:id` — Delete a catalog product.

---

## 9. Environment Setup

Create `Backend/.env` using [`Backend/.env.example`](Backend/.env.example) as a template (never commit `.env` files to Git):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/nestom
DB_NAME=nestom
JWT_SECRET=<generate-a-strong-random-32+-char-secret>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Optional external services
GEMINI_API_KEY=
EMAIL_USER=
EMAIL_PASS=
```

To create an initial admin user in a fresh database via CLI, supply credentials through environment variables:

```powershell
$env:ADMIN_EMAIL="admin@example.com"
$env:ADMIN_PASSWORD="ReplaceWithStrongPassword!2026"
node Backend/src/utils/set_admin_credentials.js
```

---

## 10. Installation Instructions

```bash
# 1. Install Backend dependencies
npm install --prefix Backend

# 2. Install Frontend dependencies
npm install --prefix Frontend

# 3. (Optional) Seed sample products & development records
npm run seed
```

---

## 11. Frontend Execution

Run only the Vite React development server (`http://localhost:5173`, proxying `/api` and `/uploads` to `http://localhost:5000`):

```bash
npm run client
```

Build the production frontend bundle (`Frontend/dist`):

```bash
npm run build
```

---

## 12. Backend Execution

Run only the Express API server (`http://localhost:5000`, requires MongoDB running):

```bash
npm run server
```

Or run MongoDB (auto-started locally when using `127.0.0.1:27017`), Express Backend, and Vite Frontend together with the project orchestrator:

```bash
npm run dev
```

---

## 13. Testing Instructions

1. Ensure the Backend server and MongoDB are running (`npm run dev` or `npm run server`).
2. Run the automated Node test suite (`Backend/tests/api.test.js`), which verifies health/security headers, product listing & ObjectId validation, registration/login, NoSQL operator sanitization, RBAC guards, server-side checkout pricing, IDOR protections, AI endpoints, admin backdoor rejection, full product CRUD, and newsletter APIs:

```bash
npm test
```

3. Verify the Frontend production build:

```bash
npm run build
```

---

## 14. Screenshots

Capture the following live screens from `http://localhost:5173` before final assessment submission (avoid committing mockups; use actual running screenshots):

- [ ] **Homepage** (`/`) — Hero slider, style discovery, and curated collection preview
- [ ] **Product Listing** (`/products`) — Category filters, Wishlist (`Saved`), and product cards
- [ ] **Product Details** (`/products/:id`) — Full specifications, quantity selector, and Studio link
- [ ] **Customization Studio** (`/products/:id/customize`) — Live HTML5 canvas visualizer + room backdrops
- [ ] **Shopping Cart & Checkout** (`/cart`) — Line items, 18% GST calculation, and Razorpay sandbox modal
- [ ] **User Dashboard** (`/dashboard`) — Profile settings and order tracking milestones
- [ ] **Admin Dashboard** (`/admin`) — Telemetry metrics, order management, product CRUD, and newsletter tab
- [ ] **AI Spatial Harmonizer** (`/ai-designer`) — Room diagnostics output and studio handoff

---

## 15. Known Limitations

- **Payment Gateway:** Razorpay checkout in `CartPage.jsx` and `DesignPreviewPage.jsx` operates in sandbox simulation mode (no real payment signature verification or webhook settlement).
- **AI External Dependency:** Without a configured `GEMINI_API_KEY` in `Backend/.env`, AI room analysis and art spec generation use Nestom's deterministic keyword-based engine (`curator_spatial_engine` / `curation_engine`) rather than live LLM vision inference.
- **Email Delivery:** Without `EMAIL_USER`/`EMAIL_PASS` (or SMTP env vars), password reset OTPs are logged to the Backend server console for local verification rather than delivered via email.
- **Cart & Wishlist Storage:** Shopping cart (`nestom_cart`) and saved wishlist items (`nestom_wishlist`) are persisted in browser `localStorage` rather than synced across devices in MongoDB.

---

## 16. Future Improvements

- Real Razorpay order creation + HMAC webhook signature verification.
- Server-side Cart and Wishlist persistence per authenticated user in MongoDB.
- Transactional order confirmation and shipping status emails via `emailService.js`.
- Verified-buyer product reviews and ratings.
- End-to-end Playwright / Cypress browser tests in CI.

---

## 17. Code0 & AI-Assisted Development Experience

To maintain complete transparency for the Frigga Cloud Labs technical assessment:

- **AI Tooling Used:** No activities were performed with **Code0** during this improvement cycle. The audit, security hardening, refactoring, frontend enhancements, automated API test suite, and documentation updates were performed with **Antigravity** (AI coding assistant) under developer review and verification.
- **Documented Development Activities:**

1. **Authentication & Security Hardening (Express + Mongoose)**
   - *Task:* Audit authentication, authorization, and input handling across `User.js`, `authController.js`, `orderController.js`, and `server.js`.
   - *AI Assistance (Antigravity):* Identified hardcoded admin password backdoors in `User.js`, missing rate limits, permissive CORS fallback, `dev_otp` leakage, unescaped regex queries, and unauthenticated order IDOR gaps; implemented `security.js` (`helmet`, `express-rate-limit`, recursive NoSQL sanitizer, `escapeRegex`) and server-side cart price verification.
   - *Independently Verified:* Executed `npm test` verifying backdoor login rejection (`401`), NoSQL injection payload rejection (`422`), customer-to-admin RBAC denial (`403`), and unauthenticated order access blocking (`401`).
   - *Final Outcome:* Auth, order ownership, and admin endpoints enforce strict validation and access controls.

2. **React Component & Product Detail Experience (`ProductDetailPage`, `ProductsPage`, `AdminDashboardPage`)**
   - *Task:* Eliminate dead footer links, add dedicated `/products/:id` product detail routing, complete Admin Product Edit CRUD, and remove `dangerouslySetInnerHTML` from `NestomConcierge.jsx`.
   - *AI Assistance (Antigravity):* Built `ProductDetailPage.jsx`, added `PUT /api/admin/products/:id` + Edit modal and Newsletter tab in `AdminDashboardPage.jsx`, replaced raw HTML injection with a React inline text formatter, and wired policy modals in `AppLayout.jsx`.
   - *Independently Verified:* Ran `npm run build` (`114` modules transformed cleanly with Vite) and tested `PUT /api/admin/products/:id` and `GET /api/admin/newsletter` in the automated suite.
   - *Final Outcome:* Complete product CRUD, accessible forms/buttons, and safe UI rendering across all routes.

3. **MongoDB Integration & Schema Indexing (`Order`, `CustomDesign`, `Product`, `Newsletter`)**
   - *Task:* Add newsletter persistence, optimize query indexes, and sanitize seed/migration scripts while keeping existing database records intact.
   - *AI Assistance (Antigravity):* Created `Newsletter.js`, added compound indexes on `Order`, `CustomDesign`, and `Product`, and removed hardcoded personal credentials from `seed_master.js`, `set_admin_credentials.js`, and `migrate_sqlite_to_mongodb.js`.
   - *Independently Verified:* Confirmed `Backend/backup_local_mongodb/` was untracked from Git and ignored in `.gitignore`, and verified live MongoDB read/write operations through `npm test`.
   - *Final Outcome:* Clean schema indexing and credential-free source code ready for GitHub submission.

4. **AI Spatial Harmonizer & Studio Handoff (`AIDesignerPage`, `aiController`, `CustomizePage`)**
   - *Task:* Fix silent form/upload failures in the Spatial Harmonizer and link recommendations into the Customization Studio.
   - *AI Assistance (Antigravity):* Fixed `FormData` boundary handling in `api.js`, increased Multer upload limit to 10MB with `400` error responses, added keyword-based room diagnostics + catalog product matching, and passed `?color`, `?frame_style`, `?scene`, and `?wall` params into `CustomizePage.jsx`.
   - *Independently Verified:* Tested `/api/ai/analyze-room`, `/api/ai/generate-art`, and `/api/ai/chat` against the live Express server via `npm test`.
   - *Final Outcome:* Spatial diagnostics, wall photo uploads, and studio pre-selection work reliably even without an external Gemini API key.
