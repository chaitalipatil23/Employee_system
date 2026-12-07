# PeopleDesk — Employee Directory

Full-stack employee directory built with React, Express, Node.js and MongoDB Atlas.

## Features
- Dashboard counts: total, active and inactive employees
- Add, view, edit, deactivate/reactivate and delete employees
- Search by employee name or email
- Filter by department and active status
- Server-side pagination
- Email validation and unique email constraint
- Departments are loaded from the backend and seeded automatically

## Requirements
- Node.js 18+
- MongoDB Atlas account
- npm

## 1. MongoDB Atlas setup
1. Create a free cluster at https://www.mongodb.com/atlas.
2. Create a database user and password.
3. Under **Network Access**, add your current IP address.
4. Select **Connect > Drivers**, copy the connection string and replace `<password>`.
5. Use the database name `employee_directory` in the URL.

## 2. Backend
```bash
cd backend
npm install
```
Copy `.env.example` to `.env`, then paste your Atlas connection string into `MONGO_URI`.
```bash
npm run dev
```
API: http://localhost:5000

## 3. Frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

## API endpoints
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/employees` | List, search, filter and paginate |
| GET | `/api/employees/:id` | Get one employee |
| POST | `/api/employees` | Create employee |
| PUT | `/api/employees/:id` | Update employee |
| PATCH | `/api/employees/:id/status` | Activate/deactivate |
| DELETE | `/api/employees/:id` | Delete employee |
| GET | `/api/departments` | List departments |

List query parameters: `search`, `department`, `status` (`active`/`inactive`), `page`, `limit`.

## Important
- Departments are seeded automatically when `/api/departments` is requested.
- Never commit `.env` or database credentials.
- For a quick local demo, use sample employees you create through the UI.
