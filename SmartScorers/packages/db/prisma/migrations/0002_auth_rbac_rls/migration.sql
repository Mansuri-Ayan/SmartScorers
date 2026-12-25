-- SmartScorers Auth, Tenancy & RBAC Row-Level Security (RLS)
-- All runtime queries run as non-superuser `smartscorers_app` with NOBYPASSRLS.

CREATE OR REPLACE FUNCTION public.rls_bypass_enabled()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(current_setting('app.bypass_rls', true), 'off') = 'on';
$$;

CREATE OR REPLACE FUNCTION public.current_institute_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.institute_id', true), '')::uuid;
$$;

-- 1. Institutes
ALTER TABLE "institutes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "institutes" FORCE ROW LEVEL SECURITY;

CREATE POLICY "institutes_select_policy" ON "institutes"
  FOR SELECT
  USING (public.rls_bypass_enabled() OR id = public.current_institute_id());

CREATE POLICY "institutes_insert_policy" ON "institutes"
  FOR INSERT
  WITH CHECK (public.rls_bypass_enabled());

CREATE POLICY "institutes_update_policy" ON "institutes"
  FOR UPDATE
  USING (public.rls_bypass_enabled() OR id = public.current_institute_id())
  WITH CHECK (public.rls_bypass_enabled() OR id = public.current_institute_id());

CREATE POLICY "institutes_delete_policy" ON "institutes"
  FOR DELETE
  USING (public.rls_bypass_enabled());

-- 2. Strict single-tenant child tables (required institute_id)
ALTER TABLE "branches" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "branches" FORCE ROW LEVEL SECURITY;

CREATE POLICY "branches_tenant_policy" ON "branches"
  FOR ALL
  USING (public.rls_bypass_enabled() OR institute_id = public.current_institute_id())
  WITH CHECK (public.rls_bypass_enabled() OR institute_id = public.current_institute_id());

ALTER TABLE "user_branches" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_branches" FORCE ROW LEVEL SECURITY;

CREATE POLICY "user_branches_tenant_policy" ON "user_branches"
  FOR ALL
  USING (public.rls_bypass_enabled() OR institute_id = public.current_institute_id())
  WITH CHECK (public.rls_bypass_enabled() OR institute_id = public.current_institute_id());

ALTER TABLE "institute_entitlements" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "institute_entitlements" FORCE ROW LEVEL SECURITY;

CREATE POLICY "institute_entitlements_tenant_policy" ON "institute_entitlements"
  FOR ALL
  USING (public.rls_bypass_enabled() OR institute_id = public.current_institute_id())
  WITH CHECK (public.rls_bypass_enabled() OR institute_id = public.current_institute_id());

-- 3. Mixed nullable-instituteId tables (NULL rows reserved for platform/public bypass)
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "users" FORCE ROW LEVEL SECURITY;

CREATE POLICY "users_tenant_policy" ON "users"
  FOR ALL
  USING (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  )
  WITH CHECK (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  );

ALTER TABLE "oauth_accounts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "oauth_accounts" FORCE ROW LEVEL SECURITY;

CREATE POLICY "oauth_accounts_tenant_policy" ON "oauth_accounts"
  FOR ALL
  USING (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  )
  WITH CHECK (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  );

ALTER TABLE "refresh_tokens" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "refresh_tokens" FORCE ROW LEVEL SECURITY;

CREATE POLICY "refresh_tokens_tenant_policy" ON "refresh_tokens"
  FOR ALL
  USING (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  )
  WITH CHECK (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  );

ALTER TABLE "user_roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_roles" FORCE ROW LEVEL SECURITY;

CREATE POLICY "user_roles_tenant_policy" ON "user_roles"
  FOR ALL
  USING (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  )
  WITH CHECK (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  );

ALTER TABLE "user_permission_overrides" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_permission_overrides" FORCE ROW LEVEL SECURITY;

CREATE POLICY "user_permission_overrides_tenant_policy" ON "user_permission_overrides"
  FOR ALL
  USING (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  )
  WITH CHECK (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  );

ALTER TABLE "permission_audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "permission_audit_logs" FORCE ROW LEVEL SECURITY;

CREATE POLICY "permission_audit_logs_tenant_policy" ON "permission_audit_logs"
  FOR ALL
  USING (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  )
  WITH CHECK (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  );

-- 4. Roles & RolePermissions (global system rows readable by tenants, writable only by bypass)
ALTER TABLE "roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "roles" FORCE ROW LEVEL SECURITY;

CREATE POLICY "roles_select_policy" ON "roles"
  FOR SELECT
  USING (
    public.rls_bypass_enabled()
    OR institute_id IS NULL
    OR institute_id = public.current_institute_id()
  );

CREATE POLICY "roles_insert_policy" ON "roles"
  FOR INSERT
  WITH CHECK (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  );

CREATE POLICY "roles_update_policy" ON "roles"
  FOR UPDATE
  USING (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  )
  WITH CHECK (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  );

CREATE POLICY "roles_delete_policy" ON "roles"
  FOR DELETE
  USING (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  );

ALTER TABLE "role_permissions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "role_permissions" FORCE ROW LEVEL SECURITY;

CREATE POLICY "role_permissions_select_policy" ON "role_permissions"
  FOR SELECT
  USING (
    public.rls_bypass_enabled()
    OR institute_id IS NULL
    OR institute_id = public.current_institute_id()
  );

CREATE POLICY "role_permissions_insert_policy" ON "role_permissions"
  FOR INSERT
  WITH CHECK (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  );

CREATE POLICY "role_permissions_update_policy" ON "role_permissions"
  FOR UPDATE
  USING (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  )
  WITH CHECK (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  );

CREATE POLICY "role_permissions_delete_policy" ON "role_permissions"
  FOR DELETE
  USING (
    public.rls_bypass_enabled()
    OR (institute_id IS NOT NULL AND institute_id = public.current_institute_id())
  );

-- 5. Global Permission Catalog (read-only for all, mutated only under bypass/seed)
ALTER TABLE "permissions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "permissions" FORCE ROW LEVEL SECURITY;

CREATE POLICY "permissions_select_policy" ON "permissions"
  FOR SELECT
  USING (true);

CREATE POLICY "permissions_write_policy" ON "permissions"
  FOR ALL
  USING (public.rls_bypass_enabled())
  WITH CHECK (public.rls_bypass_enabled());
