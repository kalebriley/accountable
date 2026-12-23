The MVP is built and checked: dashboard, organizations, contacts, deals and pipeline, on this computer with its own database.

- **Intent**: agreed, in [intent.md](intent.md)
- **Spec**: agreed, in [spec.md](spec.md)
- **Design**: agreed, nine screens in Claude Design, [Accountable MVP design](https://claude.ai/artifact/Ko7MRBgq1SRCNa6a5u6mke). It's private to its owner
- **Plan**: agreed, in [plan.md](plan.md), in seven phases, with phase 2 split into 2a and 2b

## Build

- [x] Phase 1: a thin slice that runs
- [x] Phase 2a: records and rules
- [x] Phase 2b: dashboard figures and sample data
- [x] Phase 3: the look and the three lists
- [x] Phase 4: record pages and timelines
- [x] Phase 5: pipeline
- [x] Phase 6: dashboard
- [x] Phase 7: prove it
- [x] Restructure: the backend has one folder per area, and the pipeline page and API queries are split up. The app behaves the same
- [x] Match the design: every screen measured against the mockup and corrected
- [x] Narrow windows: the app works from 480px wide, and `e2e/layout.spec.ts` checks it. Phones still need a design of their own
- [x] Motion: small animations on every page, off when the computer is set to reduce motion
- [x] Review: the whole branch was reviewed against [REVIEW.md](REVIEW.md), and everything it found is fixed, with a test for each bug
- [x] Pull request feedback: six bugs fixed, each with a test: reused IDs, mistyped amounts, closing a dialog during a delete, no undo on the dashboard, deleted records remembered, and moves waiting behind a failed one. These changes were reviewed too
- [x] More pull request feedback: four bugs fixed, each with a test: a delete asks again if what goes with it has changed, even at the last moment, pipeline totals don't depend on the order of the cards, a partly filled in date is refused, and a page left open overnight loads the new day's figures

Next: nothing is planned. It has only been run on a Mac, so Windows and Linux are still to be tried.

## Running it

You need Node 24 or later, uv and Google Chrome (for the tests). Run `npm install` once, then:

- `npm run dev` starts the app. Open http://127.0.0.1:5173. Ctrl+C stops it
- `npm test` runs all the tests and checks the types. It uses its own ports, so the app can stay open
- `npm run seed` resets everything to the sample data. The app can stay open: refresh the page afterwards

The data is in `data/accountable.db`. It's filled with the sample data the first time the app starts.
