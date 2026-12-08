# LifeFlow — Multi-Hospital Blood Donation Network & Deferral Management Platform

A full-stack, enterprise-grade MERN web platform engineered for multi-hospital blood donation coordination, geospatial emergency donor matching, and centralized cross-hospital donor deferral management.

> **Clinical & Legal Disclaimer:**  
> LifeFlow is an administrative donor discovery and coordination network. It **does not** replace hospitals, clinical laboratories, blood banks, or medical compatibility testing. Matching blood groups does not guarantee biological compatibility. All blood transfusions, donor eligibility screenings, and cross-matching must be verified at certified medical facilities. Software deferral status is an administrative safeguard, not a substitute for clinical donor screening at the blood collection facility.

---

## 🏥 Multi-Hospital Blood Donation Network & Deferral System

The platform coordinates multiple independent hospital organizations and blood banks while maintaining a centralized, access-controlled donor identity and deferral registry:

1. **Multi-Tenant Hospital Isolation:** Every hospital-owned record is associated with an `organizationId`. Hospital A cannot access or modify Hospital B's private requests or staff settings without platform-level authorization.
2. **Centralized Donor Network & Cross-Hospital Deferral Enforcement:** Donors hold a platform-wide identity. When a donation is verified at Hospital A (e.g. 56-day whole blood deferral), Hospital B automatically sees the donor as temporarily deferred and excluded from matching.
3. **Medical Governance & Versioned Deferral Rules:** Deferral intervals are driven by versioned, approved medical rules (`whole_blood`: 56d, `platelets`: 7d, `plasma`: 28d, `double_red_cells`: 112d) with clinical override capabilities.
4. **Dynamic Expiration & Medical Review Conditions:** When a deferral period elapses, the system evaluates whether additional clinical review is required before returning the donor to eligibility.
5. **Fail-Closed Safety:** If central verification is unavailable or conflicting, matching fails closed (ineligible) rather than risking an unsafe donation.

---

## 👥 Teammates Quickstart & Onboarding Guide

Welcome team! This repository is organized as a clean **monorepo** containing both the React frontend (`client/`) and Express backend (`server/`). Follow these exact steps to get up and running in under 3 minutes:

### ⚡ 3-Minute Setup

```bash
# 1. Clone repository
git clone <your-github-repo-url>
cd mini-project

# 2. Install backend dependencies
cd server
npm install

# 3. Create server/.env (or copy from server/.env.example)
copy .env.example .env

# 4. Seed database with multi-hospital organizations & test accounts
node src/utils/seed.js

# 5. Run full 15-scenario automated test suite
node tests/run-tests.js

# 6. Install frontend dependencies
cd ../client
npm install
copy .env.example .env

# 7. Start both servers
# In Terminal 1 (from server directory):
node src/server.js       # Starts on http://localhost:5000

# In Terminal 2 (from client directory):
npm run dev             # Starts on http://localhost:5173
```

---

## 📂 Project Structure & Directory Map

