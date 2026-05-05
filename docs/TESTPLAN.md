# TESTPLAN - End-to-End Graduation QA Plan

## 1. Purpose
This document defines a complete test plan for the TGDD-like graduation project, covering:
1. UI/UX quality
2. Functional correctness
3. Deployment readiness

Systems in scope:
1. Customer Web (`apps/web-customer`)
2. Seller/Admin Web (`apps/web-admin`)
3. Backend API (`services/api`)
4. Android app (`apps/android`, offline-first sync)

## 2. Roles and Login Accounts
Seeded credentials from dev compose:

| Role | Email | Password | Main URL |
| --- | --- | --- | --- |
| Customer (User) | `customer@example.com` | `Customer@12345` | `http://localhost:35337/login` |
| Seller/Admin portal | `admin@example.com` | `Admin@12345` | `http://localhost:35338/login` |

Notes:
1. Current system roles are `CUSTOMER` and `ADMIN`.
2. "Seller" in this plan means the admin portal account (`ADMIN` role).

Seed coupons:
1. `SAVE10`
2. `FLAT200K`

## 3. Environment and Setup
Prerequisites:
1. Docker Desktop up
2. Node.js 20+ for local commands
3. Android Studio + Emulator (for mobile tests)

Bring up stack:
```powershell
docker compose -f infra/compose/dev.yml up --build
```

Clean reset:
```powershell
docker compose -f infra/compose/dev.yml down -v
docker compose -f infra/compose/dev.yml up --build
```

Service endpoints:
1. Customer web: `http://localhost:35337`
2. Seller/Admin web: `http://localhost:35338`
3. API base: `http://localhost:35400/api`
4. Swagger: `http://localhost:35400/api/docs`
5. Health check: `http://localhost:35400/api/healthz`

## 4. Entry and Exit Criteria
Entry criteria:
1. Containers are healthy
2. Seed completed successfully
3. Test accounts can login

Exit criteria:
1. All P0 and P1 test cases pass
2. No open Blocker or High defects
3. Smoke + regression command set passes
4. Demo flow can be reproduced in under 8 minutes

## 5. Priority Matrix
1. `P0` critical path: auth, cart, checkout, payment, order state transitions
2. `P1` important: filters, coupons, audit logs, Android outbox sync
3. `P2` polish: UI details, non-critical edge visuals

## 6. Test Case Catalog

### 6.1 Smoke and Infrastructure

**TC-SM-01 (P0) - API health**
1. Open `GET /api/healthz`
2. Verify response body
Expected:
1. `200 OK`
2. Body contains `ok: true`

**TC-SM-02 (P0) - Core UIs boot**
1. Open customer homepage
2. Open admin login page
3. Open Swagger page
Expected:
1. All pages load
2. No runtime crash/overlay

### 6.2 Authentication and RBAC

**TC-AUTH-01 (P0) - Customer login success**
1. Open `http://localhost:35337/login`
2. Login with `customer@example.com` / `Customer@12345`
Expected:
1. Login success
2. Header/account area reflects logged-in state

**TC-AUTH-02 (P0) - Admin login success**
1. Open `http://localhost:35338/login`
2. Login with `admin@example.com` / `Admin@12345`
3. Open dashboard
Expected:
1. Login success
2. Dashboard data visible

**TC-AUTH-03 (P0) - RBAC protection**
1. Login as customer
2. Call `GET /api/admin/orders` (token from customer session)
Expected:
1. `401` or `403`
2. No admin data leak

### 6.3 Catalog, Search, Filter, and Product UX

**TC-CAT-01 (P1) - Catalog listing**
1. Open `/products`
2. Scroll product grid
Expected:
1. Product cards show image, title, price, brand/category
2. Layout stays stable with mixed image sizes

**TC-CAT-02 (P1) - Filter behavior visible in UI**
1. Apply category filter
2. Apply brand filter
3. Apply price/sort option
Expected:
1. Result set updates
2. Filter bar/chips reflect selected values, not URL only

**TC-CAT-03 (P1) - Search behavior**
1. Search by keyword from header/search box
2. Open product detail from result
Expected:
1. Relevant products returned
2. Search term and filters remain consistent after navigation

**TC-CAT-04 (P1) - Product card interaction**
1. Hover on product card
2. Use quick CTA if available (`Click to buy` or quantity control)
Expected:
1. CTA appears consistently
2. Add-to-cart action updates cart count

### 6.4 Seller/Admin Catalog CRUD

**TC-ADM-CAT-01 (P0) - Create product path**
1. Login as seller/admin
2. Create category/brand/product/variant/image
3. Verify product appears in customer site
Expected:
1. CRUD success in admin
2. Product visible on customer listing and detail page

**TC-ADM-CAT-02 (P1) - Update and deactivate**
1. Update price/stock
2. Set status inactive or delete
Expected:
1. Customer side reflects latest state
2. Hidden/inactive product no longer buyable

### 6.5 Cart, Coupon, and Checkout

