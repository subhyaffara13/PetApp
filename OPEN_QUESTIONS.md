# PetSOS Fullstack — Open Questions & Status

## Resolved
1. **Isolated Donation Path & v1 Purchases Tab:**
   - Moved `PastPurchasesSection.tsx` to `version2-modules/` and removed the `purchases` tab from `ProfilePage.tsx`.
   - Added standalone `POST /shelters/donations/confirm` in `backend/src/shelters/shelters.controller.ts` and pointed `ShelterDonationModal.tsx` to it (completely separate from store sales).
2. **Mobile Store Portal Switcher:**
   - Removed the `Store Merchant Portal` option from `mobile/src/components/HeaderBar.tsx`.
3. **Legacy `5174–5176` Defaults:**
   - Removed `CLINIC_PORTAL_URL`, `STORE_PORTAL_URL`, `ADMIN_PORTAL_URL` from `backend/src/config/env.ts` and legacy portal origins from `backend/src/utils/cors.ts`.
4. **Deployment Guide:**
   - Updated `deploy/GCP_GITHUB_DEPLOYMENT_GUIDE.md` for single-domain Cloud Run deployment (`petsos-frontend` + `petsos-api`).
5. **Production Domain / Secrets:** Confirmed configured in GCP/GitHub.

## Next Focus (From Point 7)
- **UI Modularity & CSS Standardization:** Extract shared UI patterns into reusable components with dedicated per-component `.css` files (removing inline styles like those in `ProfilePage.tsx`, etc.) without breaking changes.
- **Gemini AI Chat Fix (`backend/src/chat/chat.service.ts`):** Fix `getGenerativeModel({ model, systemInstruction: fullSystemPrompt })` instead of injecting a fake English `user`/`model` turn in `startChat({ history })`, and sanitize alternating `user`/`model` history so Gemini responds naturally in the user's language (Hebrew, Arabic, English, etc.).
