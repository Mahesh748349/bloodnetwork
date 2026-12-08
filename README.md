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
| **5. Notifications** | In-app notification center and email notifications sent on request creation, direct invitations, and donor responses. |
| **6. Request Tracking** | Strict backend-validated lifecycle state machine: `open` &rarr; `donors_contacted` &rarr; `awaiting_responses` &rarr; `coordination_in_progress` &rarr; `fulfilled` (or `cancelled`). |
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

2. **Requester (`requester`)**
   - Create emergency blood requests for hospitals and collection centers.
   - Discover nearby available donors using interactive radius slider and map.
   - Send emergency contact invitations to matched donors.
   - Track donor responses (contacted, accepted, declined).
   - Coordinate transfusion and transition request statuses.

3. **Blood Bank Administrator (`admin`)**
   - View live operational dashboard metrics computed from actual database records.
   - Review and verify donor eligibility with medical screening notes.
   - Manage reported or duplicate blood requests.
   - Inspect the immutable audit trail of administrative actions.

---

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
- `GET /api/donors/nearby` — Geospatial discovery matching donors by coordinates & radius (Requester/Admin).

### Blood Requests
- `POST /api/requests` — Create an emergency blood request (Requester/Admin).
- `GET /api/requests` — List blood requests with search/status/urgency filters.
- `GET /api/requests/:id` — Get single request with hospital location and responses.
- `PATCH /api/requests/:id/status` — Validated state transition (`open` &rarr; `donors_contacted` &rarr; `awaiting_responses` &rarr; `coordination_in_progress` &rarr; `fulfilled`).
- `POST /api/requests/:id/cancel` — Cancel active request with closure reason.
- `POST /api/requests/:id/contact` — Dispatch invitations to matched donors.
- `GET /api/requests/:id/matched-donors` — Discover matched donors for a specific request.

### Donor Responses
- `POST /api/requests/:id/responses` — Donor accepts, declines, or marks unavailable (Donor only).
- `GET /api/requests/:id/responses` — View response roster for a request (Requester/Admin).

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

Select a role under **Quick Fill Demo Credentials** on [Demo Login](http://localhost:5174/login), then click **Sign In**. All of these local demo accounts use `LifeFlowDemo123!`.

| Role | Email | Organization |
| --- | --- | --- |
| Donor | `donor.near@example.com` | Donor network |
| Requester | `requester@example.com` | LifeFlow Central Demo Hospital |
| Hospital Staff | `hospital.staff@example.com` | LifeFlow East Demo Hospital |
| Hospital Admin | `hospital.admin@example.com` | LifeFlow Central Demo Hospital |
| Admin | `admin@example.com` | Platform-wide |
| Platform Admin | `platform.admin@example.com` | Platform-wide |

Use `donor.deferred@example.com` to show the donor dashboard for someone with an active deferral. The account represents a synthetic donation recorded at East, and the deferral also applies to matching at Central.

### Show radius matching

1. Sign in as **Requester**. Open **Match Donors**, select **Central Bangalore**, choose **O+**, and leave compatible groups off.
2. Move the **Search Radius** slider through the values below. The list refreshes with the nearest matches first.

| Radius | Expected donors |
| --- | --- |
| 5 km | Near (3 km) |
| 15 km | Near (3 km), Mid (12 km) |
| 40 km | Near, Mid, Far (32 km) |
| 75 or 100 km | Near, Mid, Far, Outer (68 km) |

At 15 km, enable compatible donors to add **Demo Donor Compatible (O−)** at 7 km. The unavailable donor at 2 km and the deferred donor at 4 km are excluded. The outside donor is 110 km from the center, beyond the slider's 100 km maximum.

3. Go to **My Requests**, find **Demo Radius Case**, and click **Manage & Match**. It requests five O+ units. Use **Contact All** to invite additional matched donors. **Demo Donor Near** already has a seeded invitation.
4. Switch to **Donor (O+)**, open **Notifications** to see the invitation, then go to **Donor Dashboard**. On the Central hospital's five-unit request, click **I Can Donate** and confirm. The donor can also decline or, after accepting, submit **Health pre-check for this request**.
5. Switch back to **Requester**. Open **Demo Radius Case** to see the response, review the seeded questionnaire, and move the request to **Coordination In Progress**. From there, use **Mark Fulfilled & Transfused** when you want to demonstrate closing the fictional case.

### Show inventory

1. As **Requester**, open **Inventory**. Central has **2 available O+ whole-blood units**, **12 available A+ whole-blood units**, and **0 available AB− units**. The five-unit O+ case has a **three-unit shortfall** at Central. The stock-check endpoint, `POST /api/inventory/check-request`, returns these figures for `{"bloodGroup":"O+","unitsRequested":5,"componentType":"whole_blood"}`.
2. Filter the batch table to **O+** and **All Statuses**. The four reserved and three expired O+ units appear in the batch list. Available totals include the two available units. The inventory also includes red cells, platelets, plasma, cryoprecipitate, and a discarded batch.
3. As **Hospital Staff**, open **Inventory** to see East's **9 available O+ whole-blood units**. Use **Add Inventory Unit** to register a batch.
4. As **Hospital Admin**, use **Edit batch** to change the available units or status at Central. As either platform-wide admin, use the **Hospital** selector to compare Central, East, and the demo blood bank.

### What each role can do

| Role | Supported operations and where to try them |
| --- | --- |
| **Donor** | In **Donor Dashboard** and **Profile**, update your profile and availability, see matching requests, respond, submit a questionnaire, and view donation history, badges, and current deferral. In **Camps**, register or cancel a registration. In **Notifications**, read invitations and updates. |
| **Requester** | At Central, use **New Emergency Request**, **Match Donors**, and **My Requests** to create and manage requests, invite donors, view responses, review questionnaires, escalate or broadcast an SOS, and coordinate, fulfil, or cancel requests. Under **Recorded Donations & Events**, record or verify a donation. Under **Inventory**, view stock and low-stock alerts, filter batches, and add units. The API also supports checking stock for a request, looking up donor eligibility, and submitting an organization for approval. |
| **Hospital Staff** | At East, use the same request, matching, screening, donation-recording, and inventory-add workflows. Open **Demo East Case** under **My Requests**. Stock checks, donor eligibility lookup, and shortage alerts are available through the API. Batch editing and camp management are administrator operations. |
| **Hospital Admin** | At Central, perform the hospital staff workflows, edit inventory batches, and create camps or change their status. The API also supports updating the affiliated organization, submitting an organization for approval, viewing organization and network analytics, and creating or reviewing deferrals. |
| **Admin** | This account has platform-wide administrator permissions. In **Admin Control**, use **Dashboard Analytics**, **Hospitals & Blood Banks**, **Medical Deferral Rules**, **Donor Verification Queue**, and **Audit Trail**. Try verifying **Demo Donor Pending Review**. The role can also manage requests, donations, inventory, and camps across organizations. |
| **Platform Admin** | Uses the same permissions and screens as **Admin**. Try approving **LifeFlow Demo Clinic (Pending)** under **Hospitals & Blood Banks**, managing donor deferrals, or checking stock across organizations. The API provides the network inventory summary and administrative request review. |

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
