# Plan: building the Accountable MVP

How to build what [spec.md](spec.md) describes, to the [agreed design](https://claude.ai/artifact/Ko7MRBgq1SRCNa6a5u6mke). The spec decides what the app does. This plan decides the order and the files. If the two disagree, follow the spec and correct the plan.

## Files that change

Everything is new except `docs/STATUS.md`, `AGENTS.md` for how to run the tests, `docs/spec.md` and `docs/intent.md` if the build shows they're wrong, and `.gitignore` if a tool needs an entry. `README.md` and `course/` stay as they are.

### Repo root

| File | Purpose |
|---|---|
| `package.json`, `package-lock.json` | The `dev`, `test` and `seed` scripts, with `frontend` as a workspace |
| `pyproject.toml`, `uv.lock`, `.python-version` | Backend packages, pytest settings, Python 3.12 |
| `playwright.config.ts` | End-to-end settings: installed Chrome and four workers. Each worker has its own servers, ports and database, because one at a time took too long |

- `npm run dev` uses `concurrently` to start the backend on `127.0.0.1:8000` and the frontend on `127.0.0.1:5173`. Stopping one stops both.
- `npm test` runs pytest, Vitest and Playwright at the same time, with a check of the TypeScript types before Vitest. All three always run to the end, and it fails if any test or the type check fails, or a `.only` has been left in.
- `npm run seed` runs `python -m backend.sample_data.seed` through uv.
- Setup on a new computer is Node 24 or later, uv and Google Chrome (for the tests), then `npm install`, once. uv installs the Python packages the first time `npm run dev` runs.

### Backend

One folder per area, and `core/` for what they share.

| Path in `backend/` | Purpose |
|---|---|
| `main.py` | Creates the app, adds the routes, prepares the database at startup, and refuses requests made to any address but this computer's |
| `core/config.py` | Database path, from `ACCOUNTABLE_DB` or `data/accountable.db` by default |
| `core/db.py` | Engine, foreign keys on for every connection, one transaction per request |
| `core/tables.py` | The four tables, with their constraints and delete rules, and the contact statuses and kinds of activity. They stay together because they refer to each other |
| `core/fields.py` | The field checks that several areas share |
| `core/links.py` | Checks that a record being linked to is there, and that what's linked to a record hasn't changed before it's deleted |
| `core/errors.py` | 404s, 409s, and 422s as `{field, message}` in plain English |
| `core/clock.py` | `now()` and `today()`, the only places the backend reads the clock, and the month arithmetic |
| `core/health.py` | The health check |
| `organizations/`, `contacts/`, `deals/`, `activities/`, `dashboard/` | In each, `routes.py` handles HTTP, `schemas.py` says what's accepted and returned, and `service.py` has the rules and queries |
| `deals/stages.py` | Stage order, usual probabilities, open or closed, late, furthest stage |
| `deals/board.py` | The order of the cards in each pipeline column |
| `activities/stage_changes.py` | Writes a stage change to the timeline |
| `sample_data/` | `data.py` has the sample records, and `seed.py` loads them and does the reset |
| `tests/` | One test file for each kind of rule, such as deals, deleting or checks, plus `conftest.py` with a new database for each test |

### Frontend

| Path in `frontend/` | Purpose |
|---|---|
| `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` | Setup, with `/api` passed to the backend |
| `src/main.tsx`, `src/App.tsx` | Fonts, providers and routes |
| `src/styles/tokens.css`, `global.css` | Brand colors, stage colors, fonts, spacing and focus outline |
| `src/api/` | Types, one `request` function, a file of queries and changes for each area, and `queries.ts` for what they share |
| `src/lib/` | Formatting for money and dates, stage colors and usual probabilities, `useForm.ts` for what every form does, quick checks, linked records, what day it is, and whether to reduce motion |
| `src/components/` | Sidebar, page heading, panel, button, field, dialog, delete dialog, message, status chip, checkbox, figures that shrink to fit, empty and error states |
| `src/components/ListPage.tsx`, `DataTable.tsx` | The one page and the one table used by all three lists: search, sort, pages, and the add, edit and delete dialogs |
| `src/features/organizations/`, `contacts/`, `deals/` | For each, its columns for the list page, its record page and its form |
| `src/features/activities/` | Timeline and activity form, shared by contacts and deals |
| `src/features/pipeline/` | Board, column and card, `useHeldCard.ts` for moving a card by mouse or keyboard, `useBoard.ts` for saving moves, and `cardOrder.ts` for card order and totals |
| `src/features/dashboard/` | The page, the two charts, funnel, open pipeline, follow-ups, recent activity |

Unit tests sit beside the files they test, as `*.test.ts` or `*.test.tsx`.

### Which way imports go

Imports go one way, so a change to a page or route can't break the code beneath it. New code follows the same rules.

**Backend:** `main.py` → `routes.py` → `service.py` → rule files such as `deals/stages.py` → `core/`. A file can skip a step, but never import from an earlier one.

- Only `routes.py` and other `schemas.py` files use `schemas.py`. The services take and return plain values, so the sample data uses them too.
- An area can use another area's service, rules or schemas, but never its routes.
- An area can read another area's tables, for a name or a count, but only changes its own. That's why `deals/` calls `activities/stage_changes.py`. The reset is the exception: it empties every table.
- Two files never import each other, directly or through others. If two services need each other, the shared part gets its own file, as `stage_changes.py` did.
- `core/` doesn't import from the areas, with one exception: `core/tables.py` takes the list of stages from `deals/stages.py`, so the database accepts exactly the stages the rules know.

**Frontend:** `App.tsx` → `features/` → `components/` → `lib/` → `api/`. The same rule applies.

- Only `api/` sends requests to the backend.
- A feature can use another feature's parts, as the contact page uses the timeline. Anything that isn't about one feature goes in `components/` or `lib/`.

### End to end

| File | Covers |
|---|---|
| `e2e/support.ts` | Resets the test database before each test, and fails a test on any browser console error it hasn't said it expects, or any request to another computer |
| `e2e/servers.ts` | Starts, stops and restarts a backend and frontend, with their own ports and a new temporary database, for a worker or for one test |
| `e2e/start.spec.ts` | First start, every section, restart, backend stopped. Uses `servers.ts` |
| `e2e/organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts` | Add, search, sort, edit, delete |
| `e2e/pipeline.spec.ts` | Dragging, order, totals |
| `e2e/keyboard.spec.ts` | Dialogs hold the focus, and give it back |
| `e2e/activities.spec.ts` | Timelines and follow-ups |
| `e2e/dashboard.spec.ts` | Figures after changes |
| `e2e/layout.spec.ts` | Every page and a form, at 14 window widths from 480 to 1920px: nothing overlaps, sticks out or splits a word, even with the largest deal allowed. Uses `layoutProblems.ts` |
| `e2e/motion.spec.ts` | Animations finish, and there are none when the computer is set to reduce motion |

### Libraries

| For | Library |
|---|---|
| Backend | FastAPI, Uvicorn, SQLAlchemy Core, pytest, httpx2 (FastAPI's test client has moved to it from httpx), tzdata |
| Pages and data | React 19, React Router 8, TanStack Query 5 |
| Tables, charts | TanStack Table 9, Recharts 3 |
| Drag and drop | `@dnd-kit/core` 6 for the mouse. The board works out where a card lands, and handles the arrow keys, with its own tested function |
| Dialogs | Radix UI, for focus, Escape and screen readers |
| Styling | CSS Modules and the variables in `tokens.css` |
| Fonts | Fontsource packages for the three brand fonts |
| Tests | Vitest, Testing Library, Playwright Test |

Several of these had major versions recently, so read each one's current documentation before using it. The lock files record the exact versions.

## Order of work

Each phase ends with something that works and `npm test` passing. Then the agent commits it, one commit for each phase, counting 2a and 2b as separate phases. Write each phase's tests along with its code.

### Phase 1: a thin slice that runs

1. Set up the root, the backend and the frontend, with the three commands.
2. Add a `/api/health` route and a page that shows its answer.
3. Add one test of each kind: pytest, Vitest and Playwright.

**Done when** `npm install`, `npm run dev` and `npm test` work from a fresh copy of the repo.

### Phase 2a: records and rules

1. Tables, constraints and the clock.
2. Stage rules, in one function: `change_stage(connection, deal, new_stage, position, given_fields)`. Moving a card, editing a deal and the sample data all go through the same rules.
3. Organizations, contacts, deals and activities: add, list, read, edit and delete.
4. Card order. `position` is the card's place in the target column after it has been taken out of its old place. Moving, adding, deleting and changing stage each renumber the columns they touch.

**Done when** every rule in spec 1.4 to 1.7 and 1.9 has a passing backend test, except the dashboard's list of follow-ups.

### Phase 2b: dashboard figures and sample data

1. Dashboard figures, including follow-ups and recent activity.
2. Sample data and reset, using the rules from phase 2a.

**Done when** every figure in spec 1.8 has a passing backend test, a new database fills itself once, and `npm run seed` restores the sample data.

### Phase 3: the look and the three lists

1. Color and font variables, sidebar, buttons, fields, dialogs and messages.
2. `DataTable`, then the Organizations, Contacts and Deals lists.
3. Add and edit forms, and the delete dialog with its numbers.
4. The contact status filter.

**Done when** all three kinds of record can be added, found, sorted, edited and deleted in the browser, and the screens match the design.

### Phase 4: record pages and timelines

1. Organization, contact and deal pages, with their linked records.
2. Timeline and activity form, with follow-ups.

**Done when** an activity logged on a deal shows on the deal and on its main contact.

### Phase 5: pipeline

1. Work out card order and totals in `cardOrder.ts`, with tests, before any dragging.
2. Board, columns and cards.
3. Dragging by mouse and keyboard, saving, and putting the card back if the save fails.
4. **Add deal** in each column.

**Done when** a card dropped anywhere is still there after a refresh, and the totals change as it lands.

### Phase 6: dashboard

1. The four figures, then the line and bar charts.
2. Funnel and open pipeline.
3. Follow-ups that can be marked done, and recent activity.

**Done when** every figure matches the data and the page matches the design.

### Phase 7: prove it

1. Finish the end-to-end tests and run `npm test`.
2. Use the whole app in a real browser at 1440px and 1280px, following the walkthrough under Proof. Fix what's found.
3. Update `docs/STATUS.md` with how to set up, run, test and reset the app.

**Done when** everything under Proof is ticked.

## Risks

Riskiest first.

| Risk | What we'll do |
|---|---|
| **Dragging saves the wrong place.** Positions shift when a card leaves its column, and two quick drags can save out of order | Keep the order logic in one tested function on each side. Send moves one at a time, in order. After the last one, reload the board from the backend |
| **A stage change overwrites something set by hand, or keeps something it shouldn't.** The edit form holds a probability and a close date whether or not the user touched them | The form sends only the fields the user changed, and the backend treats a field that was sent as deliberate. Choosing a stage in the form shows the new probability and date straight away, so what's saved is what was on screen |
| **Dates are wrong by a day.** Times are in UTC, but "today", late and overdue are local | The backend decides what "today" is, in `clock.py`, and sends late and overdue as part of each record. The frontend never reads a plain date as a UTC time. Tests fix the clock just before and after midnight |
| **Tests or a reset damage real data** | Tests always set `ACCOUNTABLE_DB` to a temporary file and use their own ports, from 8100 and 5273 up. The end-to-end tests refuse to reset a database outside the computer's temporary folder |
| **Resetting while the app is open.** Windows won't delete a file that's in use | The reset empties and refills the tables in one transaction and leaves the file in place |
| **New major versions behave differently from older examples** | Phase 1 proves the tools work together. If one doesn't, use its previous major version and note it here |
| **dnd-kit's main packages haven't been released since December 2024** | They accept React 19, and the replacement, `@dnd-kit/react`, is still before version 1. Dragging stays inside `features/pipeline`, so it can be swapped later |
| **The frontend opens before the backend is ready** | Show a loading state and try again for a few seconds before showing an error |
| **Mac, Linux and Windows differ** | No shell syntax in the npm scripts, and paths built with `pathlib`. We can only test on this Mac, so Windows and Linux stay unproven until someone runs them there |
| **Tests that cause an error on purpose fail the console check.** Chrome logs a console error for every failed request, including a 422 | A test names the errors it expects, by address and status, for that test only. Any other console error still fails it |
| **Playwright keeps its servers running for the whole run**, so a test can't restart them without breaking others | Tests that need a new database, a restart or a stopped backend start their own servers with `e2e/servers.ts`, which always stops them afterwards, even if the test fails. It must work on Windows too, where stopping a process can leave its children running |
| **The sample data makes tests brittle.** Its dates move every day | Backend tests make their own small sets of records. End-to-end tests look for what they added, or compare before and after |

### Decided against

- **Alembic for database changes.** The tables changed once before the MVP was merged, so that IDs are never reused. The one database made before that was upgraded by hand. Any other from before then has to be deleted, and is made again when the app starts. Add Alembic with the first change to the tables after the MVP.
- **Fractional card positions.** Renumbering a column is simpler, and columns are short.
- **Searching and sorting in the backend.** The spec has the browser do it.
- **A test-only reset route.** The tests run the same reset command as the user.
- **Tailwind or a ready-made component kit.** The design has its own small set of parts.
- **Separate files for database queries, or a repository layer.** Each `service.py` is short, and its queries are simple. Split one when its rules are hard to follow among the queries.
- **A `crm/` folder around the areas.** The CRM is all there is so far. Think again when a second part, such as invoicing, is added.

## Proof

### Backend tests

- [x] **Stages**: each stage's usual probability; one sent by hand is kept; one set earlier is replaced on the next move
- [x] **Close date**: Won and Lost set today; a date sent by hand is kept; a future date is refused; moving back out keeps the date
- [x] **Late**: yesterday is late, today isn't, no date isn't, a closed deal isn't
- [x] **Furthest stage**: rises, never falls, and isn't changed by Lost
- [x] **Stage history**: one entry per change of stage, none for a move within a column or a new deal
- [x] **Together or not at all**: a failure part-way through a stage change saves nothing
- [x] **Card order**: to the top, middle and bottom, in the same column and another; no gaps or repeats after a move, add, delete or edit
- [x] **Deleting**: each row of the table in spec 1.7
- [x] **Activities**: exactly one of contact and deal; stage changes can't be edited or deleted
- [x] **Timelines**: newest first; a contact's includes the entries of deals where they're the main contact, and no others
- [x] **Follow-ups**: yesterday is overdue, today is upcoming, done is gone; they stay when the deal closes
- [x] **Dashboard**: every figure worked out by hand for a small set, including a month with no sales, the 12-month edge and a lost deal in the funnel
- [x] **Checks**: each rule in spec 1.9, with its field and message
- [x] **Sample data**: covers every status, stage and industry spread the spec asks for; fills a new database once; a restart changes nothing; the reset restores it

### Frontend tests

- [x] Money and dates are formatted as the spec shows, with no change of day in any time zone
- [x] `DataTable`: search ignores case, sort goes both ways with empty values last, pages, and nothing found
- [x] Forms: only changed fields are sent, errors show beside their fields, and nothing typed is lost
- [x] Choosing a stage updates the probability and close date shown
- [x] `cardOrder.ts`: order and totals after every kind of move, and back to the start if a save fails
- [x] Delete dialogs give the right numbers
- [x] Empty lists, timelines and charts say so and offer the next step

### End-to-end tests

- [x] A new database opens on the dashboard, and every section has data
- [x] Changes are still there after a refresh, and after the backend is stopped and started
- [x] Organizations, contacts and deals: add, search, sort, edit, cancel a delete, delete
- [x] Filter contacts by status, together with a search, and follow the links between records
- [x] Add a contact and a deal from an organization's page, with the organization filled in
- [x] Delete a record from its own page, and land on its table
- [x] Open a record's address directly, and use the browser's Back button
- [x] Drag a deal to another column: its stage, probability and both sets of totals change, and the Deals list agrees
- [x] Drag a card up and down its own column, and move one by keyboard, then refresh
- [x] Add a deal from a column, and see a late deal marked in the table and on its card
- [x] A failed save puts the card back and says why
- [x] With the backend stopped, a page says so and offers to try again
- [x] Log, edit and delete an activity on a contact and on a deal
- [x] Mark a follow-up done from the dashboard and from a timeline
- [x] Mark a deal won, and see the dashboard's figures and recent activity change
- [x] The reset command brings back the sample data
- [x] No request leaves the computer, and there are no console errors except those a test expects

### By hand

One walkthrough in Chrome, as a salesperson would work:

- [x] Start from a new database with the documented commands
- [x] Add an organization, a lead there and a deal with them
- [x] Log a call with a follow-up for tomorrow, and find it on the dashboard
- [x] Drag the deal through each stage to Won, and check the dashboard after
- [x] Edit and delete one of each kind of record, reading every message
- [x] Turn off the internet, restart, and check the fonts and every screen
- [x] Use the app by keyboard alone: menu, a table, a form, a dialog and the pipeline
- [x] Compare all nine screens with the design at 1440px, and check them at 1280px
- [x] Find no errors in the browser's console
