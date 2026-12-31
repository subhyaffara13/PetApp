# PetSOS Fullstack — Complete Work Segments Plan

> Full-scope checklist covering every module, portal, mobile screen, and CI/deploy config. Companion map: [PROJECT_MAP_AND_CHECKLIST.md](file:///c:/Users/subhy/petsos-fullstack/PROJECT_MAP_AND_CHECKLIST.md).

## Segment 1 — Auth, Config, Email, Upload & Shared Backend Utils
**Scope:**
- `backend/src/main.ts`, `app.module.ts`, `app.controller.ts`, `app.service.ts`
- `backend/src/auth/` (`jwt.strategy.ts`, `jwt-auth.guard.ts`, `optional-jwt-auth.guard.ts`, DTOs)
- `backend/src/config/env.ts`, `backend/src/email/`, `backend/src/upload/`
- `backend/src/utils/` (`cors.ts`, `errors.ts`, `geo.ts`, `opening-hours.util.ts`, `sanitize.ts`)
- [ ] Verify env validation and MongoDB connection safety (`USE_ATLAS`, `MONGO_DB_CONNECTION_STRING`).
- [ ] Confirm CORS rules (`cors.spec.ts`), JWT/OAuth flows, and upload handling.
- [x] Run backend unit tests for `auth` and `utils` (`auth.service.spec.ts`, `cors.spec.ts`, `opening-hours.util.spec.ts` passed).

## Segment 2 — Core Data Schemas
**Scope:**
- `backend/src/schemas/` (all 15 shared schemas: `user`, `pet-profile`, `co-parent-request`, `appointment`, `medical-record`, `reminder`, `clinic`, `emergency-dispatch`, `grooming`, `pet-shop`, `product`, `order`, `receipt`, `community`, `adoptable-pet`)
- `backend/src/delivery-management/schemas/` (`master-order`, `store-product`, `store`)
- `backend/src/admin/admin.schema.ts`
- [ ] Check indexes, field validation, and references across all schemas before modifying business logic.
- [ ] Keep `frontend/src/schemas/index.ts` and `clinic-portal/src/schemas/index.ts` in sync.

## Segment 3 — Pet Profile, Emergency, Schedule, Shelters & Chat
**Scope:**
- Backend: `pet-profile/`, `emergency/` (incl. `data/`), `schedule/`, `shelters/`, `chat/`
- Frontend: `pages/ProfilePage/`, `pages/EmergencyPage/`, `pages/ChatPage/`, `DocumentUploadModal/`, `EmergencyDispatchModal/`, `CoParentInboxModal/`, `CoParentInviteModal/`, `GlobalCalendarModal/`
- Mobile: `PassportScreen.tsx`, `EmergencyScreen.tsx`, `ChatScreen.tsx`, `AddReminderModal.tsx`, `CalendarModal.tsx`
- [ ] Confirm API contracts and fallback data behavior.
- [x] Run specs for `pet-profile`, `emergency`, `schedule`, and `chat` (all passed).

## Segment 4 — Marketplace, Delivery Management & Receipts
**Scope:**
- Backend: `marketplace/` (incl. `data/store-keywords.data.ts`), `delivery-management/` (`delivery.gateway.ts`, `order-state-machine.service.ts`, `order-timeout.worker.ts`, `webhook-auth.middleware.ts`, `wolt-drive.adapter.ts`), `receipts/`
- Frontend: `pages/MarketplacePage/`, `Cart/`, `CheckoutModal/`, `DigitalReceiptModal/`, `ItemizedReceiptModal/`
- Store Portal: `store-portal/` & `frontend/src/portals/StorePortal/`
- Mobile: `MarketplaceScreen.tsx`, `screens/store/StorePortalScreen.tsx`
- [ ] Verify order state machine transitions, timeout worker, webhook auth, and Wolt Drive adapter.
- [ ] Sync Socket.IO events (`delivery.gateway.ts`) and receipt views across web and mobile.

## Segment 5 — Clinic, Grooming & Community
**Scope:**
- Backend: `clinic/` (incl. `clinic.gateway.ts`), `grooming/`, `community/` (incl. `community-dm.service.ts`)
- Clinic Portal: `clinic-portal/` & `frontend/src/portals/ClinicPortal/`
- Groomer Portal: `frontend/src/portals/GroomerPortal/`
- Frontend: `pages/CommunityPage/` (incl. `Shelters/`, `UserProfile/`)
- Mobile: `CommunityScreen.tsx`, `screens/clinic/ClinicPortalScreen.tsx`, `BookingModal.tsx`
- [ ] Verify clinic queue/records/billing flows, grooming bookings, and community DMs/reports.
- [ ] Sync Socket.IO events (`clinic.gateway.ts`) with clinic portal.

## Segment 6 — Admin & Operations
**Scope:**
- Backend: `admin/` (`admin-auth.guard.ts`, `admin.controller.ts`, `admin.service.ts`, `admin.schema.ts`)
- Web: `Admin-Portal/` & `frontend/src/portals/AdminPortal/`
- [ ] Confirm `PinGate`, `ClaimVerificationTab`, `CommunityReportsTab`, `ErrorLogsTab`, `SystemHealthTab`, and `UserManagementTab`.
- [x] Run `admin-auth.guard.spec.ts` (passed).

## Segment 7 — Frontend & Portal Deduplication / Alignment (Completed for v1)
**Scope:** `frontend/src/portals/`, `archive/`, `version2-modules/`
- [x] Consolidated portals under `frontend/src/portals/` (`/clinic`, `/groomer`, `/admin`).
- [x] Archived standalone `Admin-Portal/`, `clinic-portal/`, `store-portal/` into `archive/`.
- [x] Disabled Store tab/routes and moved `MarketplacePage`, `StorePortal`, and mobile store screens into `version2-modules/`.
- [x] Cleaned `docker-compose.yml`, `deploy/nginx.conf`, `.github/workflows/ci.yml`, and `.github/workflows/deploy-gcp.yml`.
- [x] Verified `frontend` production build (`tsc -b && vite build` passed).

## Segment 8 — Mobile App Sync
**Scope:** `mobile/App.tsx`, `mobile/src/services/api.ts`, `mobile/src/context/AuthContext.tsx`, `mobile/src/screens/`, `mobile/src/components/`
- [ ] Align API endpoints, auth headers, and DTO shapes with backend changes.
- [x] Verify TypeScript checks in `mobile/` (`npx tsc --noEmit` passed with 0 errors).

## Segment 9 — Tests, CI/CD & Deployment Readiness
**Scope:** `backend/test/`, `.github/workflows/{ci,deploy-gcp}.yml`, `docker-compose.yml`, `deploy/{cloudbuild.yaml,nginx.conf,setup-gcp.ps1}`, `*/Dockerfile`
- [x] Run backend unit tests (`13/13` suites, `75/75` tests passed) and `nest build` (`EXIT=0`).
- [ ] Run `e2e` tests (`backend/test/app.e2e-spec.ts`) against a live/staging MongoDB (`jest-e2e.json` ESM transform and `beforeAll`/`afterAll` are fixed).
- [x] Confirm `.github/workflows/ci.yml` and `deploy-gcp.yml` match single-domain build steps and upgraded to `actions/checkout@v5`, `actions/setup-node@v5`, `node-version: 22`.
- [x] Verify `deploy/nginx.conf` and `docker-compose.yml` single-domain routing (`deploy/cloudbuild.yaml` still to be checked if used).
- [x] Security audits (`--omit=dev`): `backend/` 0 high/critical, `frontend/` 0 vulnerabilities, `mobile/` 0 critical (8 transitive high in Expo CLI).
- [ ] Commit & push latest local changes (CSS modularization, Node 22 workflow upgrades, `frontend`/`mobile` lockfile fixes, `jest-e2e.json`).
