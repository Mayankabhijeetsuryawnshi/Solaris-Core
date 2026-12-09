# Solaris Core

Solaris is a web app for comparing AI answers to the same prompt.

[Live demo](https://solaris-core.pages.dev/) · [Changelog](CHANGELOG.md)

- Choose models under **Query Targets**, then send a text prompt. Replies stream into separate cards so you can compare them, copy an answer, or retry a card.
- Switch between Galaxy and Monochrome without losing your current conversation. Monochrome has its own dark mode.
- Explore the simulation view and use the utility drawer for presets and settings.

The public demo serves text chat through a Cloudflare Pages Function. Some tools shown in the interface, such as image processing, document summaries, and session sync, require a separately configured backend.

![Solaris workspace with the utility panel open](docs/demo/galaxy.png)

## Run locally

Use Node.js 24. Run `npm ci --ignore-scripts` and `npm run dev`, then open `http://127.0.0.1:3000`. Keep provider keys in an ignored environment file. Run `npm test` for unit tests or `npm run build` to build the app.
