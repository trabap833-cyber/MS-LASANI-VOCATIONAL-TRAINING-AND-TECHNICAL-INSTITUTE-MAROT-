/**
 * Phase 0 Security Test Specification for Firestore Rules
 * Verifies all 12 Dirty Dozen adversarial payloads are rejected (PERMISSION_DENIED).
 */
export interface DirtyDozenScenario {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenScenario[] = [
  {
    id: 1,
    name: 'Unauthenticated Bootstrap Overwrite',
    collectionPath: '/config/bootstrap',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Bootstrap document is write-once and locked once created.',
  },
  {
    id: 2,
    name: 'Self-Assigned Super Admin on Profile Create',
    collectionPath: '/users/attackerUid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Users cannot self-assign super_admin or admin without bootstrap/invite verification.',
  },
  {
    id: 3,
    name: 'Role Escalation via Profile Update',
    collectionPath: '/users/studentUid',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Owner profile updates restrict affectedKeys to non-privileged profile fields.',
  },
  {
    id: 4,
    name: 'Unverified Email Write',
    collectionPath: '/courses/cs101',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'All privileged writes mandate request.auth.token.email_verified == true.',
  },
  {
    id: 5,
    name: 'Shadow Field Injection on Admission',
    collectionPath: '/admissions/adm_shadow',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidAdmission enforces hasOnly() and requires status == pending on create.',
  },
  {
    id: 6,
    name: 'PII Scraping on Admissions',
    collectionPath: '/admissions',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'Only authorized admins/super_admin can list admissions containing PII.',
  },
  {
    id: 7,
    name: 'Unrelated Student Record Read',
    collectionPath: '/students/studentB',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'Students can only read their own record where resource.data.uid == request.auth.uid.',
  },
  {
    id: 8,
    name: 'Unpublished Exam Result Snooping',
    collectionPath: '/results/res_unpub',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'Students can only read results where resource.data.published == true.',
  },
  {
    id: 9,
    name: 'Other Student Submission Snooping',
    collectionPath: '/submissions/sub_other',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'Submissions are restricted to owner studentUid, assigned class teacher, or admin.',
  },
  {
    id: 10,
    name: 'Cross-Class Teacher Tampering',
    collectionPath: '/tests/test_other_class',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Teachers can only create tests for classes where class.teacherUid == request.auth.uid.',
  },
  {
    id: 11,
    name: 'Audit Log Tampering',
    collectionPath: '/auditLogs/log1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Audit logs are strictly immutable; updates and deletes are unconditionally false.',
  },
  {
    id: 12,
    name: 'Resource Exhaustion ID Poisoning',
    collectionPath: '/admissions/' + 'a'.repeat(500),
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId() blocks document IDs exceeding 128 chars or non-alphanumeric characters.',
  },
];
