# SplitEasy — Shared Expense & Settlement Tracker (MERN Stack)

SplitEasy is a full-stack **MERN** (MongoDB, Express.js, React, Node.js) web application for managing shared household, flat, or trip expenses, splitting bills fairly in Indian Rupees (`₹`), and tracking who owes whom with MongoDB persistence.

---

## Features

### Core Functionality (Week 1 + Week 2)
- **Group & People Management**: Create/rename a group, add 2–6 members with duplicate-name validation, and delete members (automatically removing associated expenses from MongoDB).
- **Expense Tracking (CRUD)**: Add, view (sorted newest-first by default, with newest/oldest toggle), **edit** (`PUT /api/expenses/:id`), and delete expenses persisted in MongoDB.
- **Exact Balance Calculation**: Calculates total group spending, average share per person, and each member's net balance (`You are owed`, `You owe`, or `Settled`) using integer-paise arithmetic.
- **Database Persistence**: All people, expenses, group name, and settlement payments persist in MongoDB across page refreshes.

### Additional SplitEasy Features
- **Multi-Contributor Expenses**: Record expenses paid by multiple members with live remaining/excess contribution validation.
- **Equal & Custom Participant Splits**: Split an expense equally across all members or only among selected participants.
- **Categories & Dates**: Categorize expenses (`Rent`, `Electricity`, `Water`, `Groceries`, `Internet`, `Maintenance`, `Transportation`, `Entertainment`, `Other`) with formatted dates.
- **Settlement Engine & Payment Tracking**: Greedy pairwise settlement suggestions ("Who Owes Whom"), full (`Mark Paid`) and partial (`Partial Pay`) settlement recording, and chronological settlement history.
- **Responsive Design & Error Handling**: Desktop tables + mobile cards, loading indicators, backend error retry screens, and duplicate-submission protection.

---

## Tech Stack

- **Frontend (`client/`)**: React 19, Vite, Lucide React Icons, Vanilla CSS
- **Backend (`server/`)**: Node.js, Express.js, Mongoose, CORS, dotenv
- **Database**: MongoDB Atlas (or local MongoDB for development)

---

## Project Structure

```text
splitease-jaswanth/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── BalanceCard.jsx
│   │   │   ├── BalanceSection.jsx
│   │   │   ├── CategoryBadge.jsx
│   │   │   ├── DashboardHeader.jsx
│   │   │   ├── ExpenseCard.jsx
│   │   │   ├── ExpenseForm.jsx
│   │   │   ├── ExpenseList.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── GroupSection.jsx
│   │   │   ├── MemberCard.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── RecentActivity.jsx
│   │   │   ├── SettingsSection.jsx
│   │   │   ├── SettlementSection.jsx
│   │   │   └── SummaryCards.jsx
│   │   ├── utils/
│   │   │   ├── api.js
│   │   │   ├── calculations.js
│   │   │   ├── calculations.test.js
│   │   │   ├── constants.js
│   │   │   ├── currency.js
│   │   │   └── settlement.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── expenseController.js
│   │   ├── groupController.js
│   │   └── personController.js
│   ├── middleware/
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── Expense.js
│   │   ├── GroupState.js
│   │   └── Person.js
│   ├── routes/
│   │   ├── expenseRoutes.js
│   │   ├── groupRoutes.js
│   │   └── personRoutes.js
│   ├── tests/
│   │   └── api.test.js
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── server.js
├── .gitignore
├── package.json
└── README.md
```

---

## MongoDB Atlas & Environment Setup

1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. In **Database Access**, create a database user with read/write permissions.
3. In **Network Access**, allow your IP address (or `0.0.0.0/0` for development).
4. Copy your connection string (`mongodb+srv://<username>:<password>@...`).
5. Create `server/.env` from `server/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.example.mongodb.net/spliteasy?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
```

6. Create `client/.env` from `client/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000
```

> **Note:** Never commit `.env` files. Both `.gitignore` files exclude `.env`.

---

## Installation & Running Locally

### 1. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```
Or from the project root:
```bash
npm run install:all
```

### 2. Start the Backend Server
```bash
cd server
npm run dev
```
The Express server connects to MongoDB first and listens on `http://localhost:5000`.

### 3. Start the Frontend Client
In a second terminal:
```bash
cd client
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173`).

---

## API Reference

### People Routes
| Method | Endpoint | Description | Success Status |
|---|---|---|---|
| `GET` | `/api/people` | List all people in MongoDB | `200` |
| `POST` | `/api/people` | Add a new person (rejects empty/duplicate names) | `201` |
| `DELETE` | `/api/people/:id` | Delete a person and their associated expenses | `200` |

### Expense Routes
| Method | Endpoint | Description | Success Status |
|---|---|---|---|
| `GET` | `/api/expenses` | List all expenses (newest first, populated `paidBy`) | `200` |
| `POST` | `/api/expenses` | Create a new expense | `201` |
| `PUT` | `/api/expenses/:id` | Edit an existing expense (`description`, `amount`, `paidBy`, etc.) | `200` |
| `DELETE` | `/api/expenses/:id` | Delete an expense | `200` |

### Group & Health Routes
- `GET /api/health` — Server health check (`200`)
- `GET /api/group` / `PUT /api/group` — Get or update persisted group name & settlements
- `POST /api/group/settlements` — Record a settlement payment in MongoDB (`201`)
- `DELETE /api/group/expenses` — Clear all expenses & settlements (`200`)
- `POST /api/group/reset` — Reset group, people, expenses, and settlements (`200`)

### Example Request Bodies

**Add Person (`POST /api/people`)**
```json
{
  "name": "Aman"
}
```

**Add Expense (`POST /api/expenses`)**
```json
{
  "description": "Dinner",
  "amount": 900,
  "paidBy": "<PERSON_OBJECT_ID>"
}
```

**Edit Expense (`PUT /api/expenses/:id`)**
```json
{
  "description": "Team Dinner",
  "amount": 1200,
  "paidBy": "<PERSON_OBJECT_ID>"
}
```

Error responses return `400` for validation/ID format errors, `404` when a person or expense ID does not exist, and `500` for unexpected server errors in JSON format (`{ "message": "..." }`).

---

## Running Tests

### Backend API Tests (All 7 Required Routes + Edge Cases)
```bash
cd server
npm test
```

### Frontend Calculation Unit Tests
```bash
cd client
npm test
```

### Frontend Lint & Production Build
```bash
cd client
npm run lint
npm run build
```
