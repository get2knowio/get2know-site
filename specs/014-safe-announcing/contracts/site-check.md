# Contract: Nothing Unannounced Leaves the CMS

Every site update keeps to this:

1. **`build:static` checks the finished files last**, after every step that changes them. Later specs that add a step must add it before the check.
2. **A finding, or a check that fails, stops the update.** `out/` is deleted, the exit code is not 0, and nothing is sent.
3. **`deploy-static` sends only a site that passed.** It needs the report that `build:static` leaves, and refuses one with findings. A replacement for this script (spec 015) must do the same.
4. **Pages get no links to drafts.** Anything read for a public page goes through `withPublishedLinks`.
5. **The export contains only images that a page references.**
6. **Findings stay in the CMS.** The log says how many there were, never which.
7. **Only a signed-in person publishes a project.** A new route that writes projects must go through the collection's hooks.

| Exit code | From | Meaning |
|---|---|---|
| 0 | both | Done |
| 3 | `build:static` | The check stopped the update |
| 4 | `deploy-static` | The site is live, but the redirect rules didn't update |
| other | both | Failed. The live site is unchanged |

Covered by `site-check`, `site-state`, `owner-publishes`, `published-links`, `prune-export-media`, `amplify-job` and `publish-pipeline` in `tests/unit/`.
