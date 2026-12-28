# Handoff

<!-- Generated from the task files by `node scripts/agent/agent.mjs`. Don't edit by hand. -->

Work on other branches isn't shown here. `node scripts/agent/agent.mjs status` shows every branch.

## In progress

Nothing is in progress on this branch.

## Next actionable task

No task is ready. See what's waiting below, or ask Seth.

## Waiting on someone

- T-002 Decide where this app is published from: see `tasks/T-002.md`

## Recently completed

### T-001 Shared workflow for several AI tools

- Status: **complete** · level: advanced · owner: claude · branch: `task/T-001`
- Files: `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `ROADMAP.md`, `ARCHITECTURE.md`, `TESTING.md`, `agent.config.json`, `docs/ai-workflow.md`, `docs/rules/**`, `scripts/agent/**`, `.githooks/**`, `.github/**`, `.gitignore`
- Checks: 58a61e853559 · 2026-12-28T17:29Z · file check passed (17 files), workflow tests 13 passed
- Review: none

**Last entry: 2026-12-28T17:31Z · claude · complete**

- Done: Added the shared workflow used by all of Seth's projects
- Still open: A review by another provider or Seth, then Seth's decision to merge
- Test results: 58a61e853559 · 2026-12-28T17:29Z · file check passed (17 files), workflow tests 13 passed
- Files changed: .githooks/pre-commit, .githooks/pre-push, .github/pull_request_template.md, .github/workflows/agent-checks.yml, .gitignore, AGENTS.md, ARCHITECTURE.md, CLAUDE.md, GEMINI.md, ROADMAP.md, TESTING.md, agent.config.json, docs/ai-workflow.md, scripts/agent/agent.mjs, scripts/agent/agent.test.mjs, scripts/agent/init.mjs, scripts/agent/lib.mjs
- Next step: Another provider: check out task/T-001, read git diff origin/main...HEAD, run review --as <name>, then gate
