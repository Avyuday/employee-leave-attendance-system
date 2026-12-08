# ER diagram - Employee Leave and Attendance Administration System

Paste the Mermaid block into https://mermaid.live (or view this file on GitHub, which renders it)
and export a PNG for **Section 4 / Screenshot 8** of the report.
You can also create one from the real database: **MySQL Workbench -> Database -> Reverse Engineer...**
(select `leave_attendance_db`) - this gives the classic crow's-foot diagram with FK lines.

```mermaid
erDiagram
    DEPARTMENTS ||--o{ EMPLOYEES : "has many"
    EMPLOYEES ||--o{ LEAVE_REQUESTS : "submits"
    LEAVE_TYPES ||--o{ LEAVE_REQUESTS : "classifies"
    EMPLOYEES ||--o{ ATTENDANCE : "has daily"

    DEPARTMENTS {
        bigint id PK
        varchar department_code UK "NOT NULL"
        varchar department_name "NOT NULL"
        varchar location "NOT NULL"
        tinyint active "NOT NULL"
    }
    EMPLOYEES {
        bigint id PK
        varchar employee_code UK "NOT NULL"
        varchar first_name "NOT NULL"
        varchar last_name "NOT NULL"
        varchar email UK "NOT NULL"
        varchar phone "optional"
        varchar designation "NOT NULL"
        date joining_date "NOT NULL"
        bigint department_id FK "NOT NULL"
        varchar status "ACTIVE or INACTIVE"
    }
    LEAVE_TYPES {
        bigint id PK
        varchar leave_code UK "NOT NULL"
        varchar leave_name "NOT NULL"
        decimal annual_quota "DECIMAL(5,1)"
        varchar description "optional"
        tinyint active "NOT NULL"
    }
    LEAVE_REQUESTS {
        bigint id PK
        bigint employee_id FK "NOT NULL"
        bigint leave_type_id FK "NOT NULL"
        date from_date "NOT NULL"
        date to_date "NOT NULL"
        decimal total_days "DECIMAL(5,1)"
        varchar reason "NOT NULL"
        varchar status "PENDING APPROVED REJECTED CANCELLED"
        varchar reviewed_by "optional"
        varchar review_remarks "optional"
    }
    ATTENDANCE {
        bigint id PK
        bigint employee_id FK "NOT NULL"
        date attendance_date "UK with employee_id"
        time check_in "optional"
        time check_out "optional"
        varchar attendance_status "NOT NULL"
        varchar remarks "optional"
    }
```

## How to read it (for the report)

| Relationship | Cardinality | Mandatory / optional |
|---|---|---|
| Department -> Employee | one-to-many | Every employee **must** have a department (`department_id NOT NULL`); a department may have **zero** employees (optional on the many side). |
| Employee -> LeaveRequest | one-to-many | Every request **must** belong to one employee; an employee may have zero requests. |
| LeaveType -> LeaveRequest | one-to-many | Every request **must** use one leave type; a leave type may be unused. |
| Employee -> Attendance | one-to-many | One record per employee **per date** (unique key `employee_id + attendance_date`). |

`leave_requests` is the **linking entity**: it connects Employee and LeaveType and carries the business data
(dates, days, status, reviewer).

All foreign keys use `ON DELETE RESTRICT`, so the database itself refuses to delete a parent that still has children
(the service layer checks first and returns a friendly 409 message).
