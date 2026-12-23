# Spec: the Accountable MVP

The requirements and the design for the MVP described in [intent.md](intent.md). The technology is in [TECH_STACK.md](TECH_STACK.md) and the brand in [BRAND.md](BRAND.md).

## Decisions

The intent and the brand left these open, or pulled against each other. All five were agreed on Dec 22, 2026.

1. **White text on Cerulean and Raspberry is hard to read when small.** The brand asks for white text on both, but the contrast is about 4.0:1 and 3.6:1, below the usual minimum of 4.5:1. Decision: use the exact brand colors for charts, bars and dots, and darker shades of them for small text and for buttons with white text.
2. **There are six stages and five brand colors.** Decision: New, Qualified, Proposal and Negotiation take Sea Green, Marigold, Coral and Cerulean, in the brand's order. Won is Midnight and Lost is gray. Raspberry is kept for late deals, overdue follow-ups and deleting, so it always means "look at this".
3. **The brand's fonts come from Google Fonts, but the app must work offline.** Decision: install the fonts as npm packages and serve them with the app.
4. **A deal could be marked won with a close date in the future**, and its revenue would then be missing from the dashboard. Decision: a Won or Lost deal can't have a close date after today.
5. **The intent doesn't say what period the dashboard covers.** Decision: the monthly charts show the last 12 months, including this one. The funnel counts every deal.

## 1. Requirements

### 1.1 Every screen

- A sidebar links to Dashboard, Organizations, Contacts, Deals and Pipeline, and marks the current section. The app opens on the dashboard.
- Every page and record has its own address, so refresh and the browser's Back button work.
- Adding and editing happen in a dialog over the current page. A failed check shows beside its field, and nothing typed is lost.
- After a save or delete, a short message confirms it. If the backend can't be reached, the page says so and offers to try again.
- Screens with nothing to show say so and offer the next step, such as "No deals yet" with an **Add deal** button.
- Money is shown in US dollars, such as `$84,000`. Dates are shown as `Dec 22, 2026`. The dashboard uses shorter ones, such as "Today", "Yesterday" and `Dec 19`, and `Tuesday, December 22` under its heading. A follow-up due today or yesterday says so. "Today" is the date on the computer running the app.

### 1.2 Tables

Organizations, Contacts and Deals each have a table with:

- a search box that filters as you type, ignoring case, across the columns marked below
- columns sorted by clicking their headings, first ascending, then descending, with an arrow showing which. Empty values sort last
- an **Add** button, and edit and delete buttons on each row
- 12 rows a page, with the number of matches
- the record's name as a link to its page

| Table | Columns (searched ones in bold) | Default sort |
|---|---|---|
| Organizations | **Name**, **Industry**, **Website**, Contacts, Open deals, Open value | Name |
| Contacts | **Name**, **Job title**, **Organization**, **Email**, **Phone**, Status | Name |
| Deals | **Name**, **Organization**, **Main contact**, Stage, Value, Probability, Close date | Close date, latest first |

Contacts also has a status filter: All, Lead, Qualified, Customer, each with its count. It works together with the search. Stage sorts in pipeline order, and status in the order lead, qualified, customer.

### 1.3 Record pages

- **Organization**: its details and notes, its contacts and its deals. A contact or deal can be added from here with the organization filled in.
- **Contact**: their details, organization, status, deals and timeline.
- **Deal**: its stage, value, probability, expected revenue, close date, organization, main contact and timeline.

Each page has edit and delete buttons. Deleting from a record's page returns to its table.

### 1.4 Deals and stages

| Stage | Usual probability | Open |
|---|---|---|
| New | 10% | Yes |
| Qualified | 25% | Yes |
| Proposal | 50% | Yes |
| Negotiation | 75% | Yes |
| Won | 100% | No |
| Lost | 0% | No |

- **Expected revenue** is value × probability, for open deals.
- **Late** means open with a close date before today. A deal closing today isn't late. Late deals carry a "Late" label with the date in the raspberry shade, in the table, on the deal's page and on the pipeline card.
- **Changing stage** does the same thing from the pipeline or the edit form, in one step that either all succeeds or all fails:
  1. The probability becomes the new stage's usual one. If the same save also sets a probability by hand, that one is kept.
  2. Moving to Won or Lost sets the close date to today. If the same save also changes the close date, that one is kept.
  3. A "Moved from Proposal to Negotiation" entry is added to the timeline.
  4. The furthest stage is updated if this one is further. Lost doesn't count as further.
- **Moving out of Won or Lost** keeps the close date.
- **A new deal** takes its stage's probability unless one is given, and gets no "Moved" entry. If it starts as Won or Lost with no close date, the date is today.

### 1.5 Pipeline

- Six columns, one per stage. Each card shows the deal's name, organization, value, probability and close date.
- A card can be dragged to any place in any column, by mouse or keyboard, and stays there after a refresh and a restart.
- Moving a card within its column changes only its place.
- The top of the board shows the total value and expected revenue of open deals. Each column shows its number of deals, value and expected revenue.
- Figures change as soon as the card is dropped, before the save finishes. If the save fails, the card goes back and a message says why. Any moves still waiting to be saved are undone too.
- Each column has an **Add deal** button that opens the form with that stage chosen. The new card goes to the top of the column.
- A deal whose stage changes in the edit form also goes to the top of its new column.

