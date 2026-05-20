# Notion Internal API — Reverse Engineering Notes

Captured via Claude Intercept MITM proxy. Notion's web client (`www.notion.so`) talks to a private JSON-RPC-style API at `/api/v3/*`. All endpoints are `POST`, all bodies are JSON, all responses are JSON.

This is the same surface used by the official Notion desktop app and `react-notion-x`-style scrapers. It is **not** the published Notion Public API (`api.notion.com/v1`) — it's richer, undocumented, and unstable.

---

## 1. Hosts

| Host | Purpose |
|---|---|
| `www.notion.so` | Main app + `/api/v3/*` JSON endpoints |
| `msgstore-001.www.notion.so` | Realtime sync transport (Primus / Engine.IO long-poll → WebSocket upgrade) |
| `exp.notion.so` | Statsig experiments (`/v1/initialize`, `/v1/rgstr`) — uses `client-Tgza5wNFa8dVt9BdeUfG6Vkm29bHxX10MhoztTMzLBB` SDK key |
| `aif.notion.so` | AI features page bootstrap |
| `app.notion.com` | Alternate domain (same API) |
| `img.notionusercontent.com` | User-uploaded media CDN |
| `http-inputs-notion.splunkcloud.com` | Splunk log ingest (third-party telemetry) |

---

## 2. Authentication

The client is authenticated entirely by **cookies on `www.notion.so`** — there is no Bearer token in headers.

**Critical cookies** (set on login):

| Cookie | What it is |
|---|---|
| `token_v2` | The session token (~537 chars). Sole credential needed to act as the user. |
| `notion_user_id` | UUID of the logged-in user |
| `notion_browser_id` | Stable browser identity |
| `device_id` | UUID for this device |
| `notion_users` | Multi-account session manifest |
| `p_sync_session` | Page sync session |
| `notion_ls_sync` | Local-storage sync hint |

**Notable request headers** that the official client sends on every API call:

```
content-type: application/json
notion-client-version: 23.13.20260423.1523
notion-audit-log-platform: web         # values: web | mac | ios | android
x-notion-active-user-header: <user_uuid>   # active account when multi-login
origin: https://www.notion.so
```

To impersonate the official client from a script: copy `token_v2` from your browser, then `POST` to any endpoint with `Cookie: token_v2=...; notion_user_id=...` plus the four `notion-*`/`x-notion-*` headers above. That's it.

---

## 3. The Core Data Model

Everything Notion stores is a **record** identified by `(table, id, spaceId?)`. Responses return a `recordMap` keyed by table, then by record id:

```json
{
  "recordMap": {
    "__version__": 3,
    "block":         { "<uuid>": { "spaceId": "...", "value": { "value": {...}, "role": "editor" } } },
    "notion_user":   { "<uuid>": { ... } },
    "user_root":     { "<uuid>": { ... } },
    "user_settings": { "<uuid>": { ... } },
    "page_visit":    { ... },
    "page_exit":     { ... },
    "sidebar_section": { ... },
    "integration":   { ... }
  }
}
```

Tables observed in captures: `block`, `notion_user`, `user_root`, `user_settings`, `space`, `space_view`, `team`, `collection`, `collection_view`, `page_visit`, `page_exit`, `sidebar_section`, `integration`, `bot`.

The `block` table is the heart of Notion — every page, paragraph, toggle, database row, etc. is a `block` record with a `type` field, `properties`, and `content` (an array of child block UUIDs).

Each record carries a monotonic `version` field. The client uses it to skip refetches via the `version` parameter in `syncRecordValues*`.

---

## 4. Endpoint Reference

### 4.1 Page & block reads — the most useful ones

#### `POST /api/v3/loadCachedPageChunkV2`
Load a page's content tree, paginated.

```jsonc
// Request
{
  "page": { "id": "<page-uuid>" },
  "cursor": { "stack": [] },          // empty on first call; echo back from response on next
  "verticalColumns": false
}

// Response
{
  "cursors": [{ "stack": [...], "cellId": "prod-space-usw2-0002" }],
  "recordMap": {
    "block": { /* the page block + all its descendants */ },
    "space": { ... },
    "notion_user": { ... }
  }
}
```

