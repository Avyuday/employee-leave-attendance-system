# Employee Leave and Attendance Administration System

**Domain:** Human Resources | **Stack:** Angular 17 + Spring Boot 3.3 (Java 17) + MySQL 8

An HR operations application to maintain departments, employees, leave types, leave requests and daily attendance.
HR users review requests (status based - no login or security, as the brief says), record attendance and view
employee-wise monthly summaries.

```
leave-attendance-system/
├── backend/      Spring Boot REST API  (controller -> service -> repository, DTOs, Spring Data JPA)
├── frontend/     Angular 17 app        (standalone components, lazy routes, reactive forms, HttpClient services)
├── database/     schema.sql + data.sql (MySQL 8 / InnoDB, sample rows)
├── postman/      Postman collection    (every endpoint + invalid-input + rule-violation cases, with tests)
├── docs/         ER diagram (Mermaid)
└── README.md
```

---

## 1. Prerequisites

| Tool | Version |
|---|---|
| JDK | 17 or newer |
| Maven | 3.9+ |
| Node.js | 18.19+ or 20.x (Angular 17 requirement) |
| MySQL Server + Workbench | 8.x |
| Postman | any recent version |
| Git | any |

## 2. Run it (4 steps)

### Step 1 - Create the database
Open a terminal in the project root:
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/data.sql
```
(or in MySQL Workbench: *File -> Open SQL Script* -> run `schema.sql`, then `data.sql` with the lightning button.)
Check: `SELECT COUNT(*) FROM employees;` returns 12.

### Step 2 - Start the backend (port 8080)
The DB password is **never stored in the code**; it is read from the `DB_PASSWORD` environment variable
(`DB_USERNAME` defaults to `root`, `DB_HOST` to `localhost`, `DB_PORT` to `3306`, `DB_NAME` to `leave_attendance_db`).

| OS | Set the variable (same terminal window you will run Maven in) |
|---|---|
| Windows PowerShell | `$env:DB_PASSWORD="your-mysql-password"` |
| Windows cmd | `set DB_PASSWORD=your-mysql-password` |
| macOS / Linux | `export DB_PASSWORD='your-mysql-password'` |

```bash
cd backend
mvn spring-boot:run
```
Test it: open <http://localhost:8080/api/departments> - you should see JSON.

### Step 3 - Start the frontend (port 4200)
```bash
cd frontend
npm install
npm start          # = ng serve   ->  http://localhost:4200
```
Production build check: `npm run build` (output in `frontend/dist/`).

### Step 4 - Import the Postman collection
Postman -> **Import** -> `postman/leave-attendance-api.postman_collection.json`.
Click the collection -> **Run** -> run all folders in order (it creates its own test data and cleans it up).
Requests named **INVALID INPUT** and **RULE** are *expected* to be rejected; their tests assert the 400 / 404 / 409 / 422 codes.

---

## 3. REST API

| Resource | Endpoints |
|---|---|
| Departments | `GET /api/departments?q=&active=` · `GET /{id}` · `POST` · `PUT /{id}` · `DELETE /{id}` |
| Employees | `GET /api/employees?q=&departmentId=&status=` · `GET /{id}` · `GET /{id}/leave-balance?year=` · `POST` · `PUT /{id}` · `DELETE /{id}` |
| Leave types | `GET /api/leave-types?q=&active=` · `GET /{id}` · `POST` · `PUT /{id}` · `DELETE /{id}` |
| Leave requests | `GET /api/leave-requests?employeeId=&leaveTypeId=&status=` · `GET /{id}` · `POST` · `PUT /{id}` (edit while PENDING) · `PUT /{id}/status` (approve / reject / cancel) · `DELETE /{id}` |
| Attendance | `GET /api/attendance?employeeId=&date=yyyy-MM-dd&month=yyyy-MM` · `GET /{id}` · `POST` · `PUT /{id}` · `DELETE /{id}` |
| Reports | `GET /api/reports/dashboard` · `GET /api/reports/monthly?year=&month=&employeeId=&departmentId=` |

**One error shape for everything:**
```json
{ "timestamp": "2026-12-07T10:15:30", "status": 422, "error": "Unprocessable Entity",
  "message": "Insufficient Annual Leave balance for 2027: quota 18, already booked 17, remaining 1, requested 2",
  "path": "/api/leave-requests", "fieldErrors": { "toDate": "Insufficient Annual Leave balance ..." } }
