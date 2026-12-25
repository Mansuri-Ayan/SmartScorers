export const ROLE_SCOPES = ["PLATFORM", "INSTITUTE", "BRANCH", "PUBLIC"] as const;
export type RoleScope = (typeof ROLE_SCOPES)[number];

export const PERMISSION_EFFECTS = ["ALLOW", "DENY"] as const;
export type PermissionEffect = (typeof PERMISSION_EFFECTS)[number];

export const SYSTEM_ROLE_CODES = {
  SAAS_ADMIN: "saas_admin",
  INSTITUTE_OWNER: "institute_owner",
  FACULTY: "faculty",
  STUDENT: "student",
  PUBLIC_STUDENT: "public_student",
} as const;

export type SystemRoleCode = (typeof SYSTEM_ROLE_CODES)[keyof typeof SYSTEM_ROLE_CODES];

export interface PermissionDefinition {
  readonly key: PermissionKey;
  readonly module: string;
  readonly action: string;
  readonly displayName: string;
  readonly description: string;
  readonly minScope: RoleScope;
  readonly allowedScopes: readonly RoleScope[];
  readonly isDangerous: boolean;
}

export const PERMISSIONS = {
  // Platform (SaaS Admin)
  INSTITUTES_VIEW: "institutes:view",
  INSTITUTES_CREATE: "institutes:create",
  INSTITUTES_UPDATE: "institutes:update",
  INSTITUTES_SUSPEND: "institutes:suspend",
  ENTITLEMENTS_VIEW: "entitlements:view",
  ENTITLEMENTS_UPDATE: "entitlements:update",

  // Organization & Branches
  BRANCHES_VIEW: "branches:view",
  BRANCHES_CREATE: "branches:create",
  BRANCHES_UPDATE: "branches:update",
  BRANCHES_DELETE: "branches:delete",

  // Roles, Permissions & Audit
  ROLES_VIEW: "roles:view",
  ROLES_CREATE: "roles:create",
  ROLES_UPDATE: "roles:update",
  ROLES_DELETE: "roles:delete",
  PERMISSIONS_VIEW: "permissions:view",
  PERMISSIONS_ASSIGN: "permissions:assign",
  AUDIT_VIEW: "audit:view",

  // Staff & Students
  FACULTIES_VIEW: "faculties:view",
  FACULTIES_CREATE: "faculties:create",
  FACULTIES_UPDATE: "faculties:update",
  FACULTIES_DELETE: "faculties:delete",
  FACULTIES_IMPORT: "faculties:import",
  STUDENTS_VIEW: "students:view",
  STUDENTS_CREATE: "students:create",
  STUDENTS_UPDATE: "students:update",
  STUDENTS_DELETE: "students:delete",
  STUDENTS_IMPORT: "students:import",

  // Academic Content & Bank
  SUBJECTS_VIEW: "subjects:view",
  SUBJECTS_CREATE: "subjects:create",
  SUBJECTS_UPDATE: "subjects:update",
  SUBJECTS_DELETE: "subjects:delete",
  CHAPTERS_VIEW: "chapters:view",
  CHAPTERS_CREATE: "chapters:create",
  CHAPTERS_UPDATE: "chapters:update",
  CHAPTERS_DELETE: "chapters:delete",
  UNITS_VIEW: "units:view",
  UNITS_CREATE: "units:create",
  UNITS_UPDATE: "units:update",
  UNITS_DELETE: "units:delete",
  MCQ_BANK_VIEW: "mcq_bank:view",
  MCQ_BANK_CREATE: "mcq_bank:create",
  MCQ_BANK_UPDATE: "mcq_bank:update",
  MCQ_BANK_DELETE: "mcq_bank:delete",
  MCQ_BANK_IMPORT: "mcq_bank:import",

  // Tests, Practice & Proctoring
  TESTS_VIEW: "tests:view",
  TESTS_CREATE: "tests:create",
  TESTS_UPDATE: "tests:update",
  TESTS_DELETE: "tests:delete",
  TESTS_PUBLISH: "tests:publish",
  TESTS_ATTEMPT: "tests:attempt",
  DAILY_QUIZ_VIEW: "daily_quiz:view",
  DAILY_QUIZ_CREATE: "daily_quiz:create",
  DAILY_QUIZ_UPDATE: "daily_quiz:update",
  DAILY_QUIZ_DELETE: "daily_quiz:delete",
  DAILY_QUIZ_PLAY: "daily_quiz:play",
  TOURNAMENTS_VIEW: "tournaments:view",
  TOURNAMENTS_CREATE: "tournaments:create",
  TOURNAMENTS_UPDATE: "tournaments:update",
  TOURNAMENTS_DELETE: "tournaments:delete",
  TOURNAMENTS_PARTICIPATE: "tournaments:participate",
  BOSS_FIGHT_VIEW: "boss_fight:view",
  BOSS_FIGHT_CREATE: "boss_fight:create",
  BOSS_FIGHT_UPDATE: "boss_fight:update",
  BOSS_FIGHT_DELETE: "boss_fight:delete",
  BOSS_FIGHT_PARTICIPATE: "boss_fight:participate",
  ARENA_PLAY: "arena:play",
  DUELS_PLAY: "duels:play",
  PROCTORING_VIEW: "proctoring:view",
  PROCTORING_REVIEW: "proctoring:review",

  // Reports & Billing
  REPORTS_VIEW: "reports:view",
  REPORTS_EXPORT: "reports:export",
  BILLING_VIEW: "billing:view",
  BILLING_UPDATE: "billing:update",
  SUBSCRIPTIONS_SELF_PURCHASE: "subscriptions:self_purchase",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

const PLATFORM_ONLY: readonly RoleScope[] = ["PLATFORM"];
const INSTITUTE_OR_HIGHER: readonly RoleScope[] = ["PLATFORM", "INSTITUTE"];
const BRANCH_OR_HIGHER: readonly RoleScope[] = ["PLATFORM", "INSTITUTE", "BRANCH"];
const ALL_LEARNER_SCOPES: readonly RoleScope[] = ["PLATFORM", "INSTITUTE", "BRANCH", "PUBLIC"];
const PUBLIC_OR_PLATFORM: readonly RoleScope[] = ["PLATFORM", "PUBLIC"];

function def(
  key: PermissionKey,
  displayName: string,
  description: string,
  minScope: RoleScope,
  allowedScopes: readonly RoleScope[],
  isDangerous = false,
): PermissionDefinition {
  const [module = "", action = ""] = key.split(":");
  return {
    key,
    module,
    action,
    displayName,
    description,
    minScope,
    allowedScopes,
    isDangerous,
  };
}

export const PERMISSION_CATALOG: readonly PermissionDefinition[] = [
  // Platform
  def(PERMISSIONS.INSTITUTES_VIEW, "View Institutes", "List and inspect registered institutes", "PLATFORM", PLATFORM_ONLY),
  def(PERMISSIONS.INSTITUTES_CREATE, "Create Institutes", "Onboard a new institute tenant", "PLATFORM", PLATFORM_ONLY),
  def(PERMISSIONS.INSTITUTES_UPDATE, "Update Institutes", "Edit institute details and quotas", "PLATFORM", PLATFORM_ONLY),
  def(PERMISSIONS.INSTITUTES_SUSPEND, "Suspend Institutes", "Suspend or deactivate an institute tenant", "PLATFORM", PLATFORM_ONLY, true),
  def(PERMISSIONS.ENTITLEMENTS_VIEW, "View Institute Entitlements", "Inspect plan feature ceilings", "PLATFORM", PLATFORM_ONLY),
  def(PERMISSIONS.ENTITLEMENTS_UPDATE, "Update Institute Entitlements", "Lock or unlock capabilities per institute", "PLATFORM", PLATFORM_ONLY, true),

  // Branches
  def(PERMISSIONS.BRANCHES_VIEW, "View Branches", "View institute branches", "INSTITUTE", BRANCH_OR_HIGHER),
  def(PERMISSIONS.BRANCHES_CREATE, "Create Branches", "Add a new branch under the institute", "INSTITUTE", INSTITUTE_OR_HIGHER),
  def(PERMISSIONS.BRANCHES_UPDATE, "Update Branches", "Modify branch metadata and active status", "INSTITUTE", INSTITUTE_OR_HIGHER),
  def(PERMISSIONS.BRANCHES_DELETE, "Delete Branches", "Soft-delete a branch", "INSTITUTE", INSTITUTE_OR_HIGHER, true),

  // Roles, Permissions & Audit
  def(PERMISSIONS.ROLES_VIEW, "View Roles", "View built-in and custom institute roles", "INSTITUTE", INSTITUTE_OR_HIGHER),
  def(PERMISSIONS.ROLES_CREATE, "Create Roles", "Create custom roles within the institute", "INSTITUTE", INSTITUTE_OR_HIGHER),
  def(PERMISSIONS.ROLES_UPDATE, "Update Roles", "Edit custom role labels and permission mappings", "INSTITUTE", INSTITUTE_OR_HIGHER),
  def(PERMISSIONS.ROLES_DELETE, "Delete Roles", "Soft-delete unused custom roles", "INSTITUTE", INSTITUTE_OR_HIGHER, true),
  def(PERMISSIONS.PERMISSIONS_VIEW, "View Permissions", "Inspect role and user permission matrices", "INSTITUTE", INSTITUTE_OR_HIGHER),
  def(PERMISSIONS.PERMISSIONS_ASSIGN, "Assign Permissions", "Modify institute role permissions or user overrides", "INSTITUTE", INSTITUTE_OR_HIGHER, true),
  def(PERMISSIONS.AUDIT_VIEW, "View Audit Logs", "Inspect security and permission audit logs", "INSTITUTE", INSTITUTE_OR_HIGHER),

  // Staff & Students
  def(PERMISSIONS.FACULTIES_VIEW, "View Faculty", "View faculty directory and branch assignments", "INSTITUTE", BRANCH_OR_HIGHER),
  def(PERMISSIONS.FACULTIES_CREATE, "Create Faculty", "Create faculty accounts and assign branches", "INSTITUTE", INSTITUTE_OR_HIGHER),
  def(PERMISSIONS.FACULTIES_UPDATE, "Update Faculty", "Update faculty profile and branch memberships", "INSTITUTE", INSTITUTE_OR_HIGHER),
  def(PERMISSIONS.FACULTIES_DELETE, "Delete Faculty", "Deactivate or soft-delete faculty accounts", "INSTITUTE", INSTITUTE_OR_HIGHER, true),
  def(PERMISSIONS.FACULTIES_IMPORT, "Import Faculty", "Bulk import faculty from CSV/Excel", "INSTITUTE", INSTITUTE_OR_HIGHER),
  def(PERMISSIONS.STUDENTS_VIEW, "View Students", "View student directory in assigned branches", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.STUDENTS_CREATE, "Create Students", "Enroll a student into a branch", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.STUDENTS_UPDATE, "Update Students", "Edit student details and branch assignment", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.STUDENTS_DELETE, "Delete Students", "Lock or soft-delete student accounts", "BRANCH", BRANCH_OR_HIGHER, true),
  def(PERMISSIONS.STUDENTS_IMPORT, "Import Students", "Bulk import students from CSV/Excel", "BRANCH", BRANCH_OR_HIGHER),

  // Content
  def(PERMISSIONS.SUBJECTS_VIEW, "View Subjects", "View curriculum subjects", "PUBLIC", ALL_LEARNER_SCOPES),
  def(PERMISSIONS.SUBJECTS_CREATE, "Create Subjects", "Create curriculum subjects", "INSTITUTE", BRANCH_OR_HIGHER),
  def(PERMISSIONS.SUBJECTS_UPDATE, "Update Subjects", "Edit curriculum subjects", "INSTITUTE", BRANCH_OR_HIGHER),
  def(PERMISSIONS.SUBJECTS_DELETE, "Delete Subjects", "Soft-delete curriculum subjects", "INSTITUTE", INSTITUTE_OR_HIGHER, true),
  def(PERMISSIONS.CHAPTERS_VIEW, "View Chapters", "View subject chapters", "PUBLIC", ALL_LEARNER_SCOPES),
  def(PERMISSIONS.CHAPTERS_CREATE, "Create Chapters", "Create subject chapters", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.CHAPTERS_UPDATE, "Update Chapters", "Edit subject chapters", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.CHAPTERS_DELETE, "Delete Chapters", "Soft-delete subject chapters", "INSTITUTE", INSTITUTE_OR_HIGHER, true),
  def(PERMISSIONS.UNITS_VIEW, "View Units", "View chapter units", "PUBLIC", ALL_LEARNER_SCOPES),
  def(PERMISSIONS.UNITS_CREATE, "Create Units", "Create chapter units", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.UNITS_UPDATE, "Update Units", "Edit chapter units", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.UNITS_DELETE, "Delete Units", "Soft-delete chapter units", "INSTITUTE", INSTITUTE_OR_HIGHER, true),
  def(PERMISSIONS.MCQ_BANK_VIEW, "View MCQ Bank", "Browse practice and test questions", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.MCQ_BANK_CREATE, "Create MCQs", "Add new MCQs to the question bank", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.MCQ_BANK_UPDATE, "Update MCQs", "Edit existing MCQs", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.MCQ_BANK_DELETE, "Delete MCQs", "Soft-delete MCQs from the question bank", "INSTITUTE", INSTITUTE_OR_HIGHER, true),
  def(PERMISSIONS.MCQ_BANK_IMPORT, "Import MCQs", "Bulk import MCQs into the question bank", "BRANCH", BRANCH_OR_HIGHER),

  // Assessments & Modes
  def(PERMISSIONS.TESTS_VIEW, "View Tests", "View available tests", "PUBLIC", ALL_LEARNER_SCOPES),
  def(PERMISSIONS.TESTS_CREATE, "Create Tests", "Create branch or institute tests", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.TESTS_UPDATE, "Update Tests", "Edit test configuration and questions", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.TESTS_DELETE, "Delete Tests", "Delete draft or unused tests", "INSTITUTE", INSTITUTE_OR_HIGHER, true),
  def(PERMISSIONS.TESTS_PUBLISH, "Publish Tests", "Publish tests to branch students", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.TESTS_ATTEMPT, "Attempt Tests", "Start and submit test attempts", "PUBLIC", ALL_LEARNER_SCOPES),
  def(PERMISSIONS.DAILY_QUIZ_VIEW, "View Daily Quiz", "View daily quiz challenges", "PUBLIC", ALL_LEARNER_SCOPES),
  def(PERMISSIONS.DAILY_QUIZ_CREATE, "Create Daily Quiz", "Create daily quiz challenges", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.DAILY_QUIZ_UPDATE, "Update Daily Quiz", "Edit daily quiz configuration", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.DAILY_QUIZ_DELETE, "Delete Daily Quiz", "Delete daily quiz challenges", "INSTITUTE", INSTITUTE_OR_HIGHER, true),
  def(PERMISSIONS.DAILY_QUIZ_PLAY, "Play Daily Quiz", "Attempt daily 3-level quizzes", "PUBLIC", ALL_LEARNER_SCOPES),
  def(PERMISSIONS.TOURNAMENTS_VIEW, "View Tournaments", "View scheduled tournaments", "PUBLIC", ALL_LEARNER_SCOPES),
  def(PERMISSIONS.TOURNAMENTS_CREATE, "Create Tournaments", "Create scheduled tournaments", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.TOURNAMENTS_UPDATE, "Update Tournaments", "Edit scheduled tournaments", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.TOURNAMENTS_DELETE, "Delete Tournaments", "Delete scheduled tournaments", "INSTITUTE", INSTITUTE_OR_HIGHER, true),
  def(PERMISSIONS.TOURNAMENTS_PARTICIPATE, "Join Tournaments", "Register and compete in tournaments", "PUBLIC", ALL_LEARNER_SCOPES),
  def(PERMISSIONS.BOSS_FIGHT_VIEW, "View Boss Fights", "View scheduled boss fight challenges", "PUBLIC", ALL_LEARNER_SCOPES),
  def(PERMISSIONS.BOSS_FIGHT_CREATE, "Create Boss Fights", "Create boss fight challenges", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.BOSS_FIGHT_UPDATE, "Update Boss Fights", "Edit boss fight challenges", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.BOSS_FIGHT_DELETE, "Delete Boss Fights", "Delete boss fight challenges", "INSTITUTE", INSTITUTE_OR_HIGHER, true),
  def(PERMISSIONS.BOSS_FIGHT_PARTICIPATE, "Play Boss Fights", "Attempt boss fight challenges", "PUBLIC", ALL_LEARNER_SCOPES),
  def(PERMISSIONS.ARENA_PLAY, "Play Practice Arena", "Run solo unit/chapter practice sessions", "PUBLIC", ALL_LEARNER_SCOPES),
  def(PERMISSIONS.DUELS_PLAY, "Play 1v1 & Group Rooms", "Join 1v1 duels and group practice rooms", "PUBLIC", ALL_LEARNER_SCOPES),
  def(PERMISSIONS.PROCTORING_VIEW, "View Proctoring Flags", "Inspect flagged proctoring attempts", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.PROCTORING_REVIEW, "Review Proctoring Evidence", "Approve or invalidate flagged attempts", "BRANCH", BRANCH_OR_HIGHER, true),

  // Reports & Billing
  def(PERMISSIONS.REPORTS_VIEW, "View Analytics & Reports", "View student mastery and weak-unit analytics", "BRANCH", BRANCH_OR_HIGHER),
  def(PERMISSIONS.REPORTS_EXPORT, "Export Reports", "Export analytics and cohort reports", "INSTITUTE", INSTITUTE_OR_HIGHER),
  def(PERMISSIONS.BILLING_VIEW, "View Billing", "View institute plan, invoices, and usage", "INSTITUTE", INSTITUTE_OR_HIGHER),
  def(PERMISSIONS.BILLING_UPDATE, "Update Billing", "Purchase or upgrade institute plans", "INSTITUTE", INSTITUTE_OR_HIGHER, true),
  def(PERMISSIONS.SUBSCRIPTIONS_SELF_PURCHASE, "Self-Purchase Platform Plans", "Purchase direct B2C subject plans on platform", "PUBLIC", PUBLIC_OR_PLATFORM),
] as const;

export const PERMISSION_BY_KEY: ReadonlyMap<string, PermissionDefinition> = new Map(
  PERMISSION_CATALOG.map((p) => [p.key, p]),
);

export function isPermissionAllowedForScope(
  permissionKey: string,
  targetRoleScope: RoleScope,
): boolean {
  const found = PERMISSION_BY_KEY.get(permissionKey);
  return found ? found.allowedScopes.includes(targetRoleScope) : false;
}

export interface SystemRoleSeed {
  readonly code: SystemRoleCode;
  readonly name: string;
  readonly description: string;
  readonly scope: RoleScope;
  readonly isSystem: true;
  readonly isDefault: boolean;
  readonly defaultPermissionKeys: readonly PermissionKey[];
}

const LEARNER_BASE_PERMISSIONS: readonly PermissionKey[] = [
  PERMISSIONS.SUBJECTS_VIEW,
  PERMISSIONS.CHAPTERS_VIEW,
  PERMISSIONS.UNITS_VIEW,
  PERMISSIONS.TESTS_VIEW,
  PERMISSIONS.TESTS_ATTEMPT,
  PERMISSIONS.DAILY_QUIZ_VIEW,
  PERMISSIONS.DAILY_QUIZ_PLAY,
  PERMISSIONS.TOURNAMENTS_VIEW,
  PERMISSIONS.TOURNAMENTS_PARTICIPATE,
  PERMISSIONS.BOSS_FIGHT_VIEW,
  PERMISSIONS.BOSS_FIGHT_PARTICIPATE,
  PERMISSIONS.ARENA_PLAY,
  PERMISSIONS.DUELS_PLAY,
];

export const SYSTEM_ROLES: readonly SystemRoleSeed[] = [
  {
    code: SYSTEM_ROLE_CODES.SAAS_ADMIN,
    name: "SaaS Admin",
    description: "Platform super-administrator managing institutes, entitlements, and system defaults.",
    scope: "PLATFORM",
    isSystem: true,
    isDefault: false,
    defaultPermissionKeys: PERMISSION_CATALOG.map((p) => p.key),
  },
  {
    code: SYSTEM_ROLE_CODES.INSTITUTE_OWNER,
    name: "Institute Owner",
    description: "Full tenant control across all branches, faculty, students, roles, and billing.",
    scope: "INSTITUTE",
    isSystem: true,
    isDefault: false,
    defaultPermissionKeys: PERMISSION_CATALOG.filter((p) =>
      p.allowedScopes.includes("INSTITUTE"),
    ).map((p) => p.key),
  },
  {
    code: SYSTEM_ROLE_CODES.FACULTY,
    name: "Faculty",
    description: "Assigned to one or more institute branches to manage content, tests, and reviews.",
    scope: "BRANCH",
    isSystem: true,
    isDefault: false,
    defaultPermissionKeys: [
      PERMISSIONS.BRANCHES_VIEW,
      PERMISSIONS.STUDENTS_VIEW,
      PERMISSIONS.SUBJECTS_VIEW,
      PERMISSIONS.CHAPTERS_VIEW,
      PERMISSIONS.CHAPTERS_CREATE,
      PERMISSIONS.CHAPTERS_UPDATE,
      PERMISSIONS.UNITS_VIEW,
      PERMISSIONS.UNITS_CREATE,
      PERMISSIONS.UNITS_UPDATE,
      PERMISSIONS.MCQ_BANK_VIEW,
      PERMISSIONS.MCQ_BANK_CREATE,
      PERMISSIONS.MCQ_BANK_UPDATE,
      PERMISSIONS.MCQ_BANK_IMPORT,
      PERMISSIONS.TESTS_VIEW,
      PERMISSIONS.TESTS_CREATE,
      PERMISSIONS.TESTS_UPDATE,
      PERMISSIONS.TESTS_PUBLISH,
      PERMISSIONS.DAILY_QUIZ_VIEW,
      PERMISSIONS.DAILY_QUIZ_CREATE,
      PERMISSIONS.DAILY_QUIZ_UPDATE,
      PERMISSIONS.TOURNAMENTS_VIEW,
      PERMISSIONS.TOURNAMENTS_CREATE,
      PERMISSIONS.TOURNAMENTS_UPDATE,
      PERMISSIONS.BOSS_FIGHT_VIEW,
      PERMISSIONS.BOSS_FIGHT_CREATE,
      PERMISSIONS.BOSS_FIGHT_UPDATE,
      PERMISSIONS.PROCTORING_VIEW,
      PERMISSIONS.PROCTORING_REVIEW,
      PERMISSIONS.REPORTS_VIEW,
    ],
  },
  {
    code: SYSTEM_ROLE_CODES.STUDENT,
    name: "Student",
    description: "Enrolled student operating within an assigned institute branch.",
    scope: "BRANCH",
    isSystem: true,
    isDefault: true,
    defaultPermissionKeys: LEARNER_BASE_PERMISSIONS,
  },
  {
    code: SYSTEM_ROLE_CODES.PUBLIC_STUDENT,
    name: "Public Student",
    description: "Independent outside student registered directly on the platform.",
    scope: "PUBLIC",
    isSystem: true,
    isDefault: true,
    defaultPermissionKeys: [
      ...LEARNER_BASE_PERMISSIONS,
      PERMISSIONS.SUBSCRIPTIONS_SELF_PURCHASE,
    ],
  },
] as const;
