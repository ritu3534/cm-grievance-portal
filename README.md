# CM Grievance & Complaint Management Dashboard
### Government of National Capital Territory of Delhi

> 🏛️ A production-ready Minimum Viable Product for end-to-end citizen grievance management — built for the Chief Minister's Office, NCT of Delhi.

![Dashboard Preview](docs/preview.png)

---

## 🎯 Problem Statement

Design and develop a Chief Minister's Grievance & Complaint Management Dashboard that enables the Office of the Chief Minister to intake, route, track, analyze, and resolve citizen grievances across all 11 districts of Delhi — with full transparency and accountability.

---

## 🚀 Hero Feature: Real-Time Command Center with AI-Powered Insights

The **Command Center** serves as the CM's single-pane-of-glass for Delhi's civic health:

- **Live KPI counters** with animated transitions — total, resolved, pending, escalated, today's intake, avg resolution time
- **Live activity feed** with real-time simulation of incoming grievances, assignments, and resolutions
- **AI-Powered Insights Engine** that automatically detects:
  - Complaint hotspot districts requiring task force deployment
  - Departments with lowest SLA compliance needing intervention
  - Category-wise systemic patterns (e.g., Roads/Water dominating complaints)
  - Month-on-month resolution trend shifts
- **Auto-Escalation Matrix** with 4-tier escalation (Nodal Officer → HOD → Secretary → CM Office)
- **Interactive Delhi District Heatmap** — click any district to drill down into zone-specific complaint data

---

## ✅ MVP Core Capabilities

### 1. 📨 Intake & Routing
- **Multi-step grievance submission form** with real-time validation
- **11 complaint categories** across Roads, Water, Electricity, Sanitation, Health, Education, Transport, Law & Order, Social Welfare, Revenue, and Environment
- **Auto-routing** to appropriate department based on category
- **Priority classification**: Critical (24h SLA), High (48h), Medium (72h), Low (120h)
- **Unique GRV-ID generation** (e.g., `GRV-2026-00042`) for every complaint

### 2. 🔍 Tracking & Assignment
- **Full grievance registry** with search, sort, and multi-filter (status, priority, district, category)
- **Citizen-facing Track Portal** — enter GRV-ID to see real-time timeline
- **Re-assignment modal** — change department, officer, add notes
- **Status update workflow** — Open → In Progress → Resolved → Closed / Escalated
- **Activity timeline** per grievance with full audit trail

### 3. 📊 Analytics & Visualization
- **30-day complaint trend** (switchable: All / Resolved / Pending)
- **Category donut chart** — identify top complaint types at a glance
- **Department horizontal bar chart** — volume per department
- **Monthly resolution rate** — dual-axis (bar + line)
- **Priority distribution** — bar chart
- **Hourly volume** — today's inflow by hour
- **SLA compliance bars** — per-department compliance percentage

### 4. 🔔 Transparency & Communication
- **Citizen Track Portal** — GRV-ID search returns full status timeline
- **SLA deadline tracking** with live countdown per grievance
- **SLA breach alerts** — top banner alerts when grievances breach deadline
- **Notification panel** — all events logged with timestamps
- **Citizen feedback capture** — rating + comment on resolved grievances
- **SMS/Email notification placeholders** at every status transition

### 5. 📈 Reporting & Accountability
- **Department Performance Scorecard** — per-department cards with total, resolved, pending, SLA breach count, avg resolution time, SLA compliance bar
- **Executive Summary Report** — auto-generated tables with KPIs, top districts, department leaderboard
- **Year-on-Year comparison chart**
- **Status distribution donut**
- **CSV Export** — filtered data export for offline analysis
- **Print/PDF Report** — one-click print-optimized executive report
- **AI Insights panel** — 6 auto-generated data-driven recommendations

---

## 🏗️ Architecture

```
CM-Grievance-Dashboard/
├── index.html          # Complete SPA shell — 9 sections, modals, notification panel
├── styles.css          # Design system — tokens, glassmorphism, responsive, print
├── data.js             # Data layer — models, 120-record seed, localStorage CRUD, analytics
├── app.js              # Application controller — navigation, charts, forms, CRUD, export
└── README.md           # Documentation
```

### Tech Stack
| Layer | Technology |
|-------|-----------|
| **Structure** | HTML5 Semantic Elements |
| **Styling** | Vanilla CSS3 (Custom Properties, Grid, Flexbox, Animations) |
| **Logic** | Vanilla JavaScript (ES6+) |
| **Charts** | Chart.js 4.4 (CDN) |
| **Fonts** | Inter + Rajdhani (Google Fonts) |
| **Persistence** | LocalStorage (browser) |
| **Map** | Custom SVG — 11 Delhi districts |

### Design Philosophy
- **Zero dependencies** — no frameworks, no build tools, no npm
- **Glassmorphism cards** with subtle grain overlay and border effects
- **Dark navy theme** (#080d1e) with Delhi saffron (#FF6B35) accents
- **Micro-animations** — counter animations, feed slides, hover effects
- **Fully responsive** — desktop, tablet, and mobile
- **Print-optimized** — clean black-on-white print styles

---

## 📋 Data Model

Each grievance contains:
```javascript
{
  id: "GRV-2026-00042",
  citizen: { name, phone, email, address, aadhaar },
  category: "Roads & Infrastructure",
  district: "East Delhi",
  department: "PWD – Public Works Dept.",
  priority: "High",        // SLA: 48h
  status: "In Progress",   // Open | In Progress | Resolved | Escalated | Closed
  title: "Deep potholes causing vehicle damage on main road",
  description: "...",
  submittedAt: "2026-06-20T10:30:00Z",
  assignedTo: "Officer Kavita Sharma",
  slaDeadline: "2026-06-22T10:30:00Z",
  resolvedAt: null,
  escalationLevel: 0,
  updates: [{ ts, msg, by }],    // Full audit trail
  citizenFeedback: null           // { rating, comment }
}
```

---

## 🗺️ Districts Covered

All 11 revenue districts of NCT of Delhi:
Central Delhi · East Delhi · New Delhi · North Delhi · North East Delhi · North West Delhi · Shahdara · South Delhi · South East Delhi · South West Delhi · West Delhi

---

## 🚀 Getting Started

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/cm-grievance-dashboard.git
cd cm-grievance-dashboard

# Open in browser — no build step needed
start index.html          # Windows
open index.html           # macOS
xdg-open index.html       # Linux
```

**That's it.** No `npm install`, no build tools, no server. Just open the HTML file.

---

## 📸 Screenshots

| Command Center | Delhi District Map | Grievance Registry |
|:-:|:-:|:-:|
| KPI + Trend + Feed | Heatmap + Rankings | Filter + Sort + Actions |

| Submit Grievance | Track Status | Department Scorecard |
|:-:|:-:|:-:|
| 3-step form | Timeline + Updates | SLA compliance cards |

---

## 🔒 Security

- **XSS Prevention** — All user input HTML-escaped before rendering
- **Input Validation** — Multi-step form validation with error messages
- **No external data** — Fully client-side, no API calls to third-party servers
- **Aadhaar privacy** — Only last 4 digits stored, masked display

---

## 📄 License

Built for the National-Level Civic Technology Challenge — Government of Delhi.

---

<p align="center">
  <strong>Built with ❤️ for the citizens of Delhi</strong><br>
  <em>CM's Grievance & Complaint Management Dashboard — NCT of Delhi</em>
</p>
