@AGENTS.md

## Claude Code only

- Your name in task commands is `claude`.
- `docs/rules/` files load only when you read them. Read the ones the brief names; don't import them here.
- In a cloud session with one checkout, use `claim T-012 --as claude --here`.
- Subagents each start cold and cost the most. Use one only when Seth asks for it.
- To read another tool's work, review the diff (`git diff origin/main...HEAD`), not the whole repo.