```
mini-project/
├── client/                           # Frontend React Application
│   ├── public/                       # Static public assets (icons, favicon)
│   ├── src/
│   │   ├── components/               # Reusable UI Components
│   │   │   ├── BloodGroupBadge.jsx   # Styled badge with blood drop icon
│   │   │   ├── Footer.jsx            # Disclaimer and platform metadata
│   │   │   ├── LeafletMap.jsx        # OpenStreetMap Leaflet component
│   │   │   ├── Modal.jsx             # Accessible dialog modal
│   │   │   ├── Navbar.jsx            # Responsive navigation & availability toggle
│   │   │   ├── ProtectedRoute.jsx    # Role-based route guard
│   │   │   └── StatusBadge.jsx       # Request status and urgency badges
│   │   ├── context/
│   │   │   ├── AuthContext.jsx       # User state, JWT storage, role helpers
│   │   │   └── NotificationContext.jsx # Real-time unread alert polling
│   │   ├── pages/                    # 10 Role & Public Pages
│   │   │   ├── AdminDashboard.jsx    # DB analytics, donor verify queue, audit logs
│   │   │   ├── CreateRequestPage.jsx # New emergency request with hospital presets
│   │   │   ├── DonorDashboard.jsx    # Live availability switch & matching requests
│   │   │   ├── DonorProfilePage.jsx  # GPS coords, preferences & deactivation
│   │   │   ├── LandingPage.jsx       # Live feed, 1-click logins, compatibility guide
│   │   │   ├── LoginPage.jsx         # Sign in with 1-click demo accounts
│   │   │   ├── NearbyDonorsPage.jsx  # Radius slider, radar map, multi-contact tool
│   │   │   ├── NotificationCenterPage.jsx # Inbox for emergency alerts
│   │   │   ├── RegisterPage.jsx      # Donor vs Requester registration
│   │   │   └── RequestDetailsPage.jsx# Coordination tracking & lifecycle state machine
│   │   ├── services/                 # Axios API services
│   │   │   ├── adminService.js
│   │   │   ├── api.js                # Base axios instance with JWT interceptor
│   │   │   ├── authService.js
│   │   │   ├── donorService.js
│   │   │   ├── notificationService.js
│   │   │   └── requestService.js
│   │   ├── App.jsx                   # React Router routing configuration
│   │   ├── index.css                 # Tailwind CSS v4 styling & theme setup
│   │   └── main.jsx                  # React application entrypoint
│   ├── vite.config.js                # Vite configuration with /api proxy to port 5000
│   └── package.json
│
├── server/                           # Backend Node.js / Express API
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                 # Mongoose connection with autoIndex
│   │   ├── controllers/              # REST Request Controllers
│   │   │   ├── adminController.js    # Database aggregate metrics & verifications
│   │   │   ├── authController.js     # Register, login, /me, deactivation
│   │   │   ├── donorController.js    # Availability, profile, history, nearby search
│   │   │   ├── notificationController.js # Mark read, pagination
│   │   │   ├── requestController.js  # Request lifecycle state machine
│   │   │   └── responseController.js # Accept/decline responses
│   │   ├── middleware/
│   │   │   ├── auth.js               # authenticate & authorize(...roles)
│   │   │   ├── errorHandler.js       # Centralized error formatter
│   │   │   └── rateLimiter.js        # Express-rate-limit protection
│   │   ├── models/                   # Mongoose Schemas & 2dsphere Indexes
│   │   │   ├── AuditLog.js           # Administrative action audit trail
│   │   │   ├── BloodRequest.js       # Hospital location, units, urgency, status
│   │   │   ├── DonorProfile.js       # BloodGroup, 2dsphere location, availability
│   │   │   ├── DonorResponse.js      # Unique compound index {request, donor}
│   │   │   ├── Notification.js       # In-app and email delivery status
│   │   │   └── User.js               # Name, email, hashed password, role
│   │   ├── routes/                   # Express Routers
│   │   │   ├── adminRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   ├── donorRoutes.js
│   │   │   ├── notificationRoutes.js
│   │   │   ├── requestRoutes.js
│   │   │   └── responseRoutes.js
│   │   ├── services/
│   │   │   ├── auditService.js       # Action logger
│   │   │   ├── matchingService.js    # Rule-based $geoNear geospatial matching
│   │   │   └── notificationService.js# Nodemailer + Ethereal email dispatch
│   │   ├── utils/
│   │   │   └── seed.js               # Synthetic test data generator
│   │   ├── app.js                    # Express app configuration
│   │   └── server.js                 # HTTP listener entrypoint
│   ├── tests/
│   │   └── run-tests.js              # 18 automated integration & unit tests
│   └── package.json
│
├── postman_collection.json           # Pre-configured Postman API collection
├── package.json                      # Root workspace scripts
└── README.md
```

---

## 1. System Architecture & Tech Stack

```mermaid
graph TD
    Client["React 19 + Vite Frontend<br/>(Tailwind CSS, Leaflet OpenStreetMap, Axios)"] -->|REST API + JWT Bearer| Server["Node.js + Express.js Backend"]
    Server -->|Mongoose ODM + 2dsphere Indexes| MongoDB[("MongoDB Atlas / Local MongoDB<br/>(Geospatial & Relational Data)")]
    Server -->|Nodemailer / Ethereal / SMTP| Mailer["Email Dispatch Service"]
    Server -->|Role Middleware| RBAC["Role-Based Access Control<br/>(Donor, Requester, Admin)"]
    Server -->|Audit Logger| Audit[("Audit Log Collection")]
```