```
| Code | Meaning here |
|---|---|
| 400 | Bean-validation failure (`fieldErrors` has one message per field) or malformed JSON / bad parameter |
| 404 | Record not found |
| 409 | Duplicate code/email, overlapping leave, duplicate attendance for employee + date, delete blocked by dependants |
| 422 | Business-rule violation (balance exceeded, bad date range, illegal status change, inactive parent ...) |

## 4. Business rules (all in the service layer)

| Area | Rule | Code |
|---|---|---|
| Department | Code is unique | 409 |
| Department | Cannot be deleted while it has employees -> deactivate instead | 409 |
| Department | Cannot be deactivated while it still has ACTIVE employees | 422 |
| Employee | Code and email unique; department must exist and be active; joining date not in the future | 409 / 422 / 400 |
| Employee | Cannot be deleted if they have leave or attendance history -> set INACTIVE | 409 |
| Employee | Cannot be set INACTIVE while they have PENDING leave requests | 422 |
| Leave type | Code unique; cannot be deleted once used by a request -> deactivate | 409 |
| Leave request | Employee ACTIVE, leave type active, `toDate >= fromDate`, not before joining date, inside one calendar year, at least one working day (Mon-Fri) | 422 |
| Leave request | **Overlap check** - blocks a second PENDING/APPROVED request on any shared date (duplicate active link) | 409 |
| Leave request | **Capacity check** - used + pending + requested working days must not exceed the leave type's annual quota | 422 |
| Leave request | Status flow: PENDING -> APPROVED / REJECTED / CANCELLED; APPROVED -> CANCELLED; REJECTED and CANCELLED are final | 422 |
| Leave request | Approve/reject needs a reviewer name; reject needs remarks; approval re-runs the overlap and capacity checks | 422 |
| Leave request | Only PENDING requests can be edited; APPROVED requests cannot be deleted (cancel them) | 422 |
| Attendance | One record per employee per date | 409 |
| Attendance | Employee ACTIVE, date not before joining date and not in the future | 422 / 400 |
| Attendance | Check-out needs a check-in and must be later; PRESENT / HALF_DAY / WORK_FROM_HOME need a check-in; ABSENT / ON_LEAVE have no times | 422 |
| Attendance | ON_LEAVE only on a day covered by an APPROVED request, and such a day cannot be marked PRESENT | 422 |

## 5. Rubric mapping (where to point the examiner)

| # | Rubric item | Marks | Where it is implemented |
|---|---|---|---|
| 1 | All five entities with full CRUD | 10 | **Backend:** `entity/` (Department, Employee, LeaveType, LeaveRequest, Attendance), `repository/`, `service/`, `controller/` - GET list, GET by id, POST, PUT, DELETE for every one. **Frontend:** `features/departments`, `employees`, `leave-types`, `leave-requests`, `attendance` (list + search/filter, create form, edit form, detail page, delete / deactivate with confirm dialog). **DB:** `database/schema.sql` (5 tables, PK/FK, unique, NOT NULL, DECIMAL/DATE/TIME). |
| 2 | Form-level validation | 5 | **Frontend:** reactive forms with `Validators` (required, length, pattern, email, min/max) plus custom `notFutureDate`, `dateOnOrAfter`, `timeAfter` in `core/utils/validators.ts`; messages shown by `shared/field-error.component.ts`. **Backend:** Bean Validation annotations in `dto/*Dto.java` with a message per field; `GlobalExceptionHandler` returns them in `fieldErrors`, and `applyServerErrors()` (`core/utils/form-utils.ts`) shows them under the matching input. |
| 3 | Angular-to-backend integration | 5 | Typed `HttpClient` services: `core/services/crud.service.ts` + `api.services.ts`; base URL in `environments/environment.ts`; **error interceptor** `core/interceptors/error.interceptor.ts` registered in `app.config.ts` (`withInterceptors`); data is persisted in MySQL via Spring Data JPA. |
| 4 | Routing used | 5 | `app.routes.ts` - every feature is **lazy loaded** (`loadChildren` / `loadComponent`); feature route files `features/*/*.routes.ts`; **route-parameter pages** `/departments/:id`, `/employees/:id`, `/leave-types/:id`, `/leave-requests/:id`, plus `/…/:id/edit`; 404 wildcard route. |
| 5 | Additional feature (not in the brief) | 5 | **Google Maps embed** (keyless) on the department detail page - `shared/map-embed.component.ts`, shown at `/departments/:id`. Bonus: dashboard bar charts and **CSV export** of the monthly attendance summary (`features/attendance/monthly-view.component.ts`). |

## 6. Screenshots for the report (Section 7 of the brief)

Use the seeded data so every screen has content. Capture the whole browser window (URL bar visible).

| # | What to capture | How |
|---|---|---|
| 1 | Project setup | VS Code / IntelliJ explorer showing `backend/` (`pom.xml`, `application.properties`, packages) and `frontend/` (`angular.json`, `src/app/features`). Two screenshots side by side are fine. |
| 2 | Home / dashboard | <http://localhost:4200/dashboard> with the navigation bar and the cards and charts visible |
| 3 | Create | `/departments/new` (or `/employees/new`) with valid data filled in -> **Save** -> then the list showing the new row. For stronger evidence also capture one validation error (blank form submitted). |
| 4 | Read / list | `/employees` with a search term typed (e.g. `priya`) + the detail page `/employees/3`. Also `/departments/1` shows the Google Map. |
| 5 | Update | `/employees/3/edit` -> change the designation -> save -> list/detail showing the new value (refresh the page to prove persistence) |
| 6 | Delete / status | Click **Deactivate** on a department / employee (status badge changes), and **Delete** on a record with no dependants; also show the 409 toast when deleting a department that has employees |
| 7 | API / backend | Postman: one `GET`, `POST`, `PUT`, `DELETE` request each with the JSON response and status code (e.g. from folder *1 Departments* and *7 clean-up*). Add the Collection Runner result screen showing all tests passed. |
| 8 | Database | MySQL Workbench: `SELECT * FROM employees;` etc. showing rows, plus the **ER diagram** (Database -> Reverse Engineer, or `docs/ER-diagram.md`) proving the foreign keys |

## 7. Testing and results (Section 9 of the brief)

Run these in the UI (and with Postman) and write **Pass/Fail** in your report.

| Scenario | Steps / input | Expected result |
|---|---|---|
| Create department and employee; verify association | Create department `QA` then employee `E013` in it. Open `/departments/<id>` | Employee appears in that department's list and the employee count is 1 |
| Submit a leave request and update its status | `/leave-requests/new` -> employee Priya Nair, Casual Leave, 2026-12-28 to 2026-12-29 -> submit. Open it -> enter reviewer name -> **Approve** | Status PENDING then APPROVED; reviewer name saved; balance on `/employees/3` shows the days as used |
| Overlapping leave dates | Same employee again, Casual Leave, 2026-12-29 to 2026-12-30 | **409** toast: "Dates overlap with APPROVED request #..."; nothing saved |
| Balance exceeded (capacity) | Priya Nair, Casual Leave (quota 8), 2027-01-04 to 2027-01-29 (20 working days) | **422** "Insufficient Casual Leave balance ..." |
| Duplicate attendance | `/attendance/new` -> Rohan Mehta, 2026-12-03 (a record already exists) | **409** message under the Date field |
| Monthly attendance and leave history | `/attendance/monthly` -> choose 2026-11 -> select an employee | Summary row + daily records; **Export CSV** downloads a file. `/employees/<id>` shows leave history |
| Create / read | Create one valid record and open its list / detail | Record persists and is displayed |
| Update | Edit an existing record | Updated value persists after refresh |
| Delete / status | Delete a record without dependants, or deactivate one | Record removed / status changes |
| Invalid input | Submit a form with blank, malformed or out-of-range data | Field-level validation errors; no invalid row saved |
| Business rule | Any rule from section 4 | Operation rejected with the documented status code |

## 8. Push to GitHub

```bash
cd leave-attendance-system
git init
git add .
git status          # check that node_modules/, target/ and any file with passwords are NOT listed
git commit -m "Employee Leave and Attendance Administration System"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```
Create the empty repository on GitHub first (no README). No password is stored in the repository - it comes from `DB_PASSWORD`.

## 9. Troubleshooting

| Problem | Fix |
|---|---|
| `Access denied for user 'root'` | `DB_PASSWORD` is not set in the **same terminal** that runs `mvn spring-boot:run`, or is wrong |
| `Unknown database` / table doesn't exist | Run `database/schema.sql` first (Hibernate is set to `ddl-auto=none`) |
| `Public Key Retrieval is not allowed` | Already handled in the JDBC URL (`allowPublicKeyRetrieval=true`) |
| Angular shows "Cannot reach the server" | Backend not running, or not on port 8080 - change `frontend/src/environments/environment.ts` |
| CORS error in the browser console | Frontend must run on `http://localhost:4200`, or change `app.cors.allowed-origins` in `application.properties` |
| Port 8080 or 4200 in use | `server.port=8081` in `application.properties` / `ng serve --port 4300` (update the CORS origin and `apiUrl`) |
| `npm install` fails on Node version | Use Node 18.19+ or 20.x |
| Dashboard "Present today" shows 0 | The sample attendance ends on 2026-12-07; add today's attendance from `/attendance/new` |

## 10. Notes

* Working days for leave are Monday-Friday; weekends are not charged against quota. A request cannot span two calendar years.
* The sample data is dated around November-December 2026: attendance runs from 2026-11-02 to 2026-12-07, and the leave requests are spread across 2026 so every status (PENDING, APPROVED, REJECTED, CANCELLED) is represented.
* Out of scope by design (as in the brief): payroll, biometric integration, statutory compliance, authentication and security.