### 1.6 Activities and timelines

- An activity belongs to one contact or one deal. It's logged from that record's page.
- It has a type (note, call or email), a description, and when it happened, which starts as now. A follow-up date is optional.
- A follow-up can be marked done, and undone, from the dashboard or the timeline. Giving it a new date makes it one to do again. On the dashboard, where it leaves the list, a message names it and offers **Undo** for a few seconds.
- A follow-up due today or later is upcoming. One due before today is overdue. It stays on the dashboard until it's done, even if its deal has closed.
- Timelines run newest first. A contact's timeline also includes the activities and stage changes of the deals where they're the main contact, labelled with the deal's name.
- Stage changes are written by the app and can't be edited or deleted on their own.

### 1.7 Deleting

Every delete asks first, names the record (an activity by how its description starts) and says what happens to linked ones, with their numbers. If that has changed by the time it's confirmed, such as in another window, nothing is deleted: the dialog shows what's true now and asks again. The dialog stays open until the delete has finished.

| Deleted | Kept, and unlinked | Deleted with it |
|---|---|---|
| Organization | Its contacts and deals | Nothing |
| Contact | Their deals | Activities logged on the contact |
| Deal | Its organization and contact | The deal's activities and stage changes |
| Activity | Its contact or deal | Its follow-up |

### 1.8 Dashboard

| Panel | Shows |
|---|---|
| Four figures | Revenue won this month, deals won this month, open pipeline, expected revenue |
| Revenue won (line chart) | Total value of Won deals by month of close date, last 12 months |
| Deals won (bar chart) | Number of Won deals by month, last 12 months |
| Sales funnel | For New to Won, the total value of deals whose furthest stage is that one or later, and the share of value that got there |
| Open pipeline | Value and expected revenue at each open stage |
| Follow-ups | Overdue first, then upcoming, earliest first, each with a checkbox to mark it done |
| Recent activity | The 5 latest activities and stage changes, each linked to its record |

Months with no sales show as zero. Charts show exact figures on hover, and each has a text description for screen readers.

A page left open past midnight loads the new day's figures by itself, on every page and not only the dashboard.

### 1.9 Checks on what's entered

| Field | Rule |
|---|---|
| Name | Required, up to 200 characters, not just spaces |
| Deal value | Required, whole dollars, from 0 to $1,000,000,000,000. A `$` and commas between thousands are accepted, but not commas anywhere else, such as `12,50` |
| Probability | Whole number from 0 to 100 |
| Email | Optional. If given, looks like an email address |
| Website | Optional. `https://` is added if missing. Only `http` and `https` links are accepted |
| Close date | Optional for open deals. Required, and not after today, for Won and Lost |
| Activity description | Required, up to 5,000 characters |
| When it happened | Required, not in the future |
| Dates | A date that's only partly filled in is refused, not saved as no date |

The backend makes every check. The frontend repeats them only to give a quicker answer. Reading an amount as it was typed, with its `$` and commas, is the form's job: the backend takes a plain number.

## 2. Screen design

