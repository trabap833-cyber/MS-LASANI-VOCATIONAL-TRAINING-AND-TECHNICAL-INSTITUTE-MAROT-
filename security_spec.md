# Security Specification — MS Lassani Vocational Training Technical & General Institute, Marot

## 1. Core Data Invariants
1. **Bootstrap Immutability**: `/config/bootstrap` can only be created once when it does not already exist, and never updated or deleted. Public Super Admin self-registration is impossible after bootstrap.
2. **Role Integrity & Privilege Escalation Guard**: Users cannot self-assign `super_admin`, `admin`, or `teacher` roles during `users/{uid}` creation unless backed by an unused `/roleInvites/{inviteId}` matching their verified email or the initial bootstrap claim. Users can never modify their own `role`, `status`, or `permissions`.
3. **PII Isolation**: `/admissions` and `/students` contain sensitive personal information (CNIC, phone, address, DOB). Unauthenticated users and unrelated students cannot read `/admissions` or `/students`. Public status lookup uses `/admissionStatus/{applicationNumber}` which contains zero PII.
4. **Teacher Scope Isolation**: Teachers can only mark attendance, create tests, grade submissions, and publish results for classes where `class.teacherUid == request.auth.uid`.
5. **Student Submission & Result Isolation**: Students can only read/create their own `/submissions` and can only read `/results` where `studentUid == request.auth.uid && published == true`.
6. **Immutable Audit Trail**: `/auditLogs` is append-only for authenticated staff and read-only for `super_admin`. Updates and deletes are unconditionally denied.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Bootstrap Overwrite**: Unauthenticated `setDoc('/config/bootstrap', { initialized: true, superAdminUid: 'attacker', ... })` after bootstrap exists.
2. **Self-Assigned Super Admin on Profile Create**: Authenticated student creates `/users/{uid}` with `{ role: 'super_admin', status: 'active' }` without a valid `roleInvite` or bootstrap document.
3. **Role Escalation via Profile Update**: Authenticated student updates `/users/{uid}` with `{ role: 'admin' }` or `{ permissions: { canApproveAdmissions: true } }`.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to write to `/courses` or `/users/{uid}`.
5. **Shadow Field Injection on Admission**: Public applicant submits `/admissions/adm1` with extra ghost field `{ isVerified: true, status: 'approved' }`.
6. **PII Scraping on Admissions**: Student or unauthenticated user attempts `getDocs(collection(db, 'admissions'))` to dump applicant CNICs and phone numbers.
7. **Unrelated Student Record Read**: Student A attempts `getDoc('/students/studentB')` to view Student B's CNIC and address.
8. **Unpublished Exam Result Snooping**: Student reads `/results/res1` where `studentUid == student.uid` and `published == false`.
9. **Other Student Submission Snooping**: Student A attempts `getDoc('/submissions/sub_studentB')`.
10. **Cross-Class Teacher Tampering**: Teacher A creates `/tests/test1` or `/attendance/att1` targeting `classId` assigned to Teacher B.
11. **Audit Log Tampering**: Admin attempts `updateDoc('/auditLogs/log1', { action: 'redacted' })` or `deleteDoc('/auditLogs/log1')`.
12. **Resource Exhaustion ID Poisoning**: Attacker attempts `setDoc('/admissions/' + 'a'.repeat(500), ...)` exceeding 128-char ID bounds.
