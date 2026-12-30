# Contributing

Thank you for contributing to Anonymous Bangladesh.

## Workflow

1. Create a focused branch from `main`.
2. Keep changes small and describe the user-visible behavior.
3. Run `npm run check` and `npm run build` before opening a pull request.
4. Include tests or a manual verification step for behavior changes.

## Database changes

Update `prisma/schema.prisma` and add a migration when changing the database
schema. Do not commit local database files or secrets.
