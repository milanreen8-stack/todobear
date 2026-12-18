# TodoBear shared learning

A Cloudflare Worker with a D1 database. TodoBear installations send the department corrections their users made
and fetch what all installations taught, once a day. The code is `worker.js`, the tests run with
`npm test` in this folder (Node 22 or later, no packages needed).

## What is stored

Per vote: language, country, item name (letters only, at most 3 words and 30 characters), department ID, a salted
SHA-256 of the random installation ID and the day of the last change. No IP addresses: the daily limit per address
uses a salted hash that changes every day. The salt is created on first use and stays in the database.

## API

- `POST /v1/contribute` with `{"id", "lang", "country", "items": [{"w", "a"}]}`: at most 100 items per request,
  300 per installation and 1000 per address and day. Invalid items are skipped.
- `GET /v1/lexicon?lang=de&country=DE`: `{"v": 1, "lang", "country", "generated", "words": {word: department}}`.
  A word is published once one installation sent it; with several votes the department with the most wins, a tie
  goes to the newer vote. Words of the country come first, the rest from the whole language. Cached for an hour.

## Deploy in the dashboard

1. Workers & Pages → Create → Start with Hello World, name `todobear`, Deploy.
2. Edit code: replace everything with `worker.js`, Deploy.
3. Settings → Bindings → Add → D1 database: variable name `DB`, database `todobear`. Deploy.

The tables are created by the worker on first use.
