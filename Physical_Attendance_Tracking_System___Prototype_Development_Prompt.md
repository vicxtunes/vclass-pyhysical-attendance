# Physical Attendance Tracking System – Prototype Development Prompt

## Table of Contents

1. [Project Background](#project-background)
2. [Main Objective](#main-objective)
3. [Authentication](#authentication)
4. [Lecturer Workflow](#lecturer-workflow)
5. [Attendance Session](#attendance-session)
6. [QR Code](#qr-code)
7. [Student Workflow](#student-workflow)
8. [Location Verification](#location-verification)
9. [Important Location Consideration](#important-location-consideration)
10. [Student Attendance Submission](#student-attendance-submission)
11. [Lecturer Verification](#lecturer-verification)
12. [Approve All](#approve-all)
13. [Attendance Statuses](#attendance-statuses)
14. [Attendance Record](#attendance-record)
15. [Attendance Mode](#attendance-mode)
16. [Student Dashboard](#student-dashboard)
17. [Lecturer Dashboard](#lecturer-dashboard)
18. [Admin Workflow](#admin-workflow)
19. [System Configuration](#system-configuration)
20. [Database](#database)
21. [Security Requirements](#security-requirements)
22. [Important Prototype Limitation](#important-prototype-limitation)
23. [UI Requirements](#ui-requirements)
24. [Prototype Demo Scenario](#prototype-demo-scenario)
25. [VClass ID Format & Validation](#vclass-id-format--validation)
26. [Integration & Data Sync](#integration--data-sync)
27. [Future VClass Integration](#future-vclass-integration)
28. [Technology Recommendation](#technology-recommendation)
29. [Viability & Risk Notes](#viability--risk-notes)
30. [Most Important Requirement](#most-important-requirement)

---

# Project Background

We need to build a prototype for a university physical attendance tracking system.

The university already has an online learning system called **VClass**. Students who attend online lectures can currently have their attendance tracked because they click **"Attend Lecture"** in VClass and are redirected to Google Meet.

However, students who physically attend lectures are currently recorded using **Google Forms**. Usually, a class representative shares a Google Form, students submit their names, and the resulting Google Sheet is later given to an administrator for analysis.

This creates several problems:

- Students can submit attendance even when they are not physically present.
- A student can ask a friend to submit attendance for them.
- Attendance data is separated from the main VClass system.
- Administrators have difficulty calculating accurate attendance percentages.
- It is difficult to distinguish between online and physical attendance.
- There is no strong verification that a student was actually in the lecture room.

The purpose of this prototype is to demonstrate a better physical attendance system that could later be integrated into VClass.

---

# Main Objective

Build a prototype where:

1. Students authenticate using their university Google account.
2. Lecturers authenticate using their university Google account.
3. A lecturer starts a physical lecture attendance session.
4. The lecturer selects the module being taught.
5. The lecturer provides the lecture room/location.
6. The system generates a temporary QR code for that attendance session.
7. Physical students scan the QR code.
8. The system verifies the student's identity.
9. The system verifies that the student is physically near the lecture location.
10. The student submits an attendance request.
11. The lecturer sees all students who have submitted attendance.
12. The lecturer can confirm students who are physically present.
13. The lecturer can flag students who are not physically present.
14. Approved attendance is stored with the student's VClass ID.
15. The system keeps a record that the attendance was **physical**, rather than online.

---

# Authentication

Use **Supabase Authentication with Google OAuth**.

### Student Login

Students should see:

**Continue with Google**

After successful login, the system should identify the student's Google account.

For the prototype, the student should then provide:

- Full name
- VClass Student ID

The VClass Student ID is important because the future system will need to reconcile attendance records with the actual VClass database.

The first time a student registers, save their information.

On subsequent visits, the system should recognize the student and should not ask them to enter the same information again unless their profile is incomplete.

### Lecturer Login

Lecturers should also use:

**Continue with Google**

The lecturer profile should contain:

- Name
- Email
- Lecturer ID if required
- Modules they can teach

For the prototype, lecturer permissions can be simplified.

### Authentication Note: Prototype vs. Production

Google OAuth is used in this prototype to **simulate an authenticated login** — it stands in for "a verified university identity," not necessarily the final production mechanism.

- Do not hardcode Google-specific assumptions into the data model. Store `auth_provider` and `provider_user_id` on the profile rather than Google-only fields, so the provider can be swapped without a redesign.
- If adopted, production may instead integrate with whatever identity provider the university actually runs (e.g., Microsoft Entra ID, SAML/OIDC SSO, or a session token issued directly by VClass) rather than a standalone Google login screen.
- The likely long-term target is **SSO from VClass itself**: since students already log into VClass to access online lectures, the ideal end-state is that a student arriving from VClass is already authenticated and never sees a separate login screen. Design the auth layer as a pluggable module so this is a configuration change, not a rebuild.
- Confirm with university IT whether the institution is actually on Google Workspace for Education before assuming Google OAuth is viable for a production rollout.

---

# Lecturer Workflow

The lecturer logs into the system.

They should see a lecturer dashboard.

Example:

**Lecturer Dashboard**

- My Modules
- Start Attendance
- Active Attendance Session
- Attendance History

When starting a physical lecture, the lecturer selects:

### Module

Example:

> System Analysis and Design

### Lecture Room

Example:

> Main Campus – Room 204

### Location

The system should capture the lecturer's current geographical location when the lecturer starts the session.

The lecturer must physically be at the lecture location when starting the attendance session.

---

# Attendance Session

When the lecturer clicks:

**Start Physical Attendance**

the system creates an attendance session.

The session should contain:

- Session ID
- Module ID
- Module name
- Lecturer ID
- Lecturer name
- Lecture room
- Latitude
- Longitude
- Start time
- Session status
- QR code
- Attendance mode = `physical`

The system generates a QR code connected to that specific attendance session.

The QR code should be displayed on the lecturer's screen.

Example:

> **System Analysis and Design**
>
> **Room 204**
>
> Scan the QR code to submit physical attendance.

---

# QR Code

The QR code must NOT simply contain the module name.

It should contain a secure temporary attendance-session identifier.

For example:

`attendance_session_id`

or a secure signed attendance token.

The QR code should only work while the attendance session is active.

The QR code should preferably expire after a configurable period.

Example:

**Attendance session active for 10 minutes.**

This helps reduce the possibility of students taking a screenshot and sharing it later.

---

# Student Workflow

The student opens the prototype.

They select:

**Physical Attendance**

The student scans the QR code displayed by the lecturer.

The system identifies the attendance session.

The system then checks:

1. Is the attendance session active?
2. Is the student authenticated?
3. Is the student registered?
4. Is the student registered for the selected module?
5. Is the student physically near the lecture location?
6. Has the student already submitted attendance for this session?

If all required checks pass, the student can submit attendance.

---

# Location Verification

Location verification is important because students may share the QR code through WhatsApp.

For example:

A student could be at home and receive a screenshot of the QR code from a friend at campus.

The system should therefore check the student's current location.

Use a configurable geographic radius (see [System Configuration](#system-configuration) for the default value and how it's managed).

The system compares:

**Student current location**

against:

**Lecture session location**

If the student is outside the allowed radius:

Show:

> You are outside the allowed attendance area. Please move closer to the lecture location.

Do not allow attendance submission.

The radius should be configurable by the administrator.

**Edge case — location permission denied or unavailable:** If the student's browser blocks or fails to provide geolocation, the student cannot submit attendance. Show a clear message (e.g., *"Location access is required to submit physical attendance. Please enable location permissions and try again."*) rather than allowing a silent bypass.

---

# Important Location Consideration

GPS should NOT be treated as perfect proof of physical presence.

It is only one security layer.

The final confirmation should come from the lecturer.

This is important because GPS can sometimes be inaccurate, especially inside buildings.

---

# Student Attendance Submission

After successful validation, do NOT immediately mark the student as fully present.

Instead, create an attendance request with status:

`pending`

Example:

> Attendance submitted successfully.
>
> Waiting for lecturer confirmation.

This gives the lecturer the opportunity to verify the people physically present.

---

# Lecturer Verification

The lecturer dashboard should display all students who submitted physical attendance.

Example:

| Student | VClass ID | Time | Status |
|---|---|---|---|
| John Doe | VC00123 | 5:31 PM | Pending |
| Mary Nam | VC00124 | 5:32 PM | Pending |
| Peter Okello | VC00125 | 5:33 PM | Pending |

The lecturer can quickly check the room.

The lecturer should have buttons:

**Approve All**

**Approve**

**Flag**

The lecturer can therefore perform a quick physical verification rather than manually entering names into Google Forms.

---

# Approve All

The lecturer should be able to click:

**Approve All Present**

This changes all pending attendance requests to:

`approved`

The lecturer can then flag individual students who are not actually in the room.

Example:

John Doe — Approved

Mary Nam — Approved

Peter Okello — Flagged

This makes the system practical for large classes.

---

# Attendance Statuses

Use the following statuses:

### Pending

Student submitted attendance but lecturer has not confirmed it.

### Approved

Lecturer confirmed that the student was physically present.

### Flagged

Attendance was submitted but the lecturer determined that the student was not physically present or there was an issue.

---

# Attendance Record

This is the canonical field list for `attendance_records` (the [Database](#database) section's table definition mirrors this exactly — do not treat them as two separate schemas):

```text
attendance_id           -- UUID, stable identifier used for idempotent sync
session_id
student_id
vclass_id
student_name
module_id
module_name
lecturer_id
attendance_mode
submitted_at
approved_at
approved_by             -- lecturer_id who approved/flagged
status                  -- pending | approved | flagged
student_latitude
student_longitude
lecture_latitude
lecture_longitude
distance_from_lecture
device_information
created_at
updated_at
sync_status             -- not_synced | synced | sync_failed (unused in prototype; reserved for future VClass sync)
synced_at
sync_error
```

The important field is:

`vclass_id`

because the university will eventually need to reconcile the attendance records with VClass. See [VClass ID Format & Validation](#vclass-id-format--validation) and [Integration & Data Sync](#integration--data-sync) for how this is protected and used.

**Edge case — re-submission after a flag:** If a student is flagged for a session, decide explicitly whether they can re-submit (e.g., if they were flagged in error). For the prototype, treat a flag as final for that session; correction happens by the lecturer manually reversing the flag, not by the student resubmitting.

---

# Attendance Mode

Attendance should have a field:

```text
attendance_mode
```

Possible values:

```text
online
physical
```

For this prototype, we are implementing:

```text
physical
```

The future integration with VClass should allow both online and physical attendance to appear in the same attendance analysis.

Example:

A student has 4 lectures:

- Lecture 1 — Online
- Lecture 2 — Physical
- Lecture 3 — Physical
- Lecture 4 — Online

Attendance percentage:

**4/4 = 100%**

Another student:

- Lecture 1 — Online
- Lecture 2 — Absent
- Lecture 3 — Physical
- Lecture 4 — Absent

Attendance:

**2/4 = 50%**

---

# Student Dashboard

Students should be able to see:

- Their profile
- VClass ID
- Current modules
- Available physical attendance sessions
- Attendance history
- Attendance percentage

Example:

### System Analysis and Design

Lectures: 4

Attended: 3

Attendance: **75%**

The dashboard should distinguish:

- Physical attendance
- Online attendance

---

# Lecturer Dashboard

The lecturer should be able to see:

### Active Sessions

- Module
- Room
- Start time
- Number of students
- Pending approvals

### Attendance

Example:

**System Analysis and Design**

Total enrolled: 50

Submitted: 42

Approved: 40

Flagged: 2

Pending: 0

---

# Admin Workflow

The prototype should include a minimal admin role, even if simplified.

Admins should be able to:

- View all active and past attendance sessions across all lecturers.
- Configure system-wide settings (see [System Configuration](#system-configuration)): attendance radius, session expiry duration.
- Manage modules and enrollments (create/edit modules, assign students).
- Override an attendance record's status if a dispute arises (e.g., un-flag a student after manual investigation).
- View sync status of attendance records once VClass integration exists (see [Integration & Data Sync](#integration--data-sync)).

For the prototype, this can be a simple internal dashboard — it does not need polished UX, but the capabilities should exist so the workflow isn't blocked on a missing role.

---

# System Configuration

Several values referenced throughout this spec are configurable rather than fixed. Consolidated here so they're defined once:

| Setting | Default | Configurable by | Stored in |
|---|---|---|---|
| Attendance radius | 100 metres | Admin | `system_settings.attendance_radius_m` (or per-module override) |
| Session expiry | 10 minutes | Admin | `attendance_sessions.expires_at` (computed from `system_settings.session_expiry_minutes` at session creation) |
| VClass ID format | `VU-BCS-2607-3968` pattern (see [VClass ID Format & Validation](#vclass-id-format--validation)) | Admin / fixed at university level | Validation constant, not user-editable |

A `system_settings` table (or equivalent config table/row) should exist so these aren't hardcoded into application logic:

```text
system_settings
  id
  attendance_radius_m
  session_expiry_minutes
  updated_at
  updated_by
```

**Edge case — session expiry timing:** If a student scans the QR code while the session is active but submits attendance after it expires, treat the submission as invalid (session status checked at submission time, not scan time). Show: *"This attendance session has expired. Please ask your lecturer to start a new session."*

**Edge case — concurrent sessions:** For the prototype, assume one lecturer can only have one active session at a time, and one module/room combination should not have two simultaneously active sessions. Enforce this with a simple check at session-creation time rather than a DB constraint, and flag it as a known simplification.

---

# Database

Use **Supabase PostgreSQL**.

Suggested tables:

## profiles

```text
id
auth_provider          -- e.g. "google"; kept generic so provider can change later
provider_user_id
google_email
full_name
role                   -- student | lecturer | admin
vclass_id              -- unique, format-validated (students only)
vclass_id_verified     -- boolean; false until confirmed against real VClass data
created_at
updated_at
```

Roles:

```text
student
lecturer
admin
```

`vclass_id` should have a **unique constraint** — two profiles must never share the same VClass ID.

## modules

```text
id
name
code
created_at
```

## enrollments

```text
id
student_id            -- FK -> profiles.id
module_id             -- FK -> modules.id
created_at
```

## attendance_sessions

```text
id
module_id             -- FK -> modules.id
lecturer_id           -- FK -> profiles.id
room
latitude
longitude
started_at
expires_at
status
attendance_mode
created_at
```

## attendance_records

```text
attendance_id          -- UUID, primary key, used for idempotent sync
session_id             -- FK -> attendance_sessions.id
student_id             -- FK -> profiles.id
vclass_id
student_name
module_id              -- FK -> modules.id
module_name
lecturer_id            -- FK -> profiles.id
attendance_mode
submitted_at
approved_at
approved_by            -- FK -> profiles.id (lecturer who approved/flagged)
status                 -- pending | approved | flagged
student_latitude
student_longitude
lecture_latitude
lecture_longitude
distance_from_lecture
device_information
created_at
updated_at
sync_status            -- not_synced | synced | sync_failed (reserved, unused in prototype)
synced_at
sync_error
```

A **unique constraint on `(session_id, student_id)`** enforces duplicate-submission prevention at the database level, not just in application logic.

## system_settings

```text
id
attendance_radius_m
session_expiry_minutes
updated_at
updated_by
```

---

# Security Requirements

The prototype should include basic security.

### 1. Authentication

Only authenticated Google users can access the system.

### 2. Student Identity

Attendance must be linked to the authenticated student's account and VClass ID.

Do not allow a student to simply type another student's VClass ID and submit attendance.

### 3. QR Session Validation

The QR code must belong to an active attendance session.

**Implementation choice for the prototype:** encode a signed, short-lived token (e.g., a JWT containing `session_id` and `exp`) rather than a raw session ID, so the token itself cannot be reused or guessed even if the underlying session ID is predictable. Validate the signature and expiry server-side on every scan.

### 4. Location Validation

The student must be within the configured location radius (see [System Configuration](#system-configuration)).

### 5. Duplicate Prevention

A student must not be able to submit attendance more than once for the same session. Enforce this with a **unique database constraint on `(session_id, student_id)`**, not only application-level checks — this guarantees the rule even if the app logic has a bug or a race condition occurs.

### 6. Lecturer Authorization

Only the lecturer who started the session, or an authorized administrator, can approve or flag attendance.

---

# Important Prototype Limitation

Do NOT attempt to implement biometric verification for the first prototype.

Do NOT attempt facial recognition.

Do NOT attempt complicated device fingerprinting.

The first prototype should focus on:

**Google Authentication + VClass ID + QR Code + Location Verification + Lecturer Approval**

These are enough to demonstrate the concept.

### Also Out of Scope for the First Prototype

- Offline mode / attendance submission without network connectivity.
- Push notifications to students or lecturers.
- Multi-campus or multi-timezone support.
- Automated VClass sync (see [Integration & Data Sync](#integration--data-sync) — the prototype prepares for this but does not implement live sync).

---

# UI Requirements

The interface should be clean, modern and simple.

Create separate dashboards for:

### Student

- Dashboard
- My Modules
- Physical Attendance
- Attendance History
- Profile

### Lecturer

- Dashboard
- My Modules
- Start Attendance
- Active Session
- Attendance Verification
- Attendance History

Use clear status badges:

**Pending**

**Approved**

**Flagged**

---

# Prototype Demo Scenario

The prototype must support this complete demonstration:

### Step 1

Lecturer logs in using Google.

### Step 2

Lecturer selects:

**System Analysis and Design**

### Step 3

Lecturer enters/selects:

**Room 204**

### Step 4

Lecturer clicks:

**Start Physical Attendance**

### Step 5

System captures the lecturer's location.

### Step 6

System creates an attendance session.

### Step 7

System displays a QR code.

### Step 8

Student logs in using Google.

### Step 9

Student scans the QR code.

### Step 10

System identifies the student's VClass ID.

### Step 11

System checks whether the student is within the allowed location.

### Step 12

System checks that the attendance session is active.

### Step 13

Student submits attendance.

Status becomes:

**Pending**

### Step 14

Lecturer sees the student in the attendance list.

### Step 15

Lecturer verifies the physical class.

### Step 16

Lecturer clicks:

**Approve All Present**

### Step 17

Attendance becomes:

**Approved**

### Step 18

The student's attendance history shows:

**System Analysis and Design — Physical — Present**

---

# VClass ID Format & Validation

The university's VClass Student ID follows the format:

> `VU-BCS-2607-3968`

Structured as: **university prefix – program/faculty code – cohort/year code – sequence number.**

### Validation Rule

Apply a strict format check at the point of entry (student registration), rather than accepting free text:

```regex
^VU-[A-Z]{3}-\d{4}-\d{4}$
```

> **Note:** confirm with university records whether the program/faculty segment is always exactly 3 letters and whether the third segment is always a 4-digit cohort/year code — the regex above assumes both. Adjust if the real format has variants (e.g., different faculties using different-length codes).

### Additional Integrity Rules

- **Uniqueness:** `profiles.vclass_id` must be unique — reject registration if the ID is already associated with another profile.
- **Self-reported vs. verified:** Add a boolean field `vclass_id_verified` to `profiles`. In the prototype, this is always `false` (self-reported at registration). Once real VClass integration exists, a lookup call against the actual VClass system can flip this to `true`, distinguishing trusted from unverified records during migration.
- **No student can submit attendance under another student's VClass ID** — this is enforced structurally because `vclass_id` is attached to the authenticated profile, not entered per-submission (see [Security Requirements](#security-requirements), item 2).

---

# Integration & Data Sync

This section defines how physical attendance data is designed to reconcile accurately with the real VClass system if/when this prototype is approved for integration. The prototype does not implement live sync, but its data model and rules are built so that sync can be added without a redesign.

### Source of Truth Boundaries

- **VClass remains the source of truth for identity**: valid students, valid VClass IDs, module existence, and enrollment.
- **This system is the source of truth only for one fact**: "this VClass ID was physically present at this session, at this time." It should never attempt to override or independently assert student identity, enrollment, or module data.

This separation avoids sync conflicts — the two systems are never disagreeing about the same fact, because physical attendance is a new fact type being appended to VClass's picture, not a competing copy of existing data.

### What Gets Synced

Only **`approved`** attendance records should ever be sent to VClass. `pending` and `flagged` records stay local. This one rule eliminates an entire class of "VClass shows attendance for someone who wasn't verified present" bugs.

A synced record should carry at minimum:

```text
vclass_id
module_code
session_date
attendance_mode = physical
status = approved
approved_at
attendance_id   -- used as the idempotency key
```

### Idempotency

Every sync operation must be safe to re-run without creating duplicates. Use the stable `attendance_id` (UUID) as an idempotency key — the receiving side should **upsert** on this ID rather than blindly insert, so network retries or reprocessing never double-count attendance.

### Reconciliation Job

Even in the prototype, build a lightweight validation script (run on demand or nightly) that checks internal consistency — this becomes the template for real two-sided VClass reconciliation later:

- Every `attendance_records.vclass_id` maps to exactly one `profiles.vclass_id`.
- Every `session_id` referenced exists and belongs to a real module.
- No duplicate `(session_id, student_id)` pairs.
- Per session: `approved` count + `flagged` count + `pending` count = total submitted.

When real VClass integration exists, extend this into a two-sided diff: "records here not yet reflected in VClass" vs. "VClass enrollments not reflected here" — run on a schedule, with an alert if the diff is nonzero.

### Rollout Approach: Shadow Mode Before Cutover

Do not point live sync directly at production VClass on day one. Run it in **shadow mode** first — syncing to a staging copy of VClass (or a mock endpoint) for a full semester's worth of real sessions — and manually spot-check a sample of students' computed attendance percentages against what physical + online records should produce combined. Only cut over once a full class's records reconcile at 100%.

### Audit Trail

The `sync_status`, `synced_at`, and `sync_error` fields on `attendance_records` (see [Attendance Record](#attendance-record)) exist for this purpose from day one, even though they're unused in the prototype. This avoids a disruptive schema migration on a live table later just to add sync observability.

---

# Future VClass Integration

The prototype should be designed so that it can later be integrated with the real VClass system.

Do not hard-code the system around Google Forms.

The architecture should allow a future API or integration layer.

Eventually, the system should be able to obtain:

- Student VClass IDs
- Student names
- Student module registrations
- Lecturer information
- Module information
- Online attendance
- Physical attendance

The final goal is for VClass to treat physical attendance as another legitimate attendance source.

---

# Technology Recommendation

Use:

- Next.js
- TypeScript
- Supabase
- Supabase Authentication
- Supabase PostgreSQL
- Google OAuth
- Tailwind CSS
- QR code library
- Browser Geolocation API

Keep the implementation simple and suitable for a prototype.

---

# Viability & Risk Notes

The concept is technically straightforward to build — the tools involved (Next.js, Supabase, browser Geolocation, QR libraries) are mature and well-documented, and it solves a real, well-defined problem with the Google Forms approach. The following are the areas of risk that sit outside the code itself and are worth resolving early, ideally before or alongside the prototype demo:

- **GPS accuracy indoors is imperfect.** Location should be treated as one signal, not proof — this spec already makes the lecturer's approval the final authority (see [Important Location Consideration](#important-location-consideration)). Set stakeholder expectations accordingly when demoing.
- **Lecturer approval doesn't scale linearly.** "Approve All + flag outliers" works well for small-to-mid classes; large auditorium lectures may need a different UX pattern since the lecturer often can't visually verify everyone anyway. Worth demoing at realistic class size, not just a handful of test users.
- **VClass API access is the single highest-priority unknown.** Everything under [Integration & Data Sync](#integration--data-sync) assumes VClass will eventually expose an API or accept a data pipeline. If VClass is a third-party vendor product, access may require procurement or IT approval rather than being a given. Confirm this early — it determines whether "future integration" is a roadmap item or a blocker.
- **Google Workspace assumption.** Confirm the university is actually on Google Workspace for Education before relying on Google OAuth beyond the prototype stage (see [Authentication Note](#authentication)).
- **Adoption risk.** Solving the fraud problem technically doesn't guarantee lecturers use the new flow instead of falling back to old habits if it feels like more friction mid-lecture. Worth validating the UX with actual lecturers before assuming demand.

None of these block building or demoing the prototype — they are the questions to resolve before treating this as a path to production.

---

# Most Important Requirement

Build the prototype so that the following sentence can be demonstrated:

> **"A lecturer starts a physical lecture in VClass, the system generates a QR code, students physically present scan it, their location and identity are checked, their attendance is submitted for lecturer verification, and the lecturer approves the students who are actually present."**

The prototype does NOT need to replace VClass yet.

It only needs to prove that this physical attendance workflow can work reliably and can later be integrated into VClass.