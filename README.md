# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.


# 🤖 SmartPlanner AI — Intelligent Agency Resource Dashboard

SmartPlanner AI is a premium, data-driven Human Capital Optimization platform designed for modern software agencies. The application features a dark-mode glassmorphic aesthetic built to eliminate bench waste, calculate real-time personnel utilization rates, analyze tech stack gaps, and allocate project engineering hours dynamically using an intelligent matching engine.

📊 **Live Production URL:** [https://smart-resource-planner-frontend.vercel.app/](https://smart-resource-planner-frontend.vercel.app/)  
🐍 **API Backend Codebase:** [https://github.com/Ananda-kumar03/smart-resource-planner-backend](https://github.com/Ananda-kumar03/smart-resource-planner-backend)

---

## 🚀 Core Features

### 🧠 Intelligent Talent Stack Matching
Instantly profiles, ranks, and filters available engineers based on dynamic tech stack overlap and remaining capacity hours.

### 📊 Strategic Bench Segmentation
Divides the agency workforce into three high-visibility data tiers:
* **Idle Bench Pool:** Incurring non-billable bench costs.
* **Optimized Allocations:** Balanced load (≤ 40 hours/week).
* **Critical Overload Risks:** High burnout vulnerability profiles.

### 🛡️ Capacity Guardrails & Burnout Intercepts
Enforces a standard 40-hour weekly ceiling per engineer with native confirmation warning dialogs before resource over-allocation occurs.

### 📝 Active Form Feedback HUD
Shifts form borders to glowing amber accents with localized pulsing badges seamlessly when modifying existing records.

### 🔔 Seamless Micro-Animation Notifications
Complete user behavior tracking powered by fluid, stacked, and promise-driven `sonner` toasts.

### 💾 Data Portability
Compiled reporting engine that structures active project states and metrics into a browser-downloadable `.csv` spreadsheet.

---

## 🛠️ Tech Stack & System Architecture

```text
[Browser Front-End] ──( HTTPS / JWT Interceptor )──> [Render Cloud API Gateway]
        │                                                     │
   (Vite + React 19)                                    (Flask Server)
        │                                                     │
   [Tailwind v4 HUD]                                  [MongoDB Atlas Vault]
```

### 💻 Frontend Layer
* **React 19 (Vite Build Engine)** — High-performance modular architecture leveraging functional states and `useRef` scrolling anchors.
* **Tailwind CSS v4** — Custom-engineered deep space background color systems (`#080810`), conditional gradients, and full-width layout parameters.
* **Sonner** — Modern notification stack coordinator for lifecycle feedback loops.
* **Axios Client** — Secure network agent using header authorization tokens to handle standard operations.

### ⚙️ Backend Infrastructure
* **Python Flask / Gunicorn** — Multithreaded production-ready WSGI web service layer handling routing logic.
* **MongoDB Atlas** — Fully distributed, document-oriented NoSQL database optimizing real-time atomic array operators.
* **PyJWT** — JSON Web Token generation and validation security layers.

---

## 📋 Deployed API Endpoints & Contracts

The frontend communicates securely with the following operational backend endpoints:

| Endpoint | Method | Authentication | Description |
| :--- | :--- | :--- | :--- |
| `/api/auth/signup` | `POST` | Public | Registers a new HR Manager profile. |
| `/api/auth/login` | `POST` | Public | Validates manager credentials and returns a secure JWT. |
| `/api/employees` | `GET` / `POST` | Required (`Bearer Token`) | Retrieves the full talent pool or registers a new engineer profile. |
| `/api/employees/<id>` | `PUT` | Required (`Bearer Token`) | Modifies specific engineering records. |
| `/api/projects` | `GET` / `POST` | Required (`Bearer Token`) | Fetches active pipelines or deploys a new project framework. |
| `/api/allocations` | `POST` | Required (`Bearer Token`) | Books a tracked asset for weekly hours onto a project. |
| `/api/allocations/remove` | `POST` | Required (`Bearer Token`) | Releases an engineer from a project assignment. |
| `/api/exports/csv` | `GET` | Required (`Bearer Token`) | Compiles and streams a downloadable resource forecast document. |

---

## 🛡️ Business Logic & System Guardrails

### 🎨 1. Dynamic Skill Domain Badging
The client analyzes technology inputs dynamically using regular expression tracking to group tech stacks into distinct color-coded semantic badges:
* **Frontend / Design** (`react`, `vue`, `nextjs`, `figma`, `flutter`) → **Cyan Theme**
* **Backend / Core API** (`python`, `node`, `java`, `graphql`, `go`) → **Indigo Theme**
* **DevOps / Cloud Network** (`aws`, `docker`, `kubernetes`, `cloud`) → **Purple Theme**
* **Web3 / Security Layer** (`solidity`, `rust`, `cryptography`) → **Amber Theme**

### 🚧 2. Database-Level Junior Guardrail
The AI Allocation Engine safely stops misallocations before they compromise project health. If a project has complex parameters, the engine verifies skill requirements against seniority tags. Attempting to assign an unassisted junior engineer to a complex matching block flags a `mentorship_required` block, throwing a custom `sonner` error message explaining the structural safety check.

---

## 💻 Local Workspace Configuration

### Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed locally.

### 1. Project Bootstrapping
Clone the repository and spin up dependencies:
```bash
git clone https://github.com/Ananda-kumar03/smart-resource-planner-frontend.git
cd smart-resource-planner-frontend
npm install
```

### 2. Environment Configurations
Create a file named exactly `.env.production` inside the project root folder to route network tasks safely to your production API server:
```text
VITE_API_URL=https://smart-resource-planner-backend.onrender.com
```

### 3. Execution Terminal
Launch the client locally for testing:
```bash
npm run dev
```
The client dashboard will open immediately at: `http://localhost:5173`

---

## 📁 Repository Blueprint

```text
smart-resource-planner-frontend/
├── public/
│   └── favicon.png         # Custom SVG-based browser tab indicator asset
├── src/
│   ├── App.jsx             # Main view router, global states, & wide responsive HUD layout
│   ├── main.jsx            # React root mount injector & global sonner Toaster layer
│   └── index.css           # Core styling layer configuration
├── index.html              # Custom browser title engine metadata configuration
├── vercel.json             # Single Page Application (SPA) route fallback redirect rules
├── package.json            # Application dependencies configuration manifest
└── README.md               # Product operations documentation
```

---

## 👥 Author Credits

Constructed by **Anandakumar** — Engineering Portfolio Production Workspace © 2026. Built with a focus on responsive performance, real-time data accuracy, and user interaction.
