# To do

Open items for ouzx.me, in order. ouzx.me was copied from Orkide just before Orkide moved to a blueprint skin; it keeps the Instrument skin. Live at https://ouzx.me since 2026-10-20.

- [ ] **Sign-in, email and stats secrets:** the GitHub OAuth app, `RESEND_API_KEY` and `ANALYTICS_API_TOKEN` are placeholders (see `docs/operations.md`, "Pending production setup").
- [ ] **Later upstream merges from Orkide:** Orkide's Blueprint redesign (`b63f18e`..`1cc3afa`) is recorded as merged with `git merge -s ours` and not taken. Merge `upstream/main` into an integration branch as usual; a later Orkide change to a file the redesign rewrote (pages, components, `kit.css`) conflicts against our Instrument version and is ported by hand.
- [ ] **Work entries:** Orkide (its site and source) and AbanTCon'27 as a recorded demo video served from R2. Project pages need video support first, built in Orkide and merged here.
