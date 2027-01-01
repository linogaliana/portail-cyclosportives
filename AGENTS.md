These rules apply to every agent working in this repository, subagents included.

## Project

Portal to explore the French cyclosportives of 2027, through a calendar view and a map view that share the same filters. The interface is in French.

- **`scraper/`** (Python, managed with `uv`): collects the events from [velo-cyclosport.com](https://www.velo-cyclosport.com/agenda/cyclosportives-2027.html) and writes a parquet file to `data_path` (`config.toml`, local or `s3://`) and `app/public/data/cyclosportives.json`. The JSON is the only interface between the two halves: changing its keys means changing both.
- **`app/`** (JavaScript, React + Vite): static site that reads this JSON. Map with Leaflet. No TypeScript, no backend.

Rules for the data:

- **Test locally**: use `--data-path` with a local path. Never write to the user's S3 bucket.
- **Go easy on the source site**: sequential requests with a pause, and `--cache <dir>` while developing. It answers 406 without explicit `Accept` and `Accept-Language` headers.
- **No personal data**: organizers' names, addresses, emails and phone numbers are never written to the JSON. Only the official website is kept.
- **Scraped text is untrusted**: no `dangerouslySetInnerHTML`, and only `http(s)` links.

## Git

- **Never merge or push to `main`** outside a release: every push to `main` deploys the dashboard (`pages.yml`) and publishes the Docker image (`docker.yml`). Finished branches are merged into `dev`.
- **Never push without the user's explicit approval**, whatever the branch, `dev` included. Commit and merge into `dev` locally, then ask. An approval covers one push, not the following ones.
- **Releases** happen only when the user asks: add a `CHANGELOG.md` entry, merge `dev` into `main`, tag `vX.Y.Z`.
- **No agent attribution**: no `Co-Authored-By` trailer or "Generated with ..." in commits or pull requests.
- **Work in a worktree**, never in the main checkout: `git worktree add .claude/worktrees/<branch> -b <branch> dev` (`.claude/` is gitignored). One worktree per subagent. Never use `git stash`.
- **Every commit is formatted** (ruff for Python, Prettier for JS, JSX and CSS in `app/`) by the git hooks (`.pre-commit-config.yaml`), installed by `./init.sh` and shared by all worktrees. If a hook reformats files, the commit stops: review, `git add`, commit again. Never bypass the hooks with `--no-verify`.
- `.env` does not exist in worktrees: do not copy it. If a command needs it, ask the user.

## Orchestrate rather than implement

Make small, localized changes (one or two files) directly. Beyond that, the main agent plans, delegates, reviews and verifies:

1. **Split** the work into independent tasks that share no files. Each brief states what to change, where, and what done looks like.
2. **Delegate in parallel** to subagents on the cheapest capable model (Haiku by default).
3. **Review** every diff, then combine the pieces.
4. **Verify** once, on the combined result.
5. **Delegate fixes** too. Only make the last small corrections yourself.

Subagents do not run linters, formatters or builds: they write code and report what they changed. Say so in every brief.
