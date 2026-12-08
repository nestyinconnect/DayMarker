# DayMarker — Product Overview

*Draft · November 2026*

## 1. Summary

DayMarker is a personal planner that keeps day-to-day life admin in one calm place: spending, fixed deposits, tasks, goals, calendar events, reminders, and a backlog of ideas for improving the app itself. It's a private, single-user web app. All data lives in the owner's own Google Sheet, so it stays easy to inspect, back up, and export.

**One-line pitch:** *"A gentle daily dashboard for your money, plans, and to-dos, backed by a spreadsheet you own."*

## 2. Problem & opportunity

| Today's pain | DayMarker's answer |
|---|---|
| Expenses, FDs, to-dos and reminders are spread across notes apps, bank apps, and spreadsheets | One dashboard with a tab for each area |
| FD maturities are easy to miss, and totals across banks are hard to see | FD tracker grouped by maturity month, year, and bank, with interest totals |
| To-do lists grow long, and it's unclear what to do *today* | "Plan for today" bucket: pick a few tasks and work through them in order |
| Recurring obligations (rent, renewals, premiums) have to be re-entered | Monthly and yearly recurring tasks and reminders that roll forward automatically |
| SaaS planners lock data in | Data lives in the user's own Google Sheet, readable and editable at any time |

## 3. Target user

- **Primary:** one individual managing personal and household admin who wants a single place to see "what's spent, what's due, what matures."
- **Context:** used on desktop and mobile browsers; amounts and FDs follow Indian conventions (₹, NSC/FD-style deposits).

## 4. Product principles

1. **Calm over clever.** Soft copy, small lists, one clear next step.
2. **Your data, your sheet.** No proprietary database; Google Sheets is the source of truth.
3. **Low-friction entry.** Every record is a short form with sensible defaults.
4. **Views, not copies.** A task in today's plan is the *same* task as in the full list, never a duplicate.
5. **Private by default.** A single-user login protects every page and API.

## 5. Feature areas

### 5.1 Overview (home)
- Snapshot metrics: spent this month, open tasks, goal progress, upcoming events.
- "One clear next step" task list, spending snapshot, and upcoming events and reminders.
- Quick edit for upcoming events.

### 5.2 Expenses
- **CRUD:** add, edit, and delete expenses (title, amount, category, date); delete asks for confirmation.
- **Period selector:** All time, a full year, or a single month (defaults to the current month). It drives every section below.
- **Overview:** total, average entry, top category, and the category breakdown for the selected period.
- **Spending excluding categories:** tap categories (e.g. "bill") to leave them out and see the remaining total, the excluded amount, and the overall total, for all time or the selected period.
- **All expenses:** switch between **List** (newest first), **By month** (grouped by month, newest first, with each month's total, entry count, and top category), and **By category** (grouped, with each category's total, entry count, and share of all spending).
- **Expense categories** are user-managed (see 5.9), with a shortcut button on this tab.

### 5.3 Fixed Deposits
- **CRUD:** bank, account number, investment, interest rate, deposited date, maturity date, and maturity amount. The form validates amounts, the rate, and that maturity comes after the deposit date.
- **Headline cards:** invested and value at maturity for active deposits, and the number maturing this month.
- **Year-wise totals table:** deposits, total deposited, total at maturity, and interest earned per maturity year, with a grand total. Clicking a year filters the list.
- **Filters:** maturity year, maturity month, and bank, all usable together.
- **Group by:** maturity month or bank. Each group shows invested, maturity, and interest subtotals.
- **Live totals box** for the current filter, e.g. "Totals for post office nsc · 2027".
- Active/Matured status badge on each deposit.

### 5.4 Tasks
- **CRUD:** title, category, due date, priority, and an optional **Repeat every month**.
- **Recurring tasks:** completing a monthly task creates next month's copy on the same day of the month, using the month's last day when that day doesn't exist. No duplicates are created.
- **All tasks view:** status, month, and category filters, overall progress, and open / due-today / completed counts.
- **Plan for today** (default view):
  - *Pick for today:* due or overdue tasks, or all open tasks. Multi-select and click **Add to today**, or add one task at a time.
  - *Today's bucket:* ordered list with check-off, reorder (↑/↓), remove from today, and a progress bar.
  - Unfinished tasks from earlier plans can be brought to today with one click.
  - Planned tasks show a **Today** badge in the full list; the plan is a view, not a copy.