**The design is in Claude Design: [Accountable MVP design](https://claude.ai/artifact/Ko7MRBgq1SRCNa6a5u6mke)**

This is the agreed design for the MVP. It has nine screens: Dashboard, Pipeline, Deals, Deal, Contacts, Contact, Organizations, Organization, and Dialogs. It sets the layout, spacing and look. Where it differs from section 1, section 1 wins. Its records are examples, not the required sample data.

### 2.1 Look

- **Layout**: a Midnight sidebar, 216px wide, beside a `#F0F4F5` page. White panels, 16px corners, no outlines, no colored edges, no gradients.
- **Screen size**: designed at 1440px wide, and usable in any window from 480px. Nothing overlaps or sticks out of its panel, and the page itself never scrolls sideways: wide tables and the pipeline scroll inside their own area.
  - From 1150px: the agreed design.
  - Below 1150px: the sidebar shrinks to icons, and the dashboard's four figures become two rows of two.
  - Panels sit under each other, and a deal's figures and the sales funnel's labels rearrange, when they run out of room.
  - Below 480px, which includes phones: not in the MVP. The page keeps its 480px layout and scrolls sideways.
- **Fonts**: Instrument Sans for headings and text. JetBrains Mono for money, counts, phone numbers, percentages and the dates in tables, cards and a deal's figures. Those that are part of a sentence or a small note, such as when an activity happened or "92% of value", use Instrument Sans. Instrument Serif only for the line under the dashboard's heading.
- **Motion**: quick and quiet, and it never makes anyone wait. Each page's parts ease in, the charts draw themselves once, a pipeline card tilts when lifted and glides into place, and a follow-up is crossed out before it goes. Nothing repeats or loops.
- **Primary button**: Sea Green with Midnight text, one per screen area.

### 2.2 Colors

| Use | Color |
|---|---|
| Main text | `#073B4C` |
| Quieter text | `#4A6572` |
| New | `#06D6A0`, small text `#04664C` |
| Qualified | `#FFC145`, small text `#7A4F00` |
| Proposal | `#F78C6B`, small text `#963A19` |
| Negotiation | `#118AB2`, small text `#0B6686` |
| Won | `#073B4C` |
| Lost | `#8FA3AB`, small text `#4A6572` |
| Late, overdue, delete | `#EF476F`, small text and buttons `#B81C45` |

### 2.3 Accessibility

- Text has a contrast of at least 4.5:1, or 3:1 at 24px and above.
- Color is never the only signal: stages, statuses and late deals always have a word too.
- Everything works from the keyboard, with a visible focus outline. Dialogs hold the focus and close with Escape.
- Animation stops when the computer is set to reduce motion.

## 3. Technical design

### 3.1 Parts

- **Backend**, `backend/`: FastAPI routes check the request and call plain functions that hold the rules. Those use SQLAlchemy Core. The rules in 1.4 live in one function used by every route that changes a stage.
- **Frontend**, `frontend/`: React with React Router for pages, TanStack Query for data, TanStack Table for tables, Recharts for charts and dnd-kit for the board. The funnel is a small SVG component, because its shape isn't a standard chart.
- **Local only**: both servers listen on `127.0.0.1`. The frontend's dev server passes `/api` to the backend.

### 3.2 Data

One SQLite file, ignored by git, with foreign keys turned on.

| Table | Columns |
|---|---|
| `organizations` | `id`, `name`, `website`, `industry`, `notes`, `created_at` |
| `contacts` | `id`, `name`, `email`, `phone`, `job_title`, `organization_id`, `status`, `created_at` |
| `deals` | `id`, `name`, `organization_id`, `contact_id`, `stage`, `furthest_stage`, `value`, `probability`, `close_date`, `position`, `created_at` |
| `activities` | `id`, `kind`, `contact_id`, `deal_id`, `description`, `from_stage`, `to_stage`, `happened_at`, `follow_up_date`, `done`, `created_at` |

- `activities.kind` is `note`, `call`, `email` or `stage_change`. Exactly one of `contact_id` and `deal_id` is set.
- A deleted record's `id` is never used again, even after a reset, so a page left open on it can't change another record.
- Deleting an organization or contact sets the links to it to null. Deleting a contact or deal deletes its own activities. The database enforces both.
- `value` is a whole number of dollars. `position` is the card's place in its column, counted from 0. A move renumbers the columns it touches in the same transaction.
- Times are stored in UTC and shown in local time. Close and follow-up dates have no time.

### 3.3 API

JSON under `/api`. It only answers requests made to `127.0.0.1` or `localhost`, so a website can't reach it by pointing its own address at this computer. Errors in what was entered return 422 with the field and a plain message. A missing record returns 404. A delete can say how many linked records the user was told about, such as `?activity_count=2`. If that's no longer right it returns 409 and deletes nothing, checked in the same transaction.

| Route | Does |
|---|---|
| `GET, POST /organizations` | List with counts, add |
| `GET, PATCH, DELETE /organizations/{id}` | One with its contacts and deals, edit, delete |
| `GET, POST /contacts` | List, add |
| `GET, PATCH, DELETE /contacts/{id}` | One with its deals and timeline, edit, delete |
| `GET, POST /deals` | List, add |
| `GET, PATCH, DELETE /deals/{id}` | One with its timeline, edit, delete |
| `POST /deals/{id}/move` | Move to a `stage` and `position`, returns the changed deals |
| `POST /activities` | Log an activity |
| `GET, PATCH, DELETE /activities/{id}` | One, edit or mark done, delete |
| `GET /dashboard` | Every dashboard figure, worked out by the backend |

Lists return every record, and the browser searches, sorts and pages them. That suits one salesperson's few thousand records.

### 3.4 Sample data

- At least 12 organizations, 24 contacts, 40 deals and 60 activities, covering everything the intent lists.
- Dates are set relative to the day it's loaded, and stage changes match each deal's history.
- Email addresses and websites use `.example`, and phone numbers use 555-01xx, so none are real.
- A new database is filled once. Starting again never adds to it or replaces it. `npm run seed` replaces everything.

## 4. Done when

Each success criterion in [intent.md](intent.md) is shown to work, by a test and by using the app.

| Criterion | Shown by |
|---|---|
| 1. Starts with one command | End-to-end: a new database opens on the dashboard, with data in every section |
| 2. Add, find, sort, edit, delete | End-to-end for each table, including a refresh and a restart. Backend tests for each delete in 1.7 and for the reset |
| 3. Status filter and linked records | End-to-end for the filter and each record's links |
| 4. Pipeline | Backend tests for each rule in 1.4 and for card order. End-to-end for dragging between and within columns, then refreshing |
| 5. Timelines and follow-ups | Backend tests for order, deal entries on the contact, and the due-today boundary. End-to-end for logging one and marking it done |
| 6. Dashboard figures | Backend tests against a small known set of records. End-to-end for a deal marked won and a new follow-up |
| 7. Look | Each screen compared by eye with the design and the brand |
| 8. Used end to end | A full pass in a real browser with no console errors |
