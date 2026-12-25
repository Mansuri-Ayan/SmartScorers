# Database Migrations & Hand-Written RLS SQL

Prisma manages structural DDL migrations here, but PostgreSQL Row-Level Security (RLS) policies cannot be expressed in `prisma/schema/` files.

## Rules for Every Tenant-Scoped Table
1. Add a hand-written SQL migration (`prisma migrate dev --create-only`) after creating tenant-scoped models.
2. Enable and enforce RLS on every tenant table:
   - `ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;`
   - `ALTER TABLE <table> FORCE ROW LEVEL SECURITY;`
3. Define read/write policies using `WITH CHECK` and `current_setting('app.tenant_id', true)`.
4. Run the API with a non-superuser runtime role; keep a separate owner role only for migrations.