### 5.5 Goals
- Monthly or year-end goals with a progress bar. Users can advance progress in steps and delete goals.

### 5.6 Calendar
- Month grid with event dots, a day agenda, and add, edit, and delete for events (title, category, date, time or all-day).
- **Events this year:** list filtered by month and category.

### 5.7 Reminders
- **Repeat options:**
  - *Pick dates:* choose a year, any set of months, and any set of days, and DayMarker creates every matching reminder in one go. Invalid dates such as Feb 30 are skipped.
  - *Every month:* on chosen days of the month.
  - *Every year:* on chosen month and day pairs, e.g. every 15 March and 15 September.
- Recurring reminders roll forward when marked done, and Feb 29 and the 31st fall back gracefully in shorter months.
- Filtered by month and category, with active, overdue, and completed counts.

### 5.8 Feedback tracker
- Backlog of enhancements, bugs, and general feedback about DayMarker.
- Fields: title, details, type, and priority. Status moves Open → In progress → Resolved, and the resolved date is stamped automatically.
- Inline status change, edit, delete, status and type filters, and summary counts.

### 5.9 Categories (cross-cutting)
- Two user-managed lists:
  - **Tasks & calendar:** shared by tasks, events, and reminders.
  - **Expenses.**
- Add, rename, and delete categories. Renaming retags existing items. Deleting moves its items to **Other**, which is a protected fallback.
- Usage counts are shown per category. Defaults (including **Financial**) apply until the user customises a list.

### 5.10 Sheet (data source)
- Shows the connected Google Sheet: name, link, spreadsheet ID, tabs, connected service account, owner and last-modified time (when the Drive API is enabled), time zone, and record counts per type.

## 6. How it works (high level)

```mermaid
flowchart LR
  U[User browser] -->|login, HttpOnly session cookie| W[Cloudflare Worker<br/>Next.js-style app via vinext]
  W -->|/api/planner · /api/sheet| G[Google Sheets API]
  G --> S[(Owner's Google Sheet<br/>'Records' tab)]
  W -. optional .-> D[Google Drive API<br/>owner metadata]
```

- **Storage model:** one `Records` tab where each row holds `kind | id | JSON payload`. Kinds are expense, deposit, task, goal, reminder, event, feedback, and settings (the category lists).
- **Writes:** single-record upsert and delete, plus batch append and batch upsert for bulk actions such as multi-date reminders, category renames, and plan reordering.
- **Hosting:** Cloudflare Workers. Secrets (login and Google credentials) are stored as Worker secrets, never in the client.

## 7. Security & privacy

- Single-user login. The session is a signed, HttpOnly, SameSite=Strict cookie, and every page and `/api/*` route is protected server-side.
- The Google service-account key stays on the server; the browser only sees planner data.
- Data is visible to anyone the owner shares the Google Sheet with, so access is controlled through Google Sheets sharing.

## 8. Known gaps & candidate roadmap

| Area | Gap / idea | Priority (proposed) |
|---|---|---|
| Expenses | Amounts display in `$`, while FDs use `₹`; unify on one currency setting | High |
| Reminders | No push, email, or notification delivery; reminders are in-app only | High |
| Goals | Progress moves in fixed +10% steps; allow custom values and milestones | Medium |
| Today plan | Drag-and-drop reordering; "plan tomorrow" | Medium |
| Categories | Merge or optionally share expense and general lists; category colours | Medium |
| Deposits | Auto-calculate the maturity amount from rate and tenure; maturity reminders | Medium |
| Data | Export (CSV), multi-sheet tabs per type, and an audit history | Low |
| Platform | Multi-user or family sharing; offline mode (PWA) | Low |

## 9. Success measures (suggested)

- **Daily engagement:** % of days with at least one task added to "Plan for today."
- **Plan completion rate:** done ÷ planned per day.
- **Capture rate:** expenses logged per week, and FDs tracked compared with FDs actually held.
- **Missed maturities / overdue reminders:** should trend toward zero.
- **Feedback loop:** median time from Open to Resolved for feedback items.
