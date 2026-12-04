---
name: triage
description: Turn tester feedback or new ideas into GitHub issues with labels and a milestone. Use when the user passes on feedback, reports a problem from testers, or lists features to add.
---

# Triage feedback into issues

1. Split the feedback into single problems or wishes. Check `gh issue list --state all --search "<words>"`
   for duplicates; comment on an existing issue instead of creating a second one.
2. For a problem, find the likely cause read-only (code, versions, which build testers run)
   and write it into the issue. Don't fix anything until the user says "start building".
3. Create each issue with `gh issue create`:
   - title: what the user sees or wants, not the fix;
   - body: what happened, likely cause, ideas, open questions for the user;
   - labels: one type (`bug` / `feature` / `polish` / `chore`), one or more `area: …`,
     `priority: high` if testers are blocked;
   - milestone: the one whose goal it serves (`gh api repos/{owner}/{repo}/milestones -q '.[].title'`),
     none if it's only an idea.
   Issues are public: no testers' names, quotes, emails or invite codes.
4. Reply with a short table (number, title, milestone) and the open questions.
