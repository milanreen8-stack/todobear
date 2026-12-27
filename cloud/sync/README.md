# TodoBear household sharing

A Cloudflare Worker that connects two households sharing task lists. Each household has its own Home Assistant and its
own full copy of the list; this service only passes changes on and keeps them while the other household is off. Both
Home Assistants connect from inside their network, so no port has to be open and no address has to be known.

It is separate from shared learning (`../`), so that a fault here does not touch it. The protocol is described at the
top of `worker.js`.

## What it knows

The integration encrypts every message, the service has no key. Stored are the encrypted messages until the other
household has them (30 days at most), a random mailbox ID, the SHA-256 of both access tokens and some dates. No IP
addresses: Cloudflare counts requests per address for a minute, the service does not store them.

An invitation is a link, sent by any messenger: `/e#` followed by the mailbox ID and a secret, and the
names of the person and the list for the headline of the page. A browser does not send what follows the `#`, so the
service never gets any of it. The page behind the link (`page.js`) only opens the
Home Assistant app or copies the link, and its Content-Security-Policy forbids every connection. Whoever runs the
service could change that page, which is why its code is public. When the invitation is accepted, the two households agree on new
keys (X25519) and a new access token, so the link in the chat is worthless afterwards.

The Durable Objects run and store their data in the EU (`JURISDICTION` in `wrangler.toml`).

## Limits

An invitation lasts a day. Per message 256 KB; per household 5000 waiting messages or 8 MB, after that the two
compare their lists in full. Per address and minute 10 invitations and 60 connections, per mailbox and minute
300 messages. A mailbox nobody connects to for 180 days is deleted.

## Test

- `npm test` in the folder above runs the Worker with a small stand-in for the Cloudflare runtime (Node 22, no packages).
- `npx wrangler dev --var JURISDICTION:` in this folder runs it in the real runtime, which has no jurisdictions locally.

## Deploy in the dashboard

1. Workers & Pages → Create → Import a repository → `todobear`.
2. Name `todobear-sync`, root directory (advanced settings) `cloud/sync`, no build command, deploy command
   `npx wrangler deploy`. Deploy.

From then on every push to the repository deploys it again. With Node on your computer, `npx wrangler deploy` in this
folder does the same once. Both also set the limits per minute from `wrangler.toml`. Cloudflare counts them roughly, not to the
exact request. To check them, send `{}` to `/v1/invite` often over one connection: after about ten answers with 400 it has to
answer 429, and no invitation comes into being.
