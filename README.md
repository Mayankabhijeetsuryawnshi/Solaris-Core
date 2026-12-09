# Solaris Core

Solaris is a workspace for comparing AI model responses side by side. Use Galaxy for a colorful interface or Monochrome for a neutral workspace with a light or dark theme. The visual switch keeps your current conversation in view.

[Open Solaris](https://solaris-core.pages.dev/) · [Version history](CHANGELOG.md)

| Galaxy on desktop | Monochrome utility drawer |
| --- | --- |
| ![Galaxy workspace on desktop](docs/demo/galaxy.png) | ![Monochrome utility drawer](docs/demo/monochrome-drawer.png) |

## Run locally

Use Node.js 24 and run these commands from the repository root.

```sh
npm ci --ignore-scripts
npm run dev
```

Open `http://127.0.0.1:3000`. Configure any local provider credentials through a git-ignored environment file. The hosted interface sends chat requests to its own backend.

## Verify the build

```sh
npm run lint
npm test
npm run build
```
