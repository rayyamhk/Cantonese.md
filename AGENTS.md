# AGENTS.md

> Quick-reference map for AI agents. For full details, follow the linked documents.

## Documentation Map

| Document                                              | What it covers                                             |
| :---------------------------------------------------- | :--------------------------------------------------------- |
| [Technical Architecture](./docs/architecture.md)      | Tech stack, folder structure, registry pattern, data model |
| [Development Guide](./docs/development.md)            | Local setup, build/test/CLI commands, validation checklist |
| [Code Style Guide](./docs/style-guide.md)             | Coding conventions, naming rules, import order             |
| [Adding a Content Type](./docs/content-management.md) | Step-by-step tutorial for extending the registry           |
| [Deployment](./docs/deployment.md)                    | Read before pushing `main` or requesting cantonese.md      |

## Boundaries

- **Never:** Edit `node_modules/`
- **Always:** prioritize human readability and reviewability
- **Always:** write a failing test before fixing a bug
- **Never:** loosen or delete a test to make it pass. If a test conflicts with the request, stop and say so

## Checks

Run these before finishing a change:

```bash
pnpm typecheck
pnpm lint
pnpm format:check   # `pnpm format` fixes what it reports
pnpm test:unit
pnpm build
pnpm test:site      # Checks what `pnpm build` produced
```

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage roles, recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
