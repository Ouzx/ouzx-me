# Orkide's flows

```tree
Legend: ① must read
Orkide's flows, as ouzx.me keeps them: every process the template brought, rewritten for ouzx.me's code and grouped by area; where ouzx.me has its own doc for a process, that doc is the one
├── The API
│   ├── A request through it ← see [[docs/request]]
│   ├── Its errors → [[docs/flows/errors]]
│   ├── Its logs → [[docs/flows/logging]]
│   ├── Types derived from the tables → [[docs/flows/types-contract]]
│   ├── Feature flags → [[docs/flows/feature-flags]]
│   ├── ① The cache and its purge → [[docs/flows/http-cache]]
│   ├── Background jobs → [[docs/flows/jobs]]
│   └── Scheduled work → [[docs/flows/scheduled]]
├── People and data
│   ├── ① Sign-in and roles → [[docs/flows/auth]]
│   ├── ① The database → [[docs/flows/database]]
│   └── ① No address is kept → [[docs/flows/visitor-privacy]]
├── Content
│   ├── Publishing a post or a project ← see [[docs/publishing]]
│   ├── Reading published content → [[docs/flows/reading-content]]
│   ├── A document's body → [[docs/flows/rich-text]]
│   ├── Charts in a post → [[docs/flows/charts]]
│   ├── Categories and tags → [[docs/flows/taxonomy]]
│   ├── Media upload and serving → [[docs/flows/media]]
│   ├── The site's own words → [[docs/flows/site-content]]
│   └── Strings and languages → [[docs/flows/i18n]]
├── Visitors
│   ├── The public pages → [[docs/flows/pages]]
│   ├── Search, feeds and agents → [[docs/flows/seo-discovery]]
│   ├── ① Searching the site, an API with no page here → [[docs/flows/search]]
│   ├── Link previews drawn per document → [[docs/flows/link-previews]]
│   ├── The message pad ← see [[docs/contact]]
│   ├── ① Traffic analytics → [[docs/flows/analytics]]
│   └── ① Live visitors → [[docs/flows/live-visitors]]
├── The admin console → [[docs/flows/admin]]
├── The look
│   ├── The house skin → [[docs/flows/skin]]
│   └── Brand and static media → [[docs/flows/brand-assets]]
└── Building it
    ├── The workspace → [[docs/flows/workspace]]
    ├── Running it locally → [[docs/flows/local-setup]]
    ├── Tests and measurements → [[docs/flows/testing]]
    ├── Before a commit and a push → [[docs/flows/commit-checks]]
    └── ① CI and deploy → [[docs/flows/ci-deploy]]
```

These flows came from Orkide with the merge of its `main` and describe ouzx.me's code, not Orkide's. Three of Orkide's flows covered a process ouzx.me already had a doc for: the request (web and API), publishing and the contact form now live in `docs/request.md`, `docs/publishing.md` and `docs/contact.md`, linked from here. A later merge that brings an Orkide change to one of these flows is resolved in favour of ouzx.me's text, with the code fact carried over.
