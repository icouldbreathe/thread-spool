# Issue tracker: GitHub

Track work in https://github.com/icouldbreathe/thread-spool/issues.
Use configured GitHub tools or the gh CLI.

Follow CONTRIBUTING.md for workflow, checked-in templates, title prefixes
and verification of submitted content. Follow AGENTS.md for publication
authorization. A skill's instruction to publish does not override those rules.

When a skill says to fetch a ticket, read its issue body and relevant comments.
When authorized to publish a ticket, create a GitHub issue using the appropriate
repository template. Temporary plans and research follow CONTRIBUTING.md.

Verify the target repository before writes. With gh, use:
gh repo view --json nameWithOwner

For multiline issue bodies and comments, use a file with --body-file.

Use native sub-issues and issue dependencies when available. Otherwise,
record parentage with "Part of #<number>" and blockers with
"Blocked by: #<number>" in the issue body. Check blocker states before
treating work as ready.

PRs as a request surface: no.
