# Contributing to vitepress-plugin-geotrace

Thanks for your interest in contributing!

## Reporting a bug or suggesting a feature

Open a new issue — pick the **Bug report** or **Feature request** template, which will ask for the details we need (repro steps, environment, etc.). No template fits? Choose "Open a blank issue".

## Making a change

1. Fork the repo and install dependencies:
   ```sh
   pnpm install
   ```
2. Create a branch, then develop against the demo app:
   ```sh
   pnpm demo
   ```
3. Before opening a pull request, make sure everything passes:
   ```sh
   pnpm test
   pnpm lint
   pnpm format:check
   ```
   (`lint-staged` also runs these on commit.)
4. Update the `README.md` if you changed a public option or behavior.
5. Open the pull request — the PR template will guide you through the description, related issue and checklist.

## License

By contributing, you agree that your contributions will be licensed under the project's existing license.
