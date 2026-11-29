# IQRAA database

PostgreSQL is the source of truth for users, books, orders, manual payment review, library entitlements and reading progress.

## First migration

Run against a new, private PostgreSQL database:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/migrations/0001_initial_schema.sql
```

Take a backup before applying migrations to any non-empty database. Migrations are append-only: never edit a migration that has already been applied in a shared environment.

## Important invariants

- All money is stored as integer XOF; never use floating-point arithmetic for prices.
- Payment evidence is a claim, not proof of settlement. An administrator must independently verify the transaction in the merchant account.
- A paid order creates one entitlement per purchased book. Entitlements are not deleted when a book is archived.
- A customer cannot read a book without an active entitlement.
- Original PDFs and rendered page images live in private object storage, never in Git or a public bucket.
- Only a server-side authorization check may issue short-lived page URLs.
