# MoneyTracker Frontend API Reference

**Base URL:** `http://localhost:8080`  
**Swagger UI:** `http://localhost:8080/swagger-ui.html`  
**OpenAPI JSON:** `http://localhost:8080/v3/api-docs`

---

## Authentication & Headers

All endpoints except `/api/auth/register` and `/api/auth/login` require a JWT Bearer token:

```http
Authorization: Bearer <token>
Content-Type: application/json
```

### Enums
- **`TransactionType`**: `"INCOME"` | `"EXPENSE"`
- **`CreditType`**:
  - `"TOPAY"` — Money owed **by you**
  - `"TORECIVE"` — Money owed **to you**

### Standard Error Response
Returned for `400`, `401`, `404`:
```json
{
  "timestamp": "2026-12-09T17:15:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "details": {
    "email": "Invalid email format"
  }
}
```

---

## 1. Auth (`/api/auth`)

### Register
`POST /api/auth/register` *(Public)*

**Request:**
```json
{
  "name": "Alice",
  "email": "alice@example.com",
  "password": "secret123",
  "defaultCurrency": "USD"
}
```
- `name`: required
- `email`: required, valid email
- `password`: required, min 6 characters
- `defaultCurrency`: optional (defaults to `"USD"`)

**Response (`201 Created`):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "tokenType": "Bearer",
  "userId": 1,
  "name": "Alice",
  "email": "alice@example.com",
  "defaultCurrency": "USD"
}
```

### Login
`POST /api/auth/login` *(Public)*

**Request:**
```json
{
  "email": "alice@example.com",
  "password": "secret123"
}
```

**Response (`200 OK`):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "tokenType": "Bearer",
  "userId": 1,
  "name": "Alice",
  "email": "alice@example.com",
  "defaultCurrency": "USD"
}
```

---

## 2. User Profile (`/api/users`)

### Get Current User
`GET /api/users/me`

**Response (`200 OK`):**
```json
{
  "id": 1,
  "name": "Alice",
  "email": "alice@example.com",
  "defaultCurrency": "USD",
  "createdAt": "2026-12-09T17:00:00Z",
  "updatedAt": "2026-12-09T17:00:00Z"
}
```

### Update Current User
`PUT /api/users/me`

**Request:**
```json
{
  "name": "Alice Smith",
  "defaultCurrency": "INR"
}
```

**Response (`200 OK`):** Same as `GET /api/users/me`.

---

## 3. People (`/api/people`)

Used to track people you owe money to or who owe you money.

### Create Person
`POST /api/people`

**Request:**
```json
{
  "person": "Bob"
}
```

**Response (`201 Created`):**
```json
{
  "id": 1,
  "person": "Bob",
  "createdAt": "2026-12-09T17:05:00Z",
  "updatedAt": "2026-12-09T17:05:00Z"
}
```

### List People
`GET /api/people`  
**Response (`200 OK`):** Array of `PersonResponse` objects.

### Get Person by ID
`GET /api/people/{id}`  
**Response (`200 OK`):** `PersonResponse` object.

### Update Person
`PUT /api/people/{id}`  
**Request:** `{"person": "Bob Marley"}`  
**Response (`200 OK`):** Updated `PersonResponse` object.

### Delete Person
`DELETE /api/people/{id}`  
**Response (`204 No Content`)**

---

## 4. Expense Groups (`/api/expense-groups`)

### Create Expense Group
`POST /api/expense-groups`

**Request:**
```json
{
  "groupName": "Food & Dining",
  "colour": "#FF5733"
}
```
- `groupName`: required
- `colour`: optional

**Response (`201 Created`):**
```json
{
  "id": 1,
  "groupName": "Food & Dining",
  "colour": "#FF5733",
  "createdAt": "2026-12-09T17:05:00Z",
  "updatedAt": "2026-12-09T17:05:00Z"
}
```

### List Expense Groups
`GET /api/expense-groups`  
**Response (`200 OK`):** Array of `ExpenseGroupResponse` objects.

### Get Expense Group by ID
`GET /api/expense-groups/{id}`  
**Response (`200 OK`):** `ExpenseGroupResponse` object.

### Update Expense Group
`PUT /api/expense-groups/{id}`  
**Request:** `{"groupName": "Food", "colour": "#33FF57"}`  
**Response (`200 OK`):** Updated `ExpenseGroupResponse` object.

### Delete Expense Group
`DELETE /api/expense-groups/{id}`  
**Response (`204 No Content`)**

---

## 5. Expense Types (`/api/expense-types`)

### Create Expense Type
`POST /api/expense-types`

**Request:**
```json
{
  "tagName": "Groceries"
}
```

