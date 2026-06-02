# Enterprise Employee Management System (EMS)

An enterprise-level Employee Management System designed using modern web technologies to handle human resources, attendance verification, payroll runs, performance KPIs, candidate onboarding, and project allocation.

This project is a high-fidelity client-side Single Page Application (SPA) designed to demonstrate corporate operation workflows. It runs immediately in the browser via a local development server (Vite) and stores data persistently using `localStorage`.

---

## ⚡ Key Features

1.  **Role-Based Security Dashboards**
    *   **Admin Panel**: Global workforce control, branch configurations, database backup exports, and security threat logs.
    *   **HR Portal**: Recruitment tracking, onboarding workflows, attendance logging, and leave management.
    *   **Manager Dashboard**: Task allocations, project setups, team KPI rating assessments, and leave approvals.
    *   **Employee Self-Service**: Check-in/out terminal, leave requests, task updates, personal profile editing, and payslip downloads.
2.  **Biometric Attendance Verification**
    *   Simulated fingerprint scanning with pulse indicators and scanline animations.
    *   Automatic shift duration calculation and check-in time validation (marks entries after 09:00 AM as `Late`).
    *   Network client IP logging for audit security.
3.  **Real-Time Analytics & SVG Reporting**
    *   Animated SVG Bar charts tracking department salary expenses.
    *   Animated SVG Line graphs showing daily attendance rate trends.
    *   Animated SVG Donut charts grouping employee performance review spreads.
4.  **Automatic Payroll & Direct Deposits**
    *   Deducts standard income taxes, medical insurance, and pension contributions.
    *   Incorporates basic monthly rates, overtime bonuses (derived from hours worked), and incentives.
    *   Generates premium printable payslips.
5.  **Recruitment Pipeline & Onboarding Files**
    *   Creates job openings and tracks candidates from application to interview scheduling.
    *   Automates candidate onboarding by generating employee IDs, contract setups, and resource allocation files.
6.  **Interactive Kanban Task Boards**
    *   Allocates priority-based tasks under specific projects.
    *   Allows dragging/updating tasks between To-Do, In-Progress, and Completed.
    *   Generates system notifications for delayed tasks.

---

## 🚀 How to Run the Project

1.  **Navigate to the workspace folder**:
    ```bash
    cd "c:/SUMMER PROJECTS/employe management"
    ```
2.  **Install dependencies** (Vite Dev Server):
    ```bash
    npm install
    ```
3.  **Start the local web server**:
    ```bash
    npm run dev
    ```