- **Frontend:** React 19, Vite, Tailwind CSS v4, Leaflet & React-Leaflet, Lucide Icons, React Router v7, Axios.
- **Backend:** Node.js, Express.js, Mongoose 8+, JWT (JSON Web Tokens), bcryptjs, Helmet, Morgan, Express-Rate-Limit.
- **Geospatial Engine:** MongoDB GeoJSON `Point` coordinates (`[longitude, latitude]`) with `2dsphere` indexes and `$geoNear` aggregation.
- **Notifications:** Nodemailer with automated Ethereal development mailboxes and custom SMTP configuration.
- **Maps:** Leaflet with OpenStreetMap tiles (custom sharp HTML DivIcons for collection points and donor proximity pins).

---

## 2. Implemented Core Features

| Feature | Implementation Highlights |
|---|---|
| **1. Registration & Auth** | Secure password hashing via `bcryptjs`, JWT bearer authentication, session validation, input sanitization, and account deactivation. |
| **2. Donor Profiles** | Blood group categorization, GeoJSON coordinates, live availability toggle, contact preferences, and clinical verification tracking. |
| **3. Emergency Requests** | Blood group, required units, hospital location, urgency levels (`low`, `medium`, `high`, `critical`), and required-by deadlines. |
| **4. Rule-Based Matching** | Multi-tier matching: blood group compatibility matrix, `availabilityStatus: true` filter, configurable radius (5–100 km), distance ranking via `$geoNear`. |
| **5. Notifications** | In-app notifications for donor outreach and responses. Request submission creates an internal queue item. |
| **6. Request Tracking** | Requests start in `pending_review`. Hospital staff can coordinate from local stock, publish for donor outreach, or cancel. Published requests support invitations, responses, coordination, and closure. |
| **7. Map Interface** | Interactive Leaflet OpenStreetMap with search radius rings, hospital markers, and privacy-preserving donor proximity circles. |
| **8. Real-Time Analytics** | Live MongoDB aggregations computing fulfillment rates, response times, blood group distributions, and an administrative audit trail. |

---

## 3. User Roles & Access Control (RBAC)

1. **Donor (`donor`)**
   - Manage availability status with 1-click live toggle.
   - View relevant emergency requests matching their blood group in their vicinity.
   - Accept or decline emergency requests with optional notes.
   - View donation history and notifications.
   - Update location or deactivate profile.

2. **Requester** submits and tracks internal requests for their active organization.
3. **Hospital Staff** reviews stock, handles request decisions, coordinates donors, and records donations and stock receipts.
4. **Hospital Admin** manages the organization?s team, inventory corrections, deferral review, and camps.
5. **Admin / Platform Admin** handles organization approval, program oversight, network reporting, and audit.

## 4. Quick Demo Accounts

Pre-seeded synthetic demo accounts ready for immediate testing:

| Role | Email | Password | Details |
|---|---|---|---|
| **Administrator** | `admin@bloodnetwork.org` | `admin123` | Dr. Evelyn Reed (Blood Bank Admin) |
| **Requester** | `dr.sharma@citycare.org` | `requester123` | Dr. Rajesh Sharma (City Care Hospital) |
| **Requester** | `sarah.requester@metrohealth.org` | `requester123` | Metro Emergency Trauma Center |
| **Donor (O+)** | `rahul.verma@example.com` | `donor123` | Rahul Verma (Central Bangalore, Available) |
| **Donor (A+)** | `priya.nair@example.com` | `donor123` | Priya Nair (Indiranagar, Available) |
| **Donor (O-)** | `sneha.rao@example.com` | `donor123` | Sneha Rao (Universal Donor, Jayanagar) |

---

## 5. Automated Testing

Run the automated integration and unit test suite verifying authentication, RBAC restrictions, geospatial queries, request lifecycle state transitions, and database aggregations:

```bash
cd server
node tests/run-tests.js
```

**Expected Result:**
```
======================================
TEST SUMMARY: 18 PASSED, 0 FAILED
======================================
```

---

## 6. REST API Documentation

### Authentication
- `POST /api/auth/register` — Register a new donor or requester.
- `POST /api/auth/login` — Authenticate and receive a signed JWT token.
- `GET /api/auth/me` — Retrieve the currently authenticated user's profile.
- `POST /api/auth/deactivate` — Soft-deactivate an account and set availability to false.

