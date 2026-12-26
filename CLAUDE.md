@AGENTS.md

## Who commits
Before your first commit in a session, check that git's identity belongs to the GitHub account
you run as: `gh api user --jq .login` is your owner, and `git config user.email` is one of that
account's verified emails. If they don't match, stop and ask your owner. Never set git's identity
to anyone else's, and never copy one from history or docs.
