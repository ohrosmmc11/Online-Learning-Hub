# ⚡ Ohros: Get Your New Skill

Ohros is a premium, Google Drive-powered online learning platform. It is built as a techno-savvy, grid-aligned, dark Single Page Application (SPA) designed to host course playlists, process student checkouts, and manage training programs.

This platform is integrated with details from the official **Ohros Multimedia Company** (Pune, India).

---

## 🚀 Quick Start (Local Server)

Due to CORS restrictions on browser ES6 modules (`type="module"`), you must serve this project via an HTTP server. Run this in your terminal:
```bash
npx http-server -p 8080
```
Open your browser at `http://localhost:8080` to interact with the application.

---

## 🔑 Authentication System & Credentials

The site supports role-based decryption checks to separate students from system administrators.

### 1. Administrator Account
* **Email ID**: `ohrosmmc@gmail.com`
* **Access Code (Password)**: `Admin123`
* **Privileges**: Full access to the **Admin Center** (course builder, course editor, transaction ledgers, active student rosters, and global configurations).
* *Note: When logged in as Admin, the Student Console will direct you to the Admin Center, as students are the ones who watch videos and purchase tracks.*

### 2. Student Account (Default)
* **Email ID**: `student@ohros.com`
* **Access Code (Password)**: `student`
* **Privileges**: Browse syllabus tracks, purchase courses, view payment receipts, access the Google Drive video player playlist, save private study notes, and ask doubts on WhatsApp.
* **Navigation Guards**: Access to the Admin Center is completely hidden. Manually typing `#admin` in the browser bar redirects you to the catalog.

### 3. Custom Student Accounts (Testing)
* Entering **any other email** in the login modal automatically registers and signs you in as a new student with empty enrollment logs so you can test checkout flows.

---

## 📈 Admin Dashboard Features
* **Active Roster Statistics**: Displays unique student registration tallies and course-wise enrollment breakdowns.
* **Student Registry Ledger**: Lists student name, email, purchased syllabus title, date, amount, and payment method used.
* **Unified Sales Database**: New purchases completed by testing student accounts dynamically update the Admin's Roster Registry in real-time.

---

## 🏢 Ohros MMC Corporate Assets & Pages

Integrated data and newly added screens from `www.ohrosmmc.com`:
* **Instructor**: Pre-seeded programs feature **Aishwarya Dorle** (Founder of Ohros MMC) as the lead instructor.
* **Pune Head Office**: Karve Nagar, Pune, Maharashtra, India.
* **Support Line**: +91 9022404300 / +91 7350002073.
* **Official Emails**: `service@ohrosmmc.com` & `info@ohrosmmc.com`.
* **Refund Policy**: All digital training assets and syllabus media sales are final upon delivery. A strict **No-Refund Policy** applies.
* **Agency Services Grid**: Overhauled with direct operations:
  1. *Business Consultancy* (growth strategies, scaling models, advisory)
  2. *Marketing Research* (consumer analytics, competitor mapping)
  3. *Digital Marketing* (advertising funnels, lead generation, branding)
  4. *Enterprise Web Dev & SEO* (high-fidelity portals, Google search ranking setups)
* **About Ohros**: Details official accolades including the Hindustan Pride Award, Udyog Uttkarsha Award (Satara), Sakal Newspaper feature, Saturday Club trust, and film awards (win for "Reincarnation").
* **Contact Us**: Responsive inquiry form and Pune offices directory.
* **Student Console Guard**: Access is restricted exclusively to paid students (those who have purchased at least one course). Guest accounts and students with 0 enrollments are automatically redirected to the catalog to purchase.
* **Course-Specific Live Session**: Google Meet links are optional during course creation. Hybrid courses containing links display a pulsing `🔴 JOIN LIVE SESSION` shortcut directly at the top of the course player playlist.
