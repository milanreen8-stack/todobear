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

An invitation is a code of nine digits. The first three name one of 1000 places and are all the service gets to see.
The other six never leave the two households; they are the password of a SPAKE2 key exchange, so the service could only
guess them, once per try and three times per code.

Both kinds of Durable Objects run and store their data in the EU (`JURISDICTION` in `wrangler.toml`).

## Limits

An invitation lasts an hour. Per message 256 KB; per household 5000 waiting messages or 8 MB, after that the two
compare their lists in full. Per address and minute 10 invitations or codes and 60 connections, per mailbox and minute
300 messages. A mailbox nobody connects to for 180 days is deleted.

## Test

- `npm test` in the folder above runs the Worker with a small stand-in for the Cloudflare runtime (Node 22, no packages).
- `npx wrangler dev --var JURISDICTION:` in this folder runs it in the real runtime, which has no jurisdictions locally.

## Deploy in the dashboard

1. Workers & Pages → Create → Import a repository → `todobear`.
2. Name `todobear-sync`, root directory (advanced settings) `cloud/sync`, no build command, deploy command
   `npx wrangler deploy`. Deploy.

From then on every push to the repository deploys it again. With Node on your computer, `npx wrangler deploy` in this
folder does the same once.