### Donors
- `GET /api/donors/me` — Get donor profile (Donor only).
- `PATCH /api/donors/me` — Update donor profile and address (Donor only).
- `PATCH /api/donors/availability` — Quick toggle availability boolean (Donor only).
- `GET /api/donors/requests` — Get relevant active requests matching blood group (Donor only).
- `GET /api/donors/history` — Get completed donation history (Donor only).
- `GET /api/donors/nearby` — Geospatial discovery matching donors by coordinates and radius (Hospital Staff).

### Blood Requests
- `POST /api/requests` — Submit an internal blood request for review (Requester).
- `GET /api/requests` — List blood requests with search/status/urgency filters.
- `GET /api/requests/:id` — Get single request with hospital location and responses.
- `PATCH /api/requests/:id/status` — Update request status through review, stock coordination or outreach, and closure (Hospital Staff).
- `POST /api/requests/:id/cancel` — Cancel active request with closure reason.
- `POST /api/requests/:id/contact` — Dispatch invitations to matched donors.
- `GET /api/requests/:id/matched-donors` — Discover matched donors for a specific request.

### Donor Responses
- `POST /api/requests/:id/responses` — Donor accepts, declines, or marks unavailable (Donor only).
- `GET /api/requests/:id/responses` — View the own-hospital response roster (Hospital Staff).

### Notifications
- `GET /api/notifications` — Fetch user notifications with unread count.
- `PATCH /api/notifications/:id/read` — Mark notification as read.
- `PATCH /api/notifications/read-all` — Mark all user notifications as read.

### Administration
- `GET /api/admin/dashboard` — Live aggregate statistics computed from database.
- `GET /api/admin/donors` — List donors for administrative clinical review.
- `PATCH /api/admin/donors/:id/verify` — Verify or reject donor eligibility with notes.
- `GET /api/admin/audit-logs` — Paginated audit logs of administrative actions.

---

## 7. Postman Collection

Import `postman_collection.json` located in the root repository directly into Postman to run pre-configured requests against all endpoints with environment variables.

---

## Local demo database and role walkthrough