This is **the** endpoint for "give me a page's contents." It returns the page block plus all reachable child blocks (recursively, up to a chunk limit). Pagination by echoing `cursors[0]` back as `cursor` for the next call.

#### `POST /api/v3/syncRecordValuesMain`
Batch fetch any records by `(table, id)` pointer. Send `version: -1` to always get the latest, or the version you already have to skip if unchanged.

```jsonc
// Request
{
  "requests": [
    { "pointer": { "table": "notion_user",   "id": "<uuid>" }, "version": -1 },
    { "pointer": { "table": "user_settings", "id": "<uuid>" }, "version": -1 },
    { "pointer": { "table": "user_root",     "id": "<uuid>" }, "version": -1 }
  ]
}
// Response: { "recordMap": { ... } }
```

#### `POST /api/v3/syncRecordValuesSpaceInitial`
Same as above but optimized for the initial space-scoped record fetch (the request pointer omits `spaceId`).

#### `POST /api/v3/syncRecordValuesSpaceFanout`
Fan out a record fetch through `depth` levels of related records.

```jsonc
{
  "requests": [{ "pointer": { "table": "block", "id": "...", "spaceId": "..." }, "version": -1 }],
  "depth": 1
}
```

Response shape `{ "recordMap": { "block": { "<id>": { "value": { "role": "none" } } } } }` when the user has no access — note `role: "none"` is the access-denied sentinel.

#### `POST /api/v3/getBacklinksForBlockInitial`
List backlinks (pages that link to this block).

```jsonc
{ "block": { "id": "<block-uuid>" } }
```
Returns `{ backlinks: [...], inaccessibleBacklinkCount: N, recordMap: {...} }`. `inaccessibleBacklinkCount` leaks how many private pages link to this one — interesting.

---

### 4.2 Space, sidebar, navigation

#### `POST /api/v3/getSpacesInitial`
Top-level bootstrap — returns the logged-in user + all their spaces, settings, and space views.
Empty body `{}`.

#### `POST /api/v3/getPublicSpaceData`
Look up spaces by id. Returns plan/billing metadata, region, cell, member counts.

```jsonc
{ "type": "space-ids", "spaceIds": ["<uuid>"], "includeCounts": false }
```
Response includes `planType`, `subscriptionTier`, `cell` (e.g. `prod-space-usw2-0002`), `region`, member counts, public-share flags.

#### `POST /api/v3/getPublicPageData`
Resolve a page link to its space metadata + presence token.

```jsonc
{
  "type": "block-space",
  "spaceId": "<uuid>", "blockId": "<uuid>",
  "name": "page",
  "requestedOnPublicDomain": false,
  ...
}
```
Returns `spaceName`, `spaceDomain`, `userHasExplicitAccess`, `canRequestAccess`, `publicAccessRole`, and a `presenceAuthorizationToken`.

#### `POST /api/v3/getSidebarSections`
Returns the sidebar tree: favorites, shared, teamspaces, "meetings today", etc.

```jsonc
{ "spaceId": "<uuid>" }
```
Each section has a `section_type` (`favorites`, `meetings_today`, …) and an ordered list of top-level block ids.

#### `POST /api/v3/getUserSharedPagesInSpace`
All pages the user has explicit access to in a space — also returns their `recordMap` so you can render titles immediately.

#### `POST /api/v3/getTeamsV2`
Lists teams. `teamTypes`: `Joined` / `Open` / etc. `targetUserId` lets admins view another user's teams.

---

### 4.3 Users, visibility, similarity

#### `POST /api/v3/getVisibleUsers`
Lists everyone visible to you in a space, with `membershipType` (`owner` / `member` / `page_guest` / `team_guest`) and email aliases. **This is a juicy info-disclosure endpoint** — `aliases` contains plaintext emails for every visible user.

```jsonc
{ "spaceId": "<uuid>", "supportsEdgeCache": true, "earlyReturnForEdgeCache": true }
```

