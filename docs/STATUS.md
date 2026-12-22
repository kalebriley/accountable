Phase 1 of the build is done: the backend, the frontend and the tests run together. The app is one page that shows whether it can reach its backend.

- **Intent**: agreed, in [intent.md](intent.md)
- **Spec**: agreed, in [spec.md](spec.md)
- **Design**: agreed, nine screens in Claude Design, [Accountable MVP design](https://claude.ai/artifact/Ko7MRBgq1SRCNa6a5u6mke). It's private to its owner
- **Plan**: agreed, in [plan.md](plan.md), in seven phases, with phase 2 split into 2a and 2b

## Build

- [x] Phase 1: a thin slice that runs
- [ ] Phase 2a: records and rules
- [ ] Phase 2b: dashboard figures and sample data
- [ ] Phase 3: the look and the three lists
- [ ] Phase 4: record pages and timelines
- [ ] Phase 5: pipeline
- [ ] Phase 6: dashboard
- [ ] Phase 7: prove it

Next: build phase 2a.

## Running it

You need Node 24 or later, uv and Google Chrome (for the tests). Run `npm install` once, then:

- `npm run dev` starts the app. Open http://127.0.0.1:5173. Ctrl+C stops it
- `npm test` runs all the tests. It uses its own ports, so the app can stay open
- `npm run seed` does nothing yet. It will reset the data from phase 2b