4.  **Open the local server in your browser**:
    Navigate to [http://localhost:5173/](http://localhost:5173/)
5.  **Simulate different roles**:
    Use the floating **Switch Role Preview** dropdown banner at the top of the page to swap dashboards between **Admin**, **HR**, **Manager**, and **Employee** modes instantly.

---

## 🗺️ System Workflow Diagrams

Below are the detailed workflow diagrams for the enterprise modules, showing user pathways and backend validations:

### 1. User Authentication Workflow
```mermaid
graph TD
    A[Start] --> B[Open Employee Management System]
    B --> C[Enter Username / Email & Password]
    C --> D{Validate Credentials}
    D -- Invalid User --> E[Show Error Message]
    E --> C
    D -- Valid User --> F[Check User Role]
    F -- Admin --> G[Open Admin Dashboard]
    F -- HR --> H[Open HR Dashboard]
    F -- Manager --> I[Open Manager Dashboard]
    F -- Employee --> J[Open Employee Dashboard]
    G & H & I & J --> K[Access System Features]
    K --> L[Logout Session]
    L --> M[End]
```

### 2. Employee Registration & Onboarding Workflow
```mermaid
graph TD
    A[Start] --> B[Admin/HR opens Registration Form]
    B --> C[Input Employee Details Name, Title, Salary, Role]
    C --> D[Upload Contract Documents]
    D --> E{Validate Information}
    E -- Invalid Data --> F[Show Validation Errors]
    F --> C
    E -- Valid Data --> G[Save Employee Record to Database]
    G --> H[Generate Custom Employee ID EMP-XXX]
    H --> I[Send Welcome Email with Credentials]
    I --> J[Activate Account Status]
    J --> K[End]
```

### 3. Biometric Attendance Workflow
```mermaid
graph TD
    A[Start] --> B[Employee requests Check-In]
    B --> C[Open Biometric Verification Modal]
    C --> D[Tap Fingerprint Scanner]
    D --> E{Verify Fingerprint Match}
    E -- No Match --> F[Access Denied / Retry Scan]
    F --> D
    E -- Matched --> G[Capture IP Address & Clock Time]
    G --> H{Punch Time > 09:00 AM}
    H -- Yes --> I[Mark Attendance Status: Late]
    H -- No --> J[Mark Attendance Status: On-Time]
    I & J --> K[Save Attendance Log to Database]
    K --> L[Start Real-Time Shift Timer Ticker]
    L --> M[Employee requests Check-Out]
    M --> N[Capture Exit Time & Calculate Work Hours]
    N --> O[Sync Database & Update metrics]
    O --> P[End]
```

### 4. Leave Request Application Workflow
```mermaid
graph TD
    A[Start] --> B[Employee selects Request Time Off]
    B --> C[Input Leave Type Annual, Sick, Casual & Dates]
    C --> D[Submit Application Form]
    D --> E[Manager/HR receives Notification]
    E --> F{Evaluate Leave Balance}
    F -- Balance < Days --> G[Auto Reject Request]
    F -- Balance >= Days --> H[Display Comments Form for Approver]
    H --> I{Approver Decision}
    I -- Rejected --> J[Update Request: Rejected & Send Notification]
    I -- Approved --> K[Deduct requested days from Balance]
    K --> L[Update Request: Approved & Send Notification]
    G & J & L --> M[End]
```

### 5. Monthly Payroll Management Workflow
```mermaid
graph TD
    A[Start] --> B[Collect Month Attendance Data & Overtime Hours]
    B --> C[Calculate Base Monthly Salary Annual Salary / 12]
    C --> D[Add Overtime Pay Overtime Hours * $45/hr]
    D --> E[Add Performance Bonuses / Incentives]
    E --> F[Calculate Deductions Tax 20%, Med 4%, Pension 3%]
    F --> G[Generate Net Take-Home Pay Ledger]
    G --> H[Create Payroll Record in Ledger]
    H --> I[Direct Bank Transfer Settlement]
    I --> J[Publish Payslip & Alert Employee]
    J --> K[Employee views/downloads printable PDF Payslip]
    K --> L[End]
```

### 6. Project Allocation & Kanban Task Board Workflow
```mermaid
graph TD
    A[Start] --> B[Manager initializes Project Code & Budget]
    B --> C[Create Task Card & Set Assignee, Priority, Deadline]
    C --> D[System sends Notification to Assigned Employee]
    D --> E[Task placed in To-Do Kanban column]
    E --> F[Employee shifts status to In-Progress]
    F --> G{Current Date > Deadline}
    G -- Yes & status != Completed --> H[Trigger Overdue Alert System Warning]
    G -- No / Completed --> I{Employee marks Completed}
    I -- Yes --> J[Notify Manager & Move to Completed Column]
    H & J --> K[End]
```

### 7. Performance Reviews Workflow
```mermaid
graph TD
    A[Start] --> B[Manager opens Assessment Panel]
    B --> C[Evaluate KPIs Quality, Delivery, Teamwork out of 100]
    C --> D[Calculate Average Star Rating out of 5.0]
    D --> E[Write Development Plan Remarks]
    E --> F{Finalized Star Rating < 3.0}
    F -- Yes --> G[Trigger Performance Improvement Plan PIP Alert]
    F -- No --> H[Log Assessment & Publish to Employee]
    G & H --> I[End]
```

### 8. System Backup & Security Audit Workflow
```mermaid
graph TD
    A[Start] --> B[System triggers Auto-Backup / Admin starts Manual Backup]
    B --> C[Compile JSON database payload]
    C --> D[Verify SHA-256 data hash encryption]
    D --> E[Initiate client file download]
    E --> F[Add Success Entry to Security console logs]
    F --> G{Security threat telemetry scan}
    G -- Threat Triggered --> H[Insert Warning Log & Alert Admin via Notification]
    G -- No Threat --> I[Continue background monitoring]
    H & I --> J[End]
```
