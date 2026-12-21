---
description: Start an IDS feature branch and take reviewed work through a pull request to main.
---

# IDS Git workflow

Follow [AGENTS.md](../../AGENTS.md) for testing, UI and release requirements.
For `/git commit`, use the PR and squash-merge steps below. Respect any
narrower request, including review only, parking or no merge.

## Start or resume

Check the checkout, both remote URLs, local changes (including staged files)
and existing worktrees before editing. Use `BlindsidedGames/IdleDysonSwarm`
for branches and PRs. The examples assume that remote is `origin`.

```sh
git rev-parse --show-toplevel
git remote -v
git status -sb
git worktree list
git fetch origin main
```

Resume the task's existing checkout and PR if present. For a new task, replace
`save-picker` with a short descriptive slug and choose **one** path.

- Free primary checkout on `main` — run
  `git switch --no-track -c Matt/save-picker origin/main`.
- Busy checkout, unrelated edits or parallel work — run
  `git worktree add --no-track -b Matt/save-picker ../ids-save-picker origin/main`
  with an unused sibling path. Work in that directory for the rest of the task.

If already in a dedicated detached worktree, check its base and any local
commits before attaching a feature branch. Preserve existing work.

## Verify in IDS

Install locked dependencies with `npm ci` in a fresh checkout when needed.
Run `npm run dev` there for browser playtests. Use the URL Vite prints and
a distinct port for parallel previews. Use disposable profiles and fixture
saves. A separate directory does not isolate browser storage or native saves.
For platform-specific changes exercise the affected host where available.

Review the diff against fetched `origin/main`. Run relevant checks from
[Verify shared runtime](../../.github/workflows/verify-pr.yml). The only
approved automated test command is `npm run test:save-safety`. Record what
was checked in the game and any gaps. Keep generated builds, private saves
and credentials out of the PR.

## Integrate on sign-off

1. Recheck branch, status and remote. Stage only owned changes and review
   `git diff --cached` and `git diff --cached --check`. Commit with a concise
   conventional subject and explain the reason for the change.
2. Push the feature branch with upstream tracking. Open or reuse its PR to
   `main`. Include the change, rationale, verification and remaining risks.
3. Check the exact head, base, reviews, conflicts and CI. If either branch
   moves, review the combined result and repeat affected checks. Once ready,
   use `gh pr merge <number> --squash --match-head-commit <reviewed-sha>`.
4. Fetch `main`, verify the merged PR head and resulting commit on
   `origin/main`, and check the push workflow. Sync the primary checkout
   only when idle and safe, using a fast-forward only.
5. Follow `$finish` for requested cleanup. Check ownership, ignored files,
   active processes and branch tips first. Remove only this task's clean,
   idle linked checkout and verified merged branches. Preserve the primary
   checkout, other work and reusable local data.

Report the PR, merge SHA, verification and cleanup. If blocked, preserve
the work and give the checkout, branch, commit, pending edits and next step.
Releases follow the separate [internal release runbook](../../docs/platform/internal-release.md).
