# Branching and deployments

- `main` is the production branch and the GitHub default branch. Avoid direct feature work on `main`.
- `development` is the regular work branch. Start new Disgoose changes there and push them for a Vercel preview.
- When a change is ready for production, merge `development` into `main` through a pull request. GitHub CI checks run for both branches and pull requests.
- Vercel production must track `main`; other branches should receive Preview deployments.

For local work, switch to `development` before editing:

```bash
git switch development
git pull
```
