# Browser regression CI

The main CI workflow runs the existing Playwright regression suite in Chromium
on pull requests and pushes to `main` and `Dev`. The separate Cross-browser
regressions workflow runs Firefox and WebKit weekly on Monday at 08:00 UTC and
can also be started manually. Scheduled runs use the repository default branch.

Each job installs the browser matching the locked Playwright dependency plus
its Linux system dependencies, then invokes `npm run test:browser:regressions`.
Jobs use one worker and a 45-minute limit to accommodate the exhaustive theme
and native-input matrices. CI rejects focused `test.only` cases.
CI retries a failing test once, recording a trace on that retry. Failed tests
capture screenshots. Available evidence is uploaded for 14 days even when a retry
passes. Capturing traces only on retry avoids slowing every matrix iteration.
Firefox and WebKit run independently so one failure does not cancel the other.

Run Chromium locally with `npm run test:browser:regressions`. Select another
installed browser using `PLAYWRIGHT_BROWSER=firefox` or `PLAYWRIGHT_BROWSER=webkit`.
In PowerShell, set `$env:PLAYWRIGHT_BROWSER = "firefox"` before running the command.
Install browsers with `npx playwright install` if needed.
For a local failure trace, append `-- --trace retain-on-failure` to the npm command.

Repository administrators can require `Browser regressions (Chromium)` in branch
protection after the workflow is merged. Workflow files do not change repository
branch-protection settings themselves.