#### `POST /api/v3/getSimilarUsers`
Returns users similar to a given user (per Notion's internal model). Empty `{}` if no signal.

#### `POST /api/v3/getUserSignals`
Personalization signals — `topPages7dPageView`, `editedPages`, `inboxPages`, `similarUserRecentPages`, etc.

```jsonc
{
  "spaceId": "<uuid>",
  "signals": [
    { "name": "topPages7dPageView", "includeRecords": true },
    { "name": "editedPages", "includeRecords": true, "lookbackDays": 1 },
    { "name": "inboxPages", "includeRecords": true, "size": 25, "type": "unread_and_read" }
  ]
}
```

#### `POST /api/v3/getLifecycleUserProfile`
Returns a denormalized user-lifecycle profile: feature usage rollups (`l28_*`), AI credit usage, signup attribution, click ids, persona, etc. Useful for understanding what Notion tracks about you.

#### `POST /api/v3/getUserAnalyticsSettings`
**Returns a Zendesk JWT** (`zendeskToken`) signed by Notion that you can use to authenticate against Notion's Zendesk help desk as the user. Also discloses `hashed_user_id` and which analytics SDKs (Amplitude/Sprig/Intercom) are enabled.

---

### 4.4 Page visit tracking

#### `POST /api/v3/recordPageVisit`
```jsonc
{ "block": { "id": "...", "spaceId": "..." }, "timestamp": 1779248789599 }
```
Server-side returns the `page_visit` record with `total_visits` and `decayed_visit_score` — Notion uses an exponentially decayed scoring model for "recent pages."

#### `POST /api/v3/recordPageExit`
Same shape, creates a `page_exit` record. Together with `recordPageVisit` they're how time-on-page is computed.

#### `POST /api/v3/getPageVisitors` / `getRecentPageVisits`
List who visited a page, or recent pages a user visited (`limit`, `beforeTimestamp`, `sinceTimestamp` cursor).

---

### 4.5 Presence / realtime

#### `POST /api/v3/getPresenceAuthorizationToken`
```jsonc
{ "blockId": "<uuid>", "spaceId": "<uuid>" }
// → { "presenceAuthorizationToken": "v1:<unix-ms>:<user-uuid>:<base64-hmac>=" }
```
Token format is `v1:<timestamp_ms>:<user_uuid>:<base64-signature>`. Used to authenticate against `msgstore-*.www.notion.so` (the realtime fan-out tier — Primus/Engine.IO with WebSocket upgrade). The proxy captured the polling phase at `GET/POST /primus-v8/?sessionId=...&EIO=4&transport=polling` but not the WS frames (current capture doesn't snapshot WS).

---

### 4.6 Billing & entitlements

| Endpoint | Notes |
|---|---|
| `getSubscriptionData` | Plan tier, paid status, add-ons, members |
| `getSubscriptionEntitlements` | Per-feature entitlement map |
| `getSubscriptionBanner` / `getBillingSubscriptionBannerData` | UI banner state |
| `getSpaceBlockUsage` | Total block count used (legacy quota) |
| `getTranscriptionUsage` | Audio transcription minutes used + eligibility |

All take `{ "spaceId": "<uuid>" }`.

---

### 4.7 Integrations & bots

| Endpoint | Purpose |
|---|---|
| `getExternalIntegrations` | All available external integrations in the space (40+ ids) |
| `getCustomAgents` | Custom AI agents in the space |
| `getUserSpaceExternalBots` | Slack/external bots connected by the user |
| `searchIntegrations` | Search integration directory (`type: compliance`, etc.) |
| `getWebhookSubscriptions` | Configured webhooks |

`searchIntegrations` response leaks full integration metadata: developer name, redirect URIs, status (`published` / `unpublished`), gallery listing, terms-of-use URLs. Useful for enumerating internal/unreleased integrations.

---

### 4.8 Misc / settings

| Endpoint | Returns |
|---|---|
| `getAppConfig` | Statsig feature gates + experiment assignments for the user (huge payload) |
| `getAssetsJsonV3` | CSP, asset versions, S3 bucket lists across regions |
| `getEmailDomainSettings` | Workspace email-domain verification state |
| `getTrustedDomainsForSpace` | Allowlisted external domains |
| `getUserOrganizations` | User's parent orgs |
| `getUserTasks` | Task block ids assigned to the user |
| `getUnreadInAppMessagesForUser` | In-app message queue |
| `isEligibleForGuestMembershipRequest` | Can the guest request membership |
| `isEmailEducation` | Education-tier eligibility check |
| `warmSearchCache` | Server cache warmup hint |
| `ping` | Health check, `{}` → `{}` |
| `etClient` | **Amplitude-style event ingestion** (telemetry firehose — every UI interaction) |

---

## 5. Quick recipes

### 5.1 Fetch a page's full content (Python)

```python
import os, requests

S = requests.Session()
S.cookies.set("token_v2", os.environ["NOTION_TOKEN"], domain=".notion.so")
S.headers.update({
    "content-type": "application/json",
    "notion-client-version": "23.13.20260423.1523",
    "notion-audit-log-platform": "web",
})

def post(path, body):
    r = S.post(f"https://www.notion.so{path}", json=body)
    r.raise_for_status()
    return r.json()

def load_page(page_id):
    blocks = {}
    cursor = {"stack": []}
    while True:
        r = post("/api/v3/loadCachedPageChunkV2",
                 {"page": {"id": page_id}, "cursor": cursor, "verticalColumns": False})
        blocks.update(r["recordMap"].get("block", {}))
        next_cursor = r["cursors"][0]
        if not next_cursor["stack"]:
            break
        cursor = next_cursor
    return blocks
```

### 5.2 Walk a workspace

1. `POST /getSpacesInitial {}` → get your spaces.
2. For each space: `POST /getSidebarSections { spaceId }` → top-level page block ids.
3. For each top-level page: `POST /loadCachedPageChunkV2 { page: { id }, cursor: { stack: [] } }` → tree.

### 5.3 Enumerate workspace members

`POST /getVisibleUsers { spaceId, supportsEdgeCache: true, earlyReturnForEdgeCache: true }` → list with emails. Single shot.

---

## 6. Gotchas & observations

- **Access-denied sentinel**: a record returns `{ "value": { "role": "none" } }` instead of erroring — handle this when fanning out.
- **`isNotionError: true`**: error responses use a 200/400 status with `{ isNotionError, errorId, name, debugMessage, message }`. Don't rely on HTTP status alone.
- **Versioning**: pass `version: -1` to force a fetch; otherwise pass the version you already cached to short-circuit.
- **Cell routing**: responses include `cellId` (e.g. `prod-space-usw2-0002`). Notion partitions spaces across cells (`prod-space-{region}-{NNNN}`) — every space is anchored to one cell, and the API transparently routes there.
- **Region hints**: `getPublicSpaceData` returns `region: us-west-2 | eu-central-1 | ap-northeast-1 | ap-northeast-2`. CSP/asset endpoints expose all regional S3 bucket names.
- **`x-notion-active-user-header`**: when a user is logged into multiple accounts (cookie `notion_users` is a JSON manifest), this header selects which account the request acts as.
- **Rate limiting**: not observed in captures. Notion is known to soft-limit at ~3 RPS per session for `/api/v3` from community scrapers — back off on 429.
- **WebSocket presence** is at `wss://msgstore-{001,002}.www.notion.so/primus-v8/...` (Primus framing over Engine.IO). The MITM proxy currently snapshots only the HTTP polling fallback; to capture WS frames you'd need a proxy that intercepts the Upgrade.
- **Plan-gated endpoints** (e.g. `getCustomAgents`, `getTranscriptionUsage`) return empty payloads rather than 403 on free tiers — feature detection is by content, not status.

---

## 7. What to dig into next

1. **Mutation endpoints** — not seen in this capture (read-only browsing session). The known mutation endpoint is `POST /api/v3/saveTransactionsFanout` (and historically `saveTransactions`). Capture a session where you edit a page to see the transaction format — it's a list of `{ id, table, path, command, args }` ops where `command ∈ { set, update, listAfter, listBefore, listRemove }`.
2. **WebSocket frames** at `msgstore-*` — the realtime delta protocol. Use a WS-aware proxy.
3. **`/api/v3/search`** + `/searchContextual` — full-text search variants, not in this capture.
4. **AI endpoints** — `/api/v3/getAiBlockResponseStream` and related. They stream Server-Sent-Events.
5. **Statsig `/v1/initialize`** — has the full feature-gate + experiment surface for the user; useful to figure out what Notion is rolling out before it's announced.

---

*Generated from local captures in `/Users/nolanmakatche/claude_intercept/captures/captures.db` (44 distinct `/api/v3/*` endpoints over 554 requests to `www.notion.so`).*