**TC-CART-01 (P0) - Add/update/remove item**
1. Add a product from listing/detail
2. Change quantity
3. Remove item
Expected:
1. Subtotal recalculates correctly
2. Cart count syncs with current cart state

**TC-CART-02 (P1) - Coupon valid/invalid**
1. Apply `SAVE10`
2. Remove coupon
3. Apply invalid code
Expected:
1. Valid coupon discounts correctly
2. Remove restores totals
3. Invalid code shows clear error

**TC-CHK-01 (P0) - Unauthorized checkout guard**
1. Open checkout without login
2. Click place order
Expected:
1. User is redirected or blocked with clear auth message
2. No silent API 401 confusion

**TC-CHK-02 (P0) - Place order and payment success**
1. Login as customer
2. Fill shipping info
3. Place order
4. Complete sandbox payment as success
Expected:
1. Order created
2. Payment status moves to paid
3. Order detail and timeline available

**TC-CHK-03 (P1) - Payment failure path**
1. Place order
2. Simulate payment failure
Expected:
1. Order payment status marked failed/pending retry
2. User receives actionable message

### 6.6 Orders, Shipping Timeline, and Admin Actions

**TC-ORD-01 (P0) - Customer order history**
1. Open `/orders` after placing order
2. Open specific order detail
Expected:
1. Order list contains new order
2. Detail shows item snapshots, totals, statuses

**TC-ORD-02 (P0) - Seller action pipeline**
1. In admin orders, run actions for one confirmed order:
2. `PACK`
3. `SHIP`
4. `DELIVER`
Expected:
1. State transition is valid
2. Shipment timeline reflects progression

**TC-ORD-03 (P0) - Cancel and refund safety**
1. Cancel eligible order
2. Trigger refund action
3. Retry cancel/refund actions quickly
Expected:
1. No double restock
2. No double refund
3. Final status remains consistent

### 6.7 Promotions and Audit Logs

**TC-PRO-01 (P1) - Promotion CRUD**
1. Create admin promotion
2. Apply on customer cart
3. Delete/disable promotion
Expected:
1. Promotion lifecycle works end-to-end
2. Inactive promotion cannot be applied

**TC-AUD-01 (P1) - Audit visibility**
1. Perform admin updates and login attempts
2. Open admin audit logs page
Expected:
1. Method, path, status, duration, actor fields present
2. New actions appear in log list

### 6.8 Android Offline-First Sync

**TC-AND-01 (P0) - Build and install APK**
1. In `apps/android`, run:
```powershell
.\gradlew.bat :app:assembleDebug
```
2. Install APK:
```powershell
adb install -r .\app\build\outputs\apk\debug\app-debug.apk
```
Expected:
1. APK build succeeds
2. App opens on emulator/device

**TC-AND-02 (P0) - Offline catalog browse**
1. In app, pull catalog once
2. Disable network
3. Browse products
Expected:
1. Cached catalog still available via Room

**TC-AND-03 (P0) - Outbox queue and push**
1. While offline, queue order/create intent
2. Re-enable network
3. Trigger push outbox
Expected:
1. Pending op becomes completed
2. Server creates order once (idempotent by `clientOpId`)

### 6.9 Deployment and Operational Checks

**TC-DEP-01 (P0) - Reproducible startup**
1. Fresh clone
2. Run dev compose
Expected:
1. All services start without manual DB patching

**TC-DEP-02 (P1) - Basic observability**
1. Hit known endpoint errors and success paths
2. Check container logs
Expected:
1. Logs are readable and adequate for debugging

## 7. API Contract Verification Set
Verify status code and schema shape for:
1. `POST /api/auth/login`
2. `POST /api/auth/refresh`
3. `GET /api/products`
4. `GET /api/products/:slug`
5. `GET /api/search`
6. `POST /api/cart/quote`
7. `POST /api/orders` with `Idempotency-Key`
8. `POST /api/orders/:id/cancel`
9. `POST /api/payments/intents`
10. `POST /api/payments/sandbox/complete`
11. `GET /api/shipments/:id`
12. `GET /api/admin/orders`
13. `POST /api/admin/orders/:id/action`
14. `GET /api/admin/audit-logs`
15. `GET /api/sync/pull`
16. `POST /api/sync/push`

## 8. Regression Command Set
Run before release candidate:
```powershell
npm -ws run typecheck
npm -ws run lint
npm -ws run test
npm -ws run build
```

Optional Android CI check:
```powershell
cd apps/android
.\gradlew.bat :app:assembleDebug
```

## 9. Defect Report Template
For each defect capture:
1. ID
2. Module
3. Severity (`Blocker`, `High`, `Medium`, `Low`)
4. Environment and build hash
5. Preconditions
6. Reproduction steps
7. Expected result
8. Actual result
9. Attachments (screenshot/video/log)
10. Owner and target fix date

## 10. Demo-Day Runbook (5-8 Minutes)
1. Login customer and browse with filters
2. Add items, apply coupon, checkout
3. Complete sandbox payment
4. Show order history and timeline
5. Login seller/admin and process order action
6. Return customer view to verify state sync
7. Show Android app offline browse and outbox sync

