# Contributing

Thank you for looking at Rimlit. It is a small library with a strong opinion about how it looks, so a short issue before a large change saves you work.

## Report a problem

Open an [issue](https://github.com/rimlit/rimlit/issues) with the browser and its version, the markup, and what you expected. A picture helps. Report security problems [privately](SECURITY.md) instead.

## Propose a change

You need [Node.js](https://nodejs.org) 24 or newer.

```sh
npm ci
npx playwright install
npm test
```

`npm run dev` shows the gallery and rebuilds it when you save.

- Read the [conventions](docs/conventions.md), and for anything visible the [design principles](docs/design-principles.md). The [roadmap](docs/roadmap.md) shows what is planned, and what is not.
- Write a test that fails without your change.
- Update the documentation and [CHANGELOG.md](CHANGELOG.md) in the same pull request.
- The screenshots are made on Windows. On another system, leave them out and say so. They are checked on GitHub.

Contributions are published under the [MIT licence](LICENSE) of the project.
