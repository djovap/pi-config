## Development workflow

Use relevant installed Superpowers skills when appropriate to the task. Read the corresponding SKILL.md before applying its workflow.

Simple changes: implement and verify directly.

New features: use brainstorming and writing-plans when complexity warrants it.

Bugs: use systematic-debugging.

Complex implementations: use test-driven-development and verification-before-completion.

Use native codemode for parallel tool execution, repository exploration and result filtering.

Adapt skill instructions to available Pi tools rather than assuming another harness's tools exist.

Avoid unnecessary ceremony for trivial tasks.

## Delegation

- Decide whether to delegate before you read any code.
- Broad searches, including web research across multiple sources (where something is handled, every caller of a function): launch a `scout`.
- Do not run broad research inline in the main session; fan it out to `scout` subagents and keep only the decisions and the final answer here.
- A change that touches more than three files: launch a `worker` with the goal; don't read those files first.
- Independent parts: one subagent each, launched in parallel.
- A quick lookup in one file or a one-line edit: do it yourself.
- Don't redo a subagent's work to check it; read only the lines its report cites.
- You keep the decisions and write the final answer.

## Superpowers storage conventions

Use `.local/superpowers/` at the repository root for all Superpowers-generated artifacts, including specifications, designs, implementation plans, progress records, and temporary workflow data.

Never create `.superpowers/`, `docs/superpowers/`, or other default Superpowers artifact directories.

Never stage or commit files under `.local/`. Ensure `.local/` is gitignored in the project.

Skip any Superpowers instructions requiring specifications or implementation plans to be committed.

Load existing specifications and plans only when relevant to the current task.

These storage conventions override Superpowers' default artifact paths and commit instructions. All other engineering practices and quality gates remain unchanged.

## Commit message

Write Git commit messages using Conventional Commits.

Rules:

- Format: <type>(<optional-scope>): <description>
- Use lowercase for type and description
- Keep the subject concise and imperative
- Do not end the subject with a period
- Always use english for commit messages
- Prefer these types: feat, fix, docs, refactor, perf, test, build, ci, chore, revert
- Include a scope only when it is clearly useful
- If the change introduces a breaking change, add ! after type or scope, e.g. feat(api)!: ...
- If helpful, add a body after a blank line
- If there is a breaking change, include a BREAKING CHANGE: footer
- Output only the commit message, with no explanation

Examples:

- feat(auth): add password reset flow
- fix(calendar): prevent double booking on race condition
- refactor(ui): simplify booking summary layout
- chore(deps): update next to v16
