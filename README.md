# retailer-desktop-app

An Electron application with React and TypeScript

## Recommended IDE Setup

- [VSCode](https://code.visualstudio.com/) + [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) + [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)

## Project Setup

### Install

```bash
$ npm install
```

### Development

```bash
$ npm run dev
```

### Build & Setup Installers

```bash
# Windows setup (.exe in dist/)
$ npm run setup
# or without bumping package version:
$ npm run build:win:current

# macOS setup (.dmg & .zip in dist/ — must be run on macOS)
$ npm run setup:mac
# or without bumping package version:
$ npm run build:mac:current

# Linux setup
$ npm run build:linux
```

> **Note for Windows users:** macOS `.dmg` installers require Apple's `hdiutil` tool and can only be packaged on macOS. You can generate both macOS (`.dmg`/`.zip`) and Windows (`.exe`) installers automatically via the GitHub Actions workflow in `.github/workflows/build.yml`.
