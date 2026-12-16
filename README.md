# WhatsApp Cloud API Customer Service Dashboard

Static frontend (GitHub Pages) + secure Node/Express backend (deploy separately to Google Cloud Run) + Firestore.

Features: admin sign-in, webhook-based customer inbox, manual replies in WhatsApp's 24-hour customer-service window, CSV bulk approved-template campaign, campaign history.

**GitHub Pages cannot securely host Meta tokens or run the backend.** Deploy `backend/` to Cloud Run and set `frontend/config.js` to its URL. Store credentials as Cloud Run environment secrets; do not commit `.env` or service-account keys.

## CSV format
Required columns: `phone` (international format e.g. `+60123456789`) and `opt_in` (`yes`, `true`, or `1`). Example:
```csv
phone,name,opt_in,first_name,appointment_date,appointment_time
+60123456789,Alex,yes,Alex,2026-12-20,10:30 AM
```
Variable mapping in dashboard: `{"1":"first_name","2":"appointment_date","3":"appointment_time"}` maps template {{1}}, {{2}}, {{3}} to those CSV columns.

## Setup
1. Create Firestore database; grant Cloud Run service identity Firestore access.
2. Create Meta Developer app, configure WhatsApp Cloud API number and approved Utility template.
3. Configure backend variables from `backend/.env.example` using Cloud Run/Secret Manager.
4. Deploy backend: `gcloud run deploy wa-customer-service --source backend --region asia-southeast1 --allow-unauthenticated`.
5. Set `frontend/config.js` API URL.
6. Push repo to GitHub; set Pages source to GitHub Actions.
7. Meta webhook callback: `https://YOUR_BACKEND/webhooks/whatsapp`; verification token is `META_VERIFY_TOKEN`; subscribe to `messages`.

Local backend: `cd backend && npm install && cp .env.example .env && npm start`. For local Firestore, set `GOOGLE_APPLICATION_CREDENTIALS` to a service-account file. Cloud Run uses ADC service identity.

## MVP security/operational limits
Single admin account; campaign sends synchronously and is intended for modest lists. Add multi-user roles, throttling/queue, idempotency, auditing, retries, and monitoring before production scale. Only message customers who explicitly opted in. Meta approved templates, policy, account limits and pricing apply. API sends free-form replies only during the 24-hour customer-service window; outside it use approved templates.
