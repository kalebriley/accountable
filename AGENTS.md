# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/BRAND.md`: the look, for UI work
- `docs/STATUS.md`: what's done so far
- `docs/REVIEW.md`: how changes are reviewed before they merge

Update `docs/STATUS.md` when you finish a piece of work

## Tests

Run `npm test` before you call a piece of work finished. It runs all the backend, frontend and end-to-end tests, and fails if any test fails. If one does, fix the cause: don't skip, weaken or delete the test.

It starts everything it needs, so the app doesn't have to be running, and it never touches your data.
