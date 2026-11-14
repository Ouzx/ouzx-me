# To do

Open items for ouzx.me, in order. ouzx.me was copied from Orkide just before Orkide moved to a blueprint skin; it wears its own living-room skin (ADR-036). Live at https://ouzx.me since 2026-10-20.

- [ ] **Sign-in, email and stats secrets:** the GitHub OAuth app, `RESEND_API_KEY` and `ANALYTICS_API_TOKEN` are placeholders (see `docs/operations.md`, "Pending production setup").
- [ ] **Later upstream merges from Orkide:** Orkide's Blueprint redesign (`b63f18e`..`1cc3afa`) is recorded as merged with `git merge -s ours` and not taken. Merge `upstream/main` into an integration branch as usual; a later Orkide change to a file the redesign rewrote (pages, components, `kit.css`) conflicts against our living-room version and is ported by hand.
