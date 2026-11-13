# To do

Open items for ouzx.me, in order. ouzx.me was copied from Orkide just before Orkide moved to a blueprint skin; it wears its own living-room skin (ADR-036). Live at https://ouzx.me since 2026-10-20.

- [ ] **Sign-in, email and stats secrets:** the GitHub OAuth app, `RESEND_API_KEY` and `ANALYTICS_API_TOKEN` are placeholders (see `docs/operations.md`, "Pending production setup").
- [ ] **The radio's songs:** the masthead radio stays hidden until a song is hosted. Approve the candidates in `apps/web/src/shared/radio/playlist.ts` (Kevin MacLeod, CC BY 4.0, from incompetech.com), then for each: download it, re-encode it to 128 kbps MP3 (a format change, which CC BY 4.0 allows without counting as an adaptation), put it in R2 as `media/<sha256>.mp3` (`wrangler r2 object put ouzx-me-media/media/<sha256>.mp3 --file <file> --content-type audio/mpeg --cache-control "public, max-age=31536000, immutable" --remote`) and set its `src` to `/api/media/<sha256>.mp3`.
- [ ] **Later upstream merges from Orkide:** Orkide's Blueprint redesign (`b63f18e`..`1cc3afa`) is recorded as merged with `git merge -s ours` and not taken. Merge `upstream/main` into an integration branch as usual; a later Orkide change to a file the redesign rewrote (pages, components, `kit.css`) conflicts against our living-room version and is ported by hand.
