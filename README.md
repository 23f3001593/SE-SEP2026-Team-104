# Student Risk Identification and Intervention Platform

**Problem Statement 1 · Team 104 – Random 7**

**Team repository:** [SE-SEP2026-Team-104](https://github.com/23f3001593/SE-SEP2026-Team-104)

## Project Overview

A frontend prototype for a Student Risk Identification and Intervention Platform. It provides demo experiences for Students, Teaching Assistants (TAs), and Administrators to view sample student, course, progress, assessment, and support information.

## Features

- Demo login and registration for the supported user roles.
- **Student dashboard:** Profile, courses, assessments, projects, a sample policy quiz, quiz history, FAQs, and programme resources.
- **TA dashboard:** Assigned-student information, filters, and the option to copy selected student email addresses.
- **Admin dashboard:** Student and course information, filters, staff information, and an audit log.
- Help & Support pages with FAQs and links to the Project Guide, Student Handbook, and Project Resources.

> This is a frontend prototype. Displayed scores, progress, risk levels, eligibility values, alerts, and quiz questions are sample data—not official programme results. Copying email addresses does not send emails.

## Technology Stack

- React
- Vite
- JavaScript
- Tailwind CSS
- React Router DOM
- Lucide React
- Browser `localStorage` for limited demo data persistence

## Requirements

- Node.js LTS and npm: [Download Node.js](https://nodejs.org/)
- Git, to clone the repository

Check that Node.js and npm are installed:

```bash
node --version
npm --version
```

## Run the Project Locally

### 1. Clone the repository

```bash
git clone https://github.com/23f3001593/SE-SEP2026-Team-104.git
cd SE-SEP2026-Team-104
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the development server

```bash
npm run dev
```

Open the local URL printed in the terminal. It is usually:

```text
http://localhost:5173
```

## Demo Login Accounts

Choose the matching role on the login page:

| Role | ID | Password |
|---|---|---|
| Student | `ROLL-DEMO-01` | `Student@123` |
| Teaching Assistant | `TA-DEMO-01` | `TA@123` |
| Administrator | `ADMIN-DEMO-01` | `Admin@123` |

These credentials are for demonstration only. IDs are case-insensitive; passwords are case-sensitive.

## Source Code Overview

- `src/main.jsx` — React application entry point.
- `src/App.jsx` — application routes and page selection.
- `src/pages/` — login and registration screens, and the dashboards:
  - `StudentDashboard.jsx`
  - `TADashboard.jsx`
  - `AdminDashboard.jsx`
- `src/data/mockData.js` — sample data used by the dashboards and quiz.

## Known Limitations

- The prototype is not connected to a backend API or database.
- Scores, progress, risk levels, eligibility values, alerts, and quiz questions are sample data. Official risk criteria and some assessment rules require confirmation by the project team.
- Some demo data is stored in the current browser using `localStorage`. It is not shared between users or devices and may be cleared by the browser. Other demo data may reset when the page is refreshed.
- Demo authentication and password handling are implemented in frontend code and are not secure. Do not use real passwords or sensitive personal information.
- The app can copy selected email addresses, but it does not send email.

## Team

**Team 104 – Random 7**
