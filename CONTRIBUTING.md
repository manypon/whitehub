# Contributing to WhiteHub

1. Create a branch from `develop` or `main`: `feature/<topic>`, `fix/<topic>`, or `ci/<topic>`.
2. Make focused changes with Conventional Commit messages.
3. Run `npm run check`, `npm test` and `npm run test:ui`.
4. Open a pull request. Keep feature changes scoped and avoid committing user data, backups, compiled binaries or secrets.
5. For a new release, bump `release-version.json` using `MAJOR.MINOR.PATCH.BUILD`; synchronize npm's three-component version if required. Merge to `main` after CI passes.

Feature branches are retained as development history; the full application lives on `main`.
