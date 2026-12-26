From Mateo's <role> agent.

## Summary
## Linked issues
Closes #n
## Changes
## Test evidence
<exact commands and key result lines: pass/fail/skip counts, real-example numbers tested>
## Tentative values
## "Still to decide" items hit
## Needs from Mateo
<anything this PR needs that agents can't do. Otherwise write "nothing". Also open a needs-mateo issue and tell the lead.>
- Migration to run on RDS (and the local animind database), and whether it goes before the deploy:
- New environment variable or secret (name only, never the value):
- New AWS permission or resource:
- Docker image change (for example ffmpeg):
- Bigger container (CPU or memory):
## New libraries
<library: why. Also a line in docs/tech-stack.md. Otherwise none.>
## Shared files touched
<file: one-line reason. The reviewer adds needs-all. Otherwise none.>
## Questions for Mateo
<each with the default used. Send each one to the lead, who asks Mateo in chat. Don't ask Mateo to reply here.>
## Screenshots
<for UI changes: folders and key files of the before/after sets (1440px and 768px), one
line each on what it shows, and what you checked. Local only, not uploaded. Otherwise N/A.>

## Checklist
- [ ] All checks in AGENTS.md Commands pass, with no skipped tests
- [ ] Real-example tests for anything touched pass
- [ ] Nothing breaks a Non-negotiable in AGENTS.md
- [ ] "Needs from Mateo" is filled in or says "nothing"
- [ ] No secrets or .env files, no AI attribution
