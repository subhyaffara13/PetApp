th moo# PetSOS Fullstack — Complete Project Map & Checklist

> Full-repository baseline generated before upcoming changes. No source files were modified.

## 1. Repository Entry Points & Apps

| App / Folder | Stack | Entry Point | Build / Config |
| --- | --- | --- | --- |
| `backend/` | NestJS + Mongoose (MongoDB) + Socket.IO + Throttler | [main.ts](file:///c:/Users/subhy/petsos-fullstack/backend/src/main.ts) → [app.module.ts](file:///c:/Users/subhy/petsos-fullstack/backend/src/app.module.ts) | `backend/package.json`, `backend/tsconfig.json`, `backend/nest-cli.json`, `backend/Dockerfile`, `backend/test/jest-e2e.json` |
| `frontend/` | React 19 + Vite + TypeScript (unified customer + portals) | [main.tsx](file:///c:/Users/subhy/petsos-fullstack/frontend/src/main.tsx) → [App.tsx](file:///c:/Users/subhy/petsos-fullstack/frontend/src/App.tsx) | `frontend/package.json`, `frontend/vite.config.ts`, `frontend/Dockerfile`, `frontend/nginx.conf` |
| `mobile/` | React Native / Expo + TypeScript | [App.tsx](file:///c:/Users/subhy/petsos-fullstack/mobile/App.tsx) | `mobile/package.json`, `mobile/app.json`, `mobile/tsconfig.json` |
| `archive/` | Legacy standalone portals (`Admin-Portal`, `clinic-portal`, `store-portal`) | — | Archived after single-domain consolidation |
| `version2-modules/` | Deferred v2 store/marketplace UI (`MarketplacePage`, `StorePortal`, mobile store screens) | — | Disabled for v1 |
| `.github/workflows/` | GitHub Actions CI/CD | `ci.yml`, `deploy-gcp.yml` | Automated checks & GCP deployment |
| `deploy/` | Docker / Nginx / GCP Cloud Build | `docker-compose.yml`, `deploy/cloudbuild.yaml`, `deploy/nginx.conf`, `deploy/setup-gcp.ps1` | `deploy/GCP_GITHUB_DEPLOYMENT_GUIDE.md` |

> **Single-Domain Status:** `frontend/src/App.tsx` serves `/clinic/*`, `/groomer/*`, and `/admin/*` under one domain. Standalone duplicates are in `archive/`, and Store/Marketplace UI + backend (`marketplace`, `delivery-management`) are disabled for v1 and moved to `version2-modules/`.
> **Live Production URL:** `https://petsos-837846168269.europe-west1.run.app/` (last checked: `200 OK`)
> **CSS Log:** [CSS_MODULARIZATION_LOG.md](file:///c:/Users/subhy/petsos-fullstack/CSS_MODULARIZATION_LOG.md)

---

## 2. Backend (`backend/src/` & `backend/test/`)

### Root & Tests
- `backend/src/main.ts`, `app.module.ts`, `app.controller.ts`, `app.controller.spec.ts`, `app.service.ts`
- `backend/test/app.e2e-spec.ts`, `backend/test/jest-e2e.json`

### Registered NestJS Modules (14)
1. **AdminModule** (`backend/src/admin/`): `admin.module.ts`, `admin.controller.ts`, `admin.service.ts`, `admin.schema.ts`, `admin-auth.guard.ts`, `admin-auth.guard.spec.ts`
2. **AuthModule** (`backend/src/auth/`): `auth.module.ts`, `auth.controller.ts`, `auth.service.ts`, `auth.service.spec.ts`, `jwt.strategy.ts`, `jwt-auth.guard.ts`, `optional-jwt-auth.guard.ts`, `dto/{login,oauth-login,register}.dto.ts`
3. **ChatModule** (`backend/src/chat/`): `chat.module.ts`, `chat.controller.ts`, `chat.service.ts`, `chat.service.spec.ts`
4. **ClinicModule** (`backend/src/clinic/`): `clinic.module.ts`, `clinic.controller.ts`, `clinic.controller.spec.ts`, `clinic.service.ts`, `clinic.gateway.ts`
5. **CommunityModule** (`backend/src/community/`): `community.module.ts`, `community.controller.ts`, `community.controller.spec.ts`, `community.service.ts`, `community.service.spec.ts`, `community-dm.service.ts`, `dto/community.dto.ts`
6. **DeliveryManagementModule** (`backend/src/delivery-management/`): `delivery-management.module.ts`, `delivery.controller.ts`, `delivery.controller.spec.ts`, `delivery.service.ts`, `delivery.gateway.ts`, `delivery.types.ts`, `dto/delivery.dto.ts`, `jobs/order-timeout.worker.ts`, `jobs/order-timeout.worker.spec.ts`, `middleware/webhook-auth.middleware.ts`, `schemas/{master-order,store-product,store}.schema.ts`, `services/order-state-machine.service.ts`, `services/delivery/{delivery-provider.factory,delivery-provider.interface,wolt-drive.adapter}.ts`
7. **EmergencyModule** (`backend/src/emergency/`): `emergency.module.ts`, `emergency.controller.ts`, `emergency.controller.spec.ts`, `emergency.service.ts`, `emergency.service.spec.ts`, `data/{fallback-clinics,vet-keywords}.data.ts`
8. **GroomingModule** (`backend/src/grooming/`): `grooming.module.ts`, `grooming.controller.ts`, `grooming.service.ts`
9. **MarketplaceModule** (`backend/src/marketplace/`): `marketplace.module.ts`, `marketplace.controller.ts`, `marketplace.service.ts`, `marketplace.service.spec.ts`, `data/store-keywords.data.ts`, `dto/marketplace.dto.ts`
10. **PetProfileModule** (`backend/src/pet-profile/`): `pet-profile.module.ts`, `pet-profile.controller.ts`, `pet-profile.service.ts`, `pet-profile.service.spec.ts`, `dto/create-pet-profile.dto.ts`
11. **ReceiptsModule** (`backend/src/receipts/`): `receipts.module.ts`, `receipts.controller.ts`, `receipts.service.ts`
12. **ScheduleModule** (`backend/src/schedule/`): `schedule.module.ts`, `schedule.controller.ts`, `schedule.controller.spec.ts`, `schedule.service.ts`
13. **SheltersModule** (`backend/src/shelters/`): `shelters.module.ts`, `shelters.controller.ts`, `shelters.service.ts`
14. **UploadModule** (`backend/src/upload/`): `upload.module.ts`, `upload.controller.ts`, `upload.service.ts`

### Shared Backend Folders
- **`backend/src/config/`:** `env.ts`
- **`backend/src/email/`:** `email.module.ts`, `email.service.ts`
- **`backend/src/schemas/` (15 schemas):** `adoptable-pet`, `appointment`, `clinic`, `co-parent-request`, `community`, `emergency-dispatch`, `grooming`, `medical-record`, `order`, `pet-profile`, `pet-shop`, `product`, `receipt`, `reminder`, `user` (`.schema.ts`)
- **`backend/src/utils/`:** `cors.ts`, `cors.spec.ts`, `errors.ts`, `geo.ts`, `opening-hours.util.ts`, `opening-hours.util.spec.ts`, `sanitize.ts`

---

## 3. Frontend (`frontend/src/`)

- **Core:** `main.tsx`, `App.tsx`, `App.css`, `index.css`, `api/apiClient.ts`, `schemas/index.ts`
- **Pages (`frontend/src/pages/`):**
  - `ChatPage`
  - `CommunityPage` (incl. `Shelters/` and `UserProfile/` subcomponents)
  - `EmergencyPage` (incl. `Hooks/useEmergencyClinics.ts`)
  - `MarketplacePage` (incl. `MarketplaceBottomSheet`, `MarketplaceHeader`, `MarketplaceHeaderActions`, `MarketplaceStoreCard`, `MarketplaceTagFilterBar`, `ShopListGrid`)
  - `ProfilePage` (incl. `ArchivedPetsSection`, `CoParentBanner`, `PastPurchasesSection`, `ProfilePageHeader`, `SavedReceiptsListModal`)
- **Embedded Portals (`frontend/src/portals/`):**
  - `AdminPortal/` (mirrors standalone `Admin-Portal/`)
  - `ClinicPortal/` (mirrors standalone `clinic-portal/`)
  - `GroomerPortal/` (unique to `frontend/src/portals/`: `App.tsx`, `CoatNotesModal`, `GroomerHeader`, `GroomerQueueTab`, `GroomerRecordsTab`, `GroomerServicesTab`, `GroomerVerificationTab`, `NewServiceModal`, `GroomerLogin/`)
  - `StorePortal/` (mirrors standalone `store-portal/`)
- **Key Shared Components (`frontend/src/Components/`):** `ApplyRoleModal`, `AuthModal`, `BottomNav`, `Cart`, `ChatBubble`, `ChatGreeting`, `ChatHeader`, `ChatInput`, `ChatSidebar`, `CheckoutModal`, `ClinicBottomSheet`, `ClinicDrawer`, `ContactSupportModal`, `ContextualSelect`, `CookieBanner`, `CoParentInboxModal`, `CoParentInviteModal`, `DigitalReceiptModal`, `DocumentUploadModal`, `EmergencyCard`, `EmergencyDispatchModal`, `EmergencyHeader`, `ErrorBoundary`, `FloatingSupportWidget`, `GlobalCalendarModal`, `ItemizedReceiptModal`, `LanguageSelector`, `LegalModal`, `LocationPrompt`, `LostPetNotificationTicker`, and more.
- **Utils (`frontend/src/utils/`):** `cryptoUtils.ts`, `errors.ts`, `geo.ts`, `notificationUtils.ts`, `opening-hours.util.ts`, `urlSanitizer.ts`
- **Other folders:** `assets/`, `config/`, `context/`, `data/`, `functions/`, `Hooks/`, `i18n/`

---

## 4. Standalone Portals

- **`Admin-Portal/src/`:** `main.tsx`, `App.tsx`, `App.css`, `Components/{ClaimVerificationTab,CommunityReportsTab,ErrorLogsTab,PinGate,SystemHealthTab,UserManagementTab}.tsx`
- **`clinic-portal/src/`:** `main.tsx`, `App.tsx`, `App.css`, `index.css`, `Components/{BillingTab,ClinicCommunityTab,MerchantOrdersTab,QueueTab,RecordsTab,StatusTab}.tsx`, `Components/ClinicLogin/ClinicLogin.tsx`, `Hooks/{useAudioAlert,useWakeLock}.ts`, `schemas/index.ts`, `utils/urlSanitizer.ts`
- **`store-portal/src/`:** `main.tsx`, `App.tsx`, `App.css`, `useRegisterSW.ts`, `Components/{FinancialReportsTab,KanbanBoard,ProductEditModal,ProductManagementTab,ReportPrintModal,StoreClaimModal,StoreCommunityTab}.tsx`, `Components/StoreLogin/StoreLogin.tsx`, `Hooks/{useAudioAlert,useWakeLock}.ts`, `utils/urlSanitizer.ts`

---

## 5. Mobile (`mobile/src/`)

- **Entry:** `mobile/App.tsx`
- **Context & Services:** `context/AuthContext.tsx`, `services/api.ts`, `theme/theme.ts`
- **Screens:** `ChatScreen.tsx`, `CommunityScreen.tsx`, `EmergencyScreen.tsx`, `MarketplaceScreen.tsx`, `PassportScreen.tsx`, `clinic/ClinicPortalScreen.tsx`, `store/StorePortalScreen.tsx`
- **Components:** `AddReminderModal.tsx`, `BookingModal.tsx`, `CalendarModal.tsx`, `HeaderBar.tsx`

---

## 6. Pre-Resume Checklist

- [ ] Confirm MongoDB config: `USE_ATLAS=true` + `MONGO_DB_CONNECTION_STRING` for Atlas/production (`MongoMemoryServer` fallback is dev-only).
- [ ] Verify env files: `backend/.env`, `frontend/.env`, `clinic-portal/.env`, `store-portal/.env`.
- [ ] Decide source of truth for duplicated portals (`Admin-Portal/`, `clinic-portal/`, `store-portal/` vs. `frontend/src/portals/`).
- [ ] Confirm which apps are in scope for upcoming changes (`backend`, `frontend`, standalone portals, `mobile`, `deploy`/CI).
- [ ] Keep API contracts and Socket.IO gateways (`clinic.gateway.ts`, `delivery.gateway.ts`) aligned across web and mobile.
- [ ] Run unit/e2e tests (`backend`) and production builds for every affected app after changes.
