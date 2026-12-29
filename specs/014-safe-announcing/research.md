# Research: Safe Announcing

## 1. Search the finished files

**Decision**: The check reads `out/` after everything else has run, not the code or the CMS queries.

**Rationale**: It also catches leaks nobody planned for: a name typed in a post, an image left behind, a later page that forgets to filter. It takes about a tenth of a second on today's site.

**How a name is matched**: the whole name with the same capitals, in the file as it is, in the file with HTML, script and address encodings undone, and with markup removed. That covers `Salt &amp; Light`, `Salt \u0026 Light` and `Blue <em>Lantern</em>`.

**What a draft may share**: a name, repository or image that also belongs to an announced project or a published page gives nothing away, so it is left out. Without this, copying a live project to start a new one would stop every update.

## 2. Telling "taken down" from "a draft saved over it"

**Decision**: Compare the entry's main row before and after the save.

**Rationale**: Payload hands its hooks the newest version, so both look like a published entry that became a draft. The main row changes only when the public copy does.

## 3. A lasting record of the live site

**Decision**: One row in the database holds what the last update put live, whether an update is owed, and the last result.

**Rationale**: It answers three requirements at once. A restart finds the update it owes (FR-015). Comparing the row with what is published shows what is out of date and what is still up after being taken down (FR-017, FR-019). A post is shared when it appears in the row for the first time (FR-016).

**Two copies of the code**: Next bundles the publish hook separately for the API and for the admin pages. The runner lives on `globalThis`, so there is only ever one.

**Alternatives considered**: The files in the container are lost when it is replaced, which is when a restart matters most.

## 4. The announced date

**Decision**: A date on the project, set on its first publish. The migration dates every project that is published, and any that a kept version shows was published once.

**Rationale**: Payload keeps the newest 100 versions, so old versions can't prove a project was never published. The date can't be cleared while the project is live, because it is public then.

## 5. Where to stop an assistant

**Decision**: A hook that turns every change made with a key into a draft, before Payload does anything with it, plus a second refusal just before the save.

**Rationale**: The key's tool applies a change to the live entry unless it asks for a draft, and it runs as the key's owner, so access rules can't tell the two apart. The route can: `req.payloadAPI` is `MCP`.

| The assistant sends | What happens |
|---|---|
| A change to a live project, called anything | Saved as a draft |
| Only "published", or "published" on a project that isn't live | Refused |
| Only "draft" on a live project | Refused |
| The announced date or the name switch | Ignored, and the old value stays |

## 6. When an update counts as live

**Decision**: Wait for Amplify to finish the deployment.

**Rationale**: Starting one only queues it. The deploy user's policy already allows reading the job. If the status can't be read, the update still counts as live, because it did start.

## 7. Today's homepage cards

**Decision**: Their text moved out of the browser code to the server, which passes on only the cards of published projects.

**Rationale**: Hiding a card in the browser would leave its text in the site's files.

## 8. Known limits

- The check can't read words inside a picture.
- The CMS server serves `/media/<file>` to anyone on its network who knows the exact file name, as before. The list of names now needs a sign-in, and the public site gets only the images its pages use.
- The homepage banner's description names the four projects drawn in it. They have all been announced.

## 9. Generating the migration

Run `migrate:create` with `NODE_ENV` unset, as in spec 013.
