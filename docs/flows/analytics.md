# Traffic analytics

```tree
Legend: ① must read
① Analytics: a cookie-less beacon sends page views and Web Vitals, Analytics Engine keeps them with no address, a daily roll-up feeds the admin's stats
├── 1. Sent → every public page, the error pages too, starts the beacon after load; the admin has none → apps/web/src/shared/analytics/beacon.ts#startBeacon
│     started once per page load from apps/web/src/shared/layouts/BaseLayout.astro
│   ├── A page view → the path, the language and the external referrer, reduced to origin and path; only a page load can be a referral
│   ├── A page changed in place → one more page view, never a referral → apps/web/src/shared/analytics/beacon.ts#sendPageview ← see [[docs/router]]
│   ├── Web Vitals → CLS, FCP, INP, LCP and TTFB, one sample each per page load, with their rating, under the path the page loaded at
│   └── How → `sendBeacon`, which survives unloads, or a keepalive fetch; nothing is stored in the browser
├── 2. Received → `POST /api/track`, validated, answered 204 whether recorded or ignored → apps/api/src/modules/stats/stats.routes.ts#statsRoutes ← see [[docs/request]]
│   ├── The event → a page view or a vital, as one union; the language must be one the site knows → packages/validators/src/stats.ts#trackEventSchema
│   ├── From the request → the country Cloudflare saw, and the IP and user agent, only to hash them
│   └── Bots → known crawlers, headless browsers and Lighthouse are never counted → apps/api/src/modules/stats/stats.service.ts#track
├── 3. Anonymised → a visitor is a hash of IP and user agent, salted with the auth secret and the UTC day; the IP and user agent are dropped → apps/api/src/modules/stats/stats.service.ts ← see [[docs/flows/visitor-privacy]]
├── 4. Stored → one data point in the `ouzx_me_events` dataset, the referrer cut to its host; this module is the only place that knows which column holds what → apps/api/src/modules/stats/analytics.ts#writeEvent
├── 5. Rolled up → daily, at 00:15 UTC, yesterday's page views become rows of `daily_stat` → apps/api/src/modules/stats/stats.service.ts#rollup ← see [[docs/flows/scheduled]]
│   ├── Idempotent → a run for the same day overwrites its rows
│   ├── Bounded → only the thousand most viewed paths of a day are kept, in statements of 25 rows because D1 binds 100 parameters
│   └── The table → packages/db/src/schema/engagement.ts#dailyStat
├── 6. Queried → the admin reads totals, a daily series and the top ten pages from the table, and field vitals from the SQL API ← see [[docs/flows/admin]]
│   ├── Overview → apps/api/src/modules/stats/stats.service.ts#overview
│   ├── Vitals → the 75th percentile of each metric, weighted by the sampling interval → apps/api/src/modules/stats/stats.service.ts#webVitals
│   ├── The SQL client → empty results, logged once, when the token or account id is missing; an upstream failure is a 502 → apps/api/src/modules/stats/analytics.ts#query
│   └── Guarded → the `stats` permission, which every role has ← see [[docs/flows/auth]]
└── 7. Drawn → the stats page: 7, 30 or 90 days of views and visitors, the live count, the top pages and the vitals against Google's thresholds → apps/web/src/modules/admin/stats/stats-page.tsx#StatsPage
    ├── The meter → each day a column of LED segments lit in proportion to its views, the busiest day's top glowing hot; the numbers as a table for screen readers → apps/web/src/modules/admin/stats/traffic-chart.tsx#TrafficChart
    ├── The dashboard → the last seven days' views and visitors beside the live count → apps/web/src/modules/admin/dashboard.tsx#Dashboard
    └── The live count ← see [[docs/flows/live-visitors]]
```

Whole files, for a change outside the symbols the nodes name:

- `apps/web/src/shared/analytics/beacon.ts`
- `apps/api/src/modules/stats/stats.routes.ts`
- `packages/validators/src/stats.ts`
- `apps/api/src/modules/stats/stats.service.ts`
- `apps/api/src/modules/stats/analytics.ts`
- `packages/db/src/schema/engagement.ts`
- `apps/web/src/modules/admin/stats/stats-page.tsx`
- `apps/web/src/modules/admin/stats/traffic-chart.tsx`

## Sent

The beacon and the router start from one module script of the base layout, which runs once per page load: a page swapped in keeps it, so the router sends that page's view, and the Web Vitals keep the path the page loaded at.

## Anonymised

The visitor hash is the first 16 hex characters of SHA-256 over `BETTER_AUTH_SECRET`, the UTC day, the IP and the user agent. It counts unique visitors per day without a cookie, and cannot be linked across days or recomputed without the secret. Besides the beacon's own fields, the country is the only fact kept from the request.

## Stored

| Column | Page view | Vital |
| --- | --- | --- |
| blob1 | `pageview` | `vital` |
| blob2 | path | path |
| blob3 | language | metric name |
| blob4 | referrer host | rating |
| blob5 | country | country |
| blob6 | visitor hash | visitor hash |
| double1 | 1 | metric value |
| index1 | path (the sampling key) | path |

Counts must use `SUM(_sample_interval)`: Analytics Engine samples at high volume and records how many events each row stands for.

## Queried

The dataset is `ouzx_me_events` (`apps/api/cloudflare.config.ts`). The SQL API needs `CLOUDFLARE_ACCOUNT_ID` and the secret `ANALYTICS_API_TOKEN`; without the token stats and vitals stay empty (`docs/operations.md`).
