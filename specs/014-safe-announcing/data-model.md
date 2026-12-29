# Data Model: Safe Announcing

## Projects

| Field | Type | Rules |
|---|---|---|
| `announcedAt` | date | Set on the first publish. Can be cleared only after the project is taken down. Not copied to a duplicate |
| `nameAllowed` | checkbox | Off by default. Lets the name, and only the name, onto the site early. Hidden once the project is announced |

An assistant's key can change neither.

A project is **unannounced** when it isn't published and has no `announcedAt`.

## Site update (new global, `site-update`)

Hidden, and closed to REST, GraphQL and assistants. One field, `state`:

| Key | Meaning |
|---|---|
| `waitingSince` | An update is owed and hasn't started |
| `runningSince` | An update is under way, or was cut off by a restart |
| `lastRun` | `live`, `stopped` or `failed`; the step; start and end; the findings, if it was stopped |
| `lastLiveAt` | When the site was last updated |
| `live` | Every published entry in that update: collection, id, title, slug and when it was last changed |
| `toShare` | New posts to share once they are live |
| `shared` | Posts that were shared, or were public before this feature |

## Finding

| Key | Meaning |
|---|---|
| `kind` | `name`, `address`, `repository`, `image` or `unpublished-page` |
| `entry`, `title` | The entry that isn't public |
| `places` | Where it was found, in words, with the entry to open if there is one |

## Waiting list

Each item is `new` (never announced, or a post that isn't public), `withdrawn` (announced, then taken down) or `changed` (live, with edits waiting). What's next and About are in the list.
