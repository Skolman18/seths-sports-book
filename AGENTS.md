# Seth's Sports Book

A 2027 NFL Draft board ranker and a College Football Top 25 builder. `README.md` is the full description.

- This copy never reads or writes the Google Sheet, and has no credentials, analytics or backend. Keep it that way.
- Don't edit `data/players.json` by hand. Sort by `consensusAvg`, not rank number (`data/notes.md` says why).
- Never wipe someone's saved rankings without asking them.
- Team logos are never recolored.

<!-- AGENT-WORKFLOW:START (shared by every project; `agent.mjs init` rewrites this part) -->

## Start here

Several AI tools take turns on this repo: Codex, Claude Code, Antigravity, OpenCode and local Ollama models. GitHub is the only shared memory, so work that isn't pushed doesn't exist for the next tool.

1. `node scripts/agent/agent.mjs status` shows every task, who has it and what's next.
2. `node scripts/agent/agent.mjs claim T-012 --as codex` takes a task in its own branch and folder, and prints its brief. To continue someone else's, use `resume`. Both tell you which `docs/rules/` files to read, if any.
3. Read the brief, the rule files it names and the files the task lists. Use `ARCHITECTURE.md` to find anything else. Don't scan the whole repo.
4. Work in small commits. After each finished step, run `handoff --status active` so nothing is lost if you're cut off.
5. `verify`, then `handoff`. When you're close to your usage limit, hand off first, as `paused`.

Commands and model choice: `docs/ai-workflow.md`. Tests: `TESTING.md`.

**Asked for something in chat with no task?** Make one and start it in one step: `new "Title" --level intermediate --files "path/a, folder/**" --goal ".." --done ".." --as codex`.

## Rules for every tool

- **Seth decides.** Only Seth approves merging to `main`, publishing, and anything that costs money. "Push live" means merge and publish; until he says it, stop at a draft pull request.
- **Keep what works.** Don't change features, looks, data or structure the task didn't ask for. If you spot something else, add a task for it.
- **Stay in your files.** Change only what the task's `files` line covers. If it must grow, edit the line and check `status` for overlap.
- **Never erase others' work.** No force pushes, no rewriting pushed commits, no deleting another tool's branch or folder, no pushing to `main`.
- **Passing checks only.** `gate` must pass before a pull request is called ready. Report failures as they are; never skip, delete or loosen a test to get a pass.
- **A second opinion on anything that matters.** Changes to dependencies and settings, checks and these rules need a review by a different provider, or by Seth. The builder never reviews its own work.
- **Nothing that costs money.** No paid APIs, paid packages, new subscriptions, credit top-ups or usage-based overflow. At a limit, hand off instead.
- **No private data, no secrets.** Never put passwords, keys or anyone's private information in code, tests, tasks, commits, pull requests or an AI chat. Use made-up data only.

<!-- AGENT-WORKFLOW:END -->
