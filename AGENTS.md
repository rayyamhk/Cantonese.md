# AGENTS.md

> Quick-reference map for AI agents. For full details, follow the linked documents.

## Documentation Map

| Document                                         | What it covers                                             |
| :----------------------------------------------- | :--------------------------------------------------------- |
| [Technical Architecture](./docs/architecture.md) | Tech stack, feature folders, data model                    |
| [Development Guide](./docs/development.md)       | Local setup, build/test/CLI commands, validation checklist |
| [Code Style Guide](./docs/style-guide.md)        | Coding conventions, naming rules, import order             |
| [Deployment](./docs/deployment.md)               | Read before pushing `main` or requesting cantonese.md      |

## Boundaries

- **Always:** make each commit do one thing, so that it can be reviewed on its own
- **Always:** write a failing test before fixing a bug
- **Never:** loosen or delete a test to make it pass. If a test conflicts with the request, stop and say so
- **Never:** add to a README or `docs/` just because the code changed. Edit them where the change makes them wrong, or where a brief explanation helps a developer understand the code or find their way around it, such as how a ladder of 粵拼Ladder is made. Don't describe every file, screen or move. When something is removed, remove its text too

## Checks

Run `pnpm check` before finishing a change. `pnpm format` fixes the formatting problems it reports.

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage roles, recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
