# MediSlot — Clinic Appointment Booking System

MediSlot is a React and Express application for booking and managing clinic appointments. Patients can browse clinic doctors, choose a date and consultation type, and manage appointments. Authorized clinic staff can update appointment status and doctor availability.

## Features

- Patient registration and login with bcrypt password hashing and JWT sessions
- Doctor directory with availability, 30-minute slots, and 60-second server-side caching (`X-Cache: HIT|MISS`)
- Authenticated appointment booking, duplicate-slot conflict handling (`409`), cancellation, and fee calculation
- Doctor panel with appointment status and availability controls
- Asynchronous Node.js EventEmitter reminder demonstration (logged and recorded in the database; no email/SMS provider)
- Request logging, validation, role authorization, 404 handling, and centralized errors

## Technologies

- Frontend: React, React Router DOM, JavaScript, CSS, Context API, Axios (Create React App)
- Backend: Node.js, Express, MongoDB Atlas, Mongoose, JWT, bcrypt, node-cache, EventEmitter

## Folder structure

```text
MediSlot/
├── frontend-react/       # React application (use this frontend)
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── services/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── services/
├── .env.example
└── README.md
```

The older `frontend/` directory is not used by these instructions.

## Requirements and installation

- Node.js 18 or later and npm
- A MongoDB Atlas cluster (or a MongoDB-compatible URI)

Install dependencies once:

```powershell
cd backend
npm install
cd ..\frontend-react
npm install
```

React is already included in the existing frontend; do not install it separately.

## Environment configuration

From the project root, copy `.env.example` to `.env` and replace the placeholders:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/medislot?retryWrites=true&w=majority
JWT_SECRET=replace-this-with-a-long-random-secret
CLIENT_URL=http://localhost:3000
```

Set `MONGODB_URI` to the connection string shown in Atlas. URL-encode special characters in the database username/password. Never commit `.env` or put database/JWT secrets in frontend variables.

### MongoDB Atlas setup

1. Create a free Atlas cluster and a database user with a strong password.
2. In **Network Access**, allow the IP address of the machine running the backend.
3. In **Database → Connect → Drivers**, copy the Node.js connection string.
4. Replace `<username>`, `<password>`, and `<cluster-url>` in the root `.env`; keep the database name `medislot`.
5. Start the backend. On first connection it seeds four doctors, including one unavailable doctor.

Atlas is not configured in this workspace until a real URI is added to `.env`.

## Run locally

Open two terminals from the project root.

Backend:

```powershell
cd backend
npm start
```

Frontend:

```powershell
cd frontend-react
npm start
```

The React app opens at `http://localhost:3000`; the API listens on `http://localhost:5000`. Configure a different frontend origin in `CLIENT_URL` if needed.

## Doctor accounts

Public registration intentionally creates **patient** accounts only. To grant clinic access, register a user, then use an authorized Atlas database session to assign that account a role and link it to a doctor record:

```javascript
db.users.updateOne(
  { email: "doctor@example.com" },
  { $set: { role: "doctor", doctorProfile: ObjectId("<doctor-document-id>") } }
)
```

Create/administer doctor records only from a trusted admin account. To bootstrap the first admin, update a trusted registered account's `role` to `"admin"` directly in Atlas. Doctors can view and update appointments and availability only for their linked doctor profile.

## API (`/api/v1`)

Private endpoints require `Authorization: Bearer <JWT>`.

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a patient |
| POST | `/auth/login` | Public | Authenticate and return a JWT |
| GET | `/auth/me` | Signed in | Return the current user |
| GET | `/doctors` | Public | List doctors; supports `specialization` and `available` filters; sends `X-Cache` |
| GET | `/doctors/:id` | Public | Get a doctor; sends `X-Cache` |
| POST | `/doctors` | Admin | Create a doctor and invalidate doctor cache |
| PUT | `/doctors/:id` | Admin | Update a doctor and invalidate doctor cache |
| PATCH | `/doctors/:id/availability` | Doctor (linked profile) or admin | Update availability and invalidate cache |
| POST | `/appointments` | Patient signed in | Book a slot; duplicate active slots return `409` |
| GET | `/appointments/my` | Signed in | List the current user's appointments |
| GET | `/appointments/booked-slots?doctorId=…&date=YYYY-MM-DD` | Signed in | List booked slots for a date |
| GET | `/appointments` | Doctor or admin | List clinic appointments (doctor is profile-scoped) |
| PATCH | `/appointments/:id/cancel` | Owner, assigned doctor, or admin | Cancel an appointment and release its slot |
| PATCH | `/appointments/:id/status` | Assigned doctor or admin | Move a booking through its valid statuses |
| GET | `/health` | Public | API and MongoDB connection status |

Clinic slots are `09:00`, `09:30`, `10:00`, `10:30`, `11:00`, `11:30`, `12:00`, and `12:30`. In-person costs the doctor's base fee; video costs 80%, rounded to the nearest rupee.