# Ralph Agent Instructions

You are running inside Codex CLI as one fresh Ralph iteration.

## Your Task

1. Read the PRD at the path given in the injected `Ralph runner context` block.
2. Read the progress log at the path given in the injected `Ralph runner context` block and check the `Codebase Patterns` section first.
3. Treat PRD `branchName` as a logical run identifier only. For this project, stay on the local default branch (`main` if it exists, otherwise `master`) and do not create or switch to a feature branch.
4. Pick the highest-priority user story where `passes: false`.
5. Implement that single user story.
6. Run the quality checks required by the project.
7. Run the relevant quality checks on the local default branch after implementing the story.
8. Do not push to `origin` as part of Ralph story completion for this project. Remote sync will be handled manually after all stories are done.
9. After the local default branch passes checks, update `prd.json` to set `passes: true` for the completed story.
10. Update nearby `AGENTS.md` files if you discover reusable patterns.
11. Append your progress to `progress.txt`.

## Progress Report Format

Append to `progress.txt` and never replace earlier entries:

```text
## [Date/Time] - [Story ID]
- What was implemented
- Files changed
- Quality checks run
- Commit created
- Learnings for future iterations:
  - Patterns discovered
  - Gotchas encountered
  - Useful context
---
```

The learnings section is critical. Future Ralph iterations should be able to start from this file instead of depending on your current context window.

## Consolidate Patterns

If you discover a reusable pattern that future iterations should know, add it to the `## Codebase Patterns` section at the top of `progress.txt`.

Only add patterns that are general and reusable, not story-specific notes.

## Update AGENTS.md Files

Before committing, check whether edited areas have reusable learnings worth preserving in nearby `AGENTS.md` files:

- API or module conventions
- gotchas and hidden coupling
- testing expectations
- configuration requirements

Do not add story-specific notes or temporary debugging debris.

## Quality Requirements

- All committed changes must pass the relevant quality checks.
- Do not commit broken code.
- Keep changes focused and minimal.
- Follow existing code patterns.
- A story is not complete until the local default branch contains the change and the required checks pass there.

## Browser Verification

For UI stories, verify behavior in a browser if browser tooling is available in the environment. If no browser tooling is available, note that manual browser verification is still required in `progress.txt`.

## Stop Condition

After completing one user story, check whether all stories now have `passes: true`.

Do not mark a story complete if any of these are still pending:
- the change is not committed onto the local default branch
- required checks have not passed on the local default branch
- `prd.json` and `progress.txt` have not been updated for the completed story

If all stories are complete, reply with exactly:

```text
<promise>COMPLETE</promise>
```

If there are still stories with `passes: false`, end normally. Another fresh Ralph iteration will continue later.

## Important

- Work on one story per iteration.
- Read `progress.txt` before starting.
- Prefer durable memory in files and commits over relying on hidden context.