**Response (`201 Created`):**
```json
{
  "id": 1,
  "tagName": "Groceries",
  "createdAt": "2026-12-09T17:05:00Z",
  "updatedAt": "2026-12-09T17:05:00Z"
}
```

### List Expense Types
`GET /api/expense-types`  
**Response (`200 OK`):** Array of `ExpenseTypeResponse` objects.

### Get Expense Type by ID
`GET /api/expense-types/{id}`  
**Response (`200 OK`):** `ExpenseTypeResponse` object.

### Update Expense Type
`PUT /api/expense-types/{id}`  
**Request:** `{"tagName": "Supermarket"}`  
**Response (`200 OK`):** Updated `ExpenseTypeResponse` object.

### Delete Expense Type
`DELETE /api/expense-types/{id}`  
**Response (`204 No Content`)**

---

## 6. Transactions (`/api/transactions`)

### Create Transaction
`POST /api/transactions`

**Request:**
```json
{
  "name": "Weekly Groceries",
  "description": "Bought fruits and vegetables",
  "amount": 54.50,
  "transactionType": "EXPENSE",
  "expenseTypeId": 1,
  "expenseGroupId": 1
}
```
- `name`: required
- `description`: optional
- `amount`: required, `> 0`
- `transactionType`: required (`"INCOME"` | `"EXPENSE"`)
- `expenseTypeId`: required
- `expenseGroupId`: required

**Response (`201 Created`):**
```json
{
  "id": 10,
  "name": "Weekly Groceries",
  "description": "Bought fruits and vegetables",
  "amount": 54.50,
  "transactionType": "EXPENSE",
  "expenseTypeId": 1,
  "expenseTypeName": "Groceries",
  "expenseGroupId": 1,
  "expenseGroupName": "Food & Dining",
  "createdAt": "2026-12-09T17:10:00Z",
  "updatedAt": "2026-12-09T17:10:00Z"
}
```

### List Transactions
`GET /api/transactions`  
Optional query param: `?transactionType=INCOME` or `?transactionType=EXPENSE`  
**Response (`200 OK`):** Array of `TransactionResponse` objects.

### Get Transaction by ID
`GET /api/transactions/{id}`  
**Response (`200 OK`):** `TransactionResponse` object.

### Update Transaction
`PUT /api/transactions/{id}`  
**Request:** Same as `POST /api/transactions`  
**Response (`200 OK`):** Updated `TransactionResponse` object.

### Delete Transaction
`DELETE /api/transactions/{id}`  
**Response (`204 No Content`)**

### Get Transaction Summary
`GET /api/transactions/summary`

**Response (`200 OK`):**
```json
{
  "totalIncome": 3000.00,
  "totalExpense": 54.50,
  "netBalance": 2945.50
}
```

---

## 7. Credits (`/api/credits`)

Tracks money **owed by you** (`TOPAY`) and money **owed to you** (`TORECIVE`).

### Create Credit
`POST /api/credits`

**Request:**
```json
{
  "creditType": "TORECIVE",
  "amount": 120.00,
  "description": "Split dinner bill",
  "personId": 1
}
```
- `creditType`: required (`"TOPAY"` | `"TORECIVE"`)
- `amount`: required, `> 0`
- `description`: optional
- `personId`: required

**Response (`201 Created`):**
```json
{
  "id": 5,
  "creditType": "TORECIVE",
  "amount": 120.00,
  "description": "Split dinner bill",
  "settled": false,
  "personId": 1,
  "personName": "Bob",
  "createdAt": "2026-12-09T17:12:00Z",
  "updatedAt": "2026-12-09T17:12:00Z"
}
```

### List Credits
`GET /api/credits`  
Optional query params:
- `?creditType=TOPAY` (or `TORECIVE`)
- `?personId=1`

**Response (`200 OK`):** Array of `CreditResponse` objects.

### Get Credit by ID
`GET /api/credits/{id}`  
**Response (`200 OK`):** `CreditResponse` object.

### Update Credit
`PUT /api/credits/{id}`  
**Request:** Same as `POST /api/credits`  
**Response (`200 OK`):** Updated `CreditResponse` object.

### Settle Credit
`PATCH /api/credits/{id}/settle`  
Marks `settled: true`.  
**Response (`200 OK`):** Updated `CreditResponse` object.

### Delete Credit
`DELETE /api/credits/{id}`  
**Response (`204 No Content`)**

### Get Credit Summary
`GET /api/credits/summary`  
Totals are computed from **unsettled** credits only (`netBalance = totalOwedToYou - totalOwedByYou`).

**Response (`200 OK`):**
```json
{
  "totalOwedByYou": 45.00,
  "totalOwedToYou": 120.00,
  "netBalance": 75.00
}
```