With MongoDB running locally and dependencies installed, run `npm run demo:seed` from the project root. Then run `npm run demo:server` and `npm run demo:client` in separate terminals and open [LifeFlow Demo](http://localhost:5174). The API uses port 5001 and the separate local MongoDB database `lifeflow_demo`. All people, hospital affiliations, stock, and patient cases are fictional. Outreach appears in LifeFlow Notifications.

Running the ordinary demo seed again adds missing fixtures and preserves changes made during the demo. To start over, stop the demo API and run `npm run demo:seed -- --reset`. This clears all records in `lifeflow_demo` and creates fresh request deadlines, expiry dates, and camp dates. Start the demo API again and sign in.

### Demo accounts

Open [Demo Login](http://localhost:5174/login), choose a button under **Quick Fill Demo Credentials**, then click **Sign In**. All demo accounts below use `LifeFlowDemo123!`.

| Role | Email | Work in LifeFlow |
| --- | --- | --- |
| Donor | donor.near@example.com | Accept or decline a published donation request, submit a questionnaire, update availability, view donation history and deferral status, and register for or withdraw from camps. |
| Requester | requester@example.com | Submit Central hospital?s internal blood requests and track their status. View Central?s stock summary and batches. |
| Hospital Staff ? Central | bloodbank.staff@example.com | Review Central?s request queue, check stock, publish cases, match and invite donors, review questionnaires, record or verify donations, close requests, and add inventory batches. |
| Hospital Staff ? East | hospital.staff@example.com | Perform the same blood bank operations at East hospital. |
| Hospital Admin | hospital.admin@example.com | Invite requesters and staff to Central, edit inventory batches, organize donation camps, and view Central?s request and donation activity. |
| Admin | admin@example.com | Platform-wide organization approval, donor verification, deferral rules and oversight, analytics, audit logs, and read-only operational views. |
| Platform Admin | platform.admin@example.com | Same platform-wide permissions as Admin, retained as a role alias. |

### Demonstrate the request handoff

1. As **Requester**, select **Submit Request**. Enter an internal case reference, blood group, whole-blood units, urgency, and deadline. The new case shows **Awaiting Blood Bank Review** and appears in Central?s blood bank queue. Donors receive nothing at this step.
2. As **Hospital Staff ? Central**, open **Request Queue ? Demo Internal O+ Shortfall ? Review Request**. It asks for five units and shows two available, with a three-unit shortfall. On **Demo Internal A+ Stock**, staff can select **Coordinate from local stock** because there are enough units. This workflow tracks the case status. Staff record actual stock changes separately in Inventory.
3. On the O+ case, choose **Publish for donor outreach**. The case becomes visible in the donation feed. To send an invitation, use **Contact All** on the case or select donors in **Find Donors** and attach the published request.
4. As **Donor (O+)**, open **Donor Dashboard**. A request with an accepted response is already seeded under **Plan a donation**. Click **Submit questionnaire**. Accepting any other active matching request also opens its questionnaire. Hospital staff review submissions from the case page.
5. In **Donor Dashboard ? Find and register for a camp**, choose **LifeFlow Community Demo Camp** and click **Register for camp**. Use **Cancel registration** to release the registration.

### Demonstrate radius matching and stock

1. As **Hospital Staff ? Central**, open **Find Donors**, select **Central Bangalore** and **O+**, and leave compatible groups off. Expect one donor at **5 km**, two at **15 km**, three at **40 km**, and four at **75 or 100 km**. The exact O+ donors are at 3, 12, 32, and 68 km. At 15 km, enabling compatible groups adds an O? donor at 7 km. The unavailable and deferred donors stay out of results.
2. Open **Inventory ? Add inventory batch** as Hospital Staff. Central has two available O+ whole-blood units and East has nine. Under **All Statuses**, Central?s O+ list also shows reserved and expired stock. The inventory has examples of whole blood, red cells, platelets, plasma, cryoprecipitate, and a discarded batch.
3. Switch to **Hospital Admin** and select **Inventory ? Edit batch**, or use **Camps** to schedule a drive. Platform admins can compare organizations under **Network Inventory**.

### Onboard a new organization

1. Open [Organization registration](http://localhost:5174/register?organization=1), create a coordinator account, and fill in the organization application with its name, licence or registration ID, contact information, collection site address, and coordinates.
2. A platform admin opens **Admin Control ? Hospitals & Blood Banks**, verifies the application details, and approves the organization. The applicant can select **Refresh approval status** and then open **Hospital Team**.
3. The hospital admin selects a role and creates an email-bound invitation link. The admin shares the link with the colleague, who uses their invited email address to set up their account. Invite a **Requester** to submit cases and **Hospital Staff** to run stock review and donor outreach.

The workflow follows the division between hospital ordering and blood-service fulfilment described by [NHS Blood and Transplant](https://www.blood.co.uk/news-and-campaigns/the-donor/the-journey-of-blood/testing-testing-testing/). The donor screens also follow the appointment and questionnaire steps documented by [NHS Blood Donation](https://www.blood.co.uk/the-donation-process/registering-online/) and the [American Red Cross](https://www.redcrossblood.org/donate-blood/manage-my-donations/rapidpass.html).

## 8. Deployment Instructions

### Database (MongoDB Atlas)
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user and whitelist network access (`0.0.0.0/0`).
3. Obtain connection URI and set as `MONGODB_URI`.

### Backend (Render / Railway)
1. Link your GitHub repository to Render as a **Web Service**.
2. Root directory: `server`.
3. Build command: `npm install`.
4. Start command: `node src/server.js`.
5. Environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`.

### Frontend (Netlify / Vercel)
1. Link your GitHub repository to Netlify.
2. Base directory: `client`.
3. Build command: `npm run build`.
4. Publish directory: `dist`.
5. Environment variable: `VITE_API_URL=https://your-render-backend.onrender.com/api`.

---

## 🚀 Pushing to GitHub (For Team Leads & Collaborators)

To push this codebase to your team's GitHub repository:

```bash
# 1. Create a new empty repository on GitHub (e.g., blood-donation-system)
# 2. In your terminal at the project root:
git remote add origin https://github.com/<your-username>/<your-repo-name>.git

# 3. Ensure branch is main
git branch -M main

# 4. Push code
git push -u origin main
```

### Team Branching Strategy
- `main`: Protected production-ready branch.
- `feature/<feature-name>`: Branches for new enhancements (e.g. `feature/sms-twilio`, `feature/hospital-inventory`).
- Create Pull Requests (PRs) into `main` after verifying with `node tests/run-tests.js` and `npm run build`.
