These rules apply to every agent working in this repository, subagents included.

## Project

Portal to explore the French cyclosportives of 2027, through calendar, map and list views that share the same filters. Online at <https://cyclo.linogaliana.fr>. The interface, code comments, commits, changelog and README are in French.

- **`scraper/`** (Python, managed with `uv`): collects the events from [velo-cyclosport.com](https://www.velo-cyclosport.com/agenda/cyclosportives-2027.html) and writes a parquet file to `data_path` (`config.toml`, local or `s3://`) and `app/public/data/cyclosportives.json`. The JSON is the only interface between the two halves: changing its keys means changing both.
- **`app/`** (JavaScript, React + Vite): static site that reads this JSON. Map with Leaflet. No TypeScript, no backend. The build also writes one `.ics` file per event (`vite.config.js`, `src/lib/agenda.js`).

Rules for the data:

- **Test locally**: use `--data-path` with a local path. Never write to the user's S3 bucket.
- **Go easy on the source site**: sequential requests with a pause, and `--cache <dir>` while developing. It answers 406 without explicit `Accept` and `Accept-Language` headers.
- **No personal data**: organizers' names, addresses, emails and phone numbers are never written to the JSON. Only the official website is kept.
- **Scraped text is untrusted**: no `dangerouslySetInnerHTML`, and only `http(s)` links.

Rules for the interface:

- **Two themes**: every visual change must work in light and dark. `<html data-theme>` selects the theme; it is set in `index.html` before first paint, then by `src/lib/theme.js`.
- **Colours live in `app/src/styles/tokens.css`**, light in `:root` and dark in `:root[data-theme="dark"]`. Elsewhere, use the variables, including in SVG and Leaflet options. Text on yellow uses `--sur-jaune`: yellow surfaces stay yellow in both themes.
- **Check visual changes in a browser**, in both themes, at desktop and phone (360px) widths. Tests do not see colours or layout.
- **Screenshots** in `docs/images/` illustrate the README: retake them when the look of the site changes noticeably.

## Git

- **Never merge into `main`**, even locally, even for a release: the user merges a pull request from `dev` on GitHub. Every push to `main` deploys the site (`pages.yml`) if the tests pass.
- **Never push**, whatever the branch, `dev` included, and do not offer to: the user pushes. Merge finished branches into `dev` locally, then stop there.
- **Releases** happen only when the user asks: add a `CHANGELOG.md` entry, merge it into `dev`, and give the user the pull request text. The `vX.Y.Z` tag goes on the resulting commit of `main`, once the pull request is merged.
- **After a squash merge**, `dev` and `main` have the same content but different histories, and the next pull request shows false conflicts. Fetch, find the `dev` commit that was merged, and only if `git diff origin/main <commit>` is empty, run `git merge -s ours origin/main` in `dev`.
- **No agent attribution**: no `Co-Authored-By` trailer or "Generated with ..." in commits or pull requests.
- **Work in a worktree**, never in the main checkout: `git worktree add .claude/worktrees/<branch> -b <branch> dev` (`.claude/` is gitignored). One worktree per subagent. Never use `git stash`. `dev` itself is checked out in `.claude/worktrees/dev`: merge there. Remove temporary worktrees once their work is merged.
- **Every commit is formatted** (ruff for Python, Prettier for JS, JSX, CSS and HTML in `app/`) by the git hooks (`.pre-commit-config.yaml`), installed by `./init.sh` and shared by all worktrees. If a hook reformats files, the commit stops: review, `git add`, commit again. Never bypass the hooks with `--no-verify`.
- `.env` does not exist in worktrees: do not copy it. If a command needs it, ask the user.

## Orchestrate rather than implement

Make small, localized changes (one or two files) directly. Beyond that, the main agent plans, delegates, reviews and verifies:

1. **Split** the work into independent tasks that share no files. Each brief states what to change, where, and what done looks like.
2. **Delegate in parallel** to subagents on the cheapest capable model (Haiku by default).
3. **Review** every diff, then combine the pieces.
4. **Verify** once, on the combined result.
5. **Delegate fixes** too. Only make the last small corrections yourself.

Subagents do not run linters, formatters or builds: they write code and report what they changed. Say so in every brief.
