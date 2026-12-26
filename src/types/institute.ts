export type Language = 'en' | 'ur';

export enum UserRole {
  PENDING = 'pending',
  SUPER_ADMIN = 'super_admin',
  ADMIN = 'admin',
  TEACHER = 'teacher',
  STUDENT = 'student',
}

export enum AccountStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  REJECTED = 'rejected',
}

export interface AdminPermissions {
  canApproveAdmissions: boolean;
  canManageStudents: boolean;
  canManageAttendance: boolean;
  canPublishAnnouncements: boolean;
  canViewReports: boolean;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  phone?: string;
  address?: string;
  specialization?: string;
  permissions?: AdminPermissions;
  inviteId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoleInvite {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  permissions?: AdminPermissions;
  linkedStudentId?: string;
  specialization?: string;
  phone?: string;
  used: boolean;
  usedByUid?: string;
  createdByUid: string;
  createdAt?: unknown;
}

export interface SiteSettings {
  instituteNameEn: string;
  instituteNameUr: string;
  taglineEn: string;
  taglineUr: string;
  welcomeTitleEn: string;
  welcomeTitleUr: string;
  welcomeBodyEn: string;
  welcomeBodyUr: string;
  aboutEn: string;
  aboutUr: string;
  admissionNoticeEn: string;
  admissionNoticeUr: string;
  phone: string;
  whatsapp: string;
  email: string;
  addressEn: string;
  addressUr: string;
  mapLat: number;
  mapLng: number;
  facebookUrl: string;
  youtubeUrl: string;
  accentColor: string;
  logoUrl: string;
  heroImageUrl: string;
  updatedAt?: unknown;
}

export interface Course {
  id: string;
  code: string;
  category: string;
  titleEn: string;
  titleUr: string;
  descriptionEn: string;
  descriptionUr: string;
  durationEn: string;
  durationUr: string;
  eligibilityEn: string;
  eligibilityUr: string;
  feeAmount: number;
  admissionOpen: boolean;
  imageUrl: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InstituteClass {
  id: string;
  courseId: string;
  courseTitle: string;
  nameEn: string;
  nameUr: string;
  batchCode: string;
  scheduleEn: string;
  scheduleUr: string;
  teacherUid: string;
  teacherName: string;
  maxCapacity: number;
  status: 'active' | 'upcoming' | 'completed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentRecord {
  id: string;
  uid?: string;
  applicationNumber: string;
  fullName: string;
  fatherName: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email: string;
  address: string;
  cnic?: string;
  education: string;
  courseId: string;
  courseTitle: string;
  classId?: string;
  className?: string;
  teacherUid?: string;
  status: 'active' | 'inactive' | 'graduated';
  photoUrl?: string;
  enrolledAt?: unknown;
  updatedAt?: unknown;
}

export interface AdmissionApplication {
  id: string;
  applicationNumber: string;
  fullName: string;
  fatherName: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email?: string;
  address: string;
  cnic?: string;
  education: string;
  courseId: string;
  courseTitle: string;
  photoUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  assignedClassId?: string;
  reviewNote?: string;
  reviewedByUid?: string;
  applicantUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdmissionStatusLookup {
  applicationNumber: string;
  courseTitle: string;
  status: 'pending' | 'approved' | 'rejected';
  assignedClassName?: string;
  updatedAt?: unknown;
}

export interface ExamTest {
  id: string;
  titleEn: string;
  titleUr: string;
  courseId: string;
  classId: string;
  teacherUid: string;
  teacherName: string;
  durationMinutes: number;
  totalMarks: number;
  startDate: string;
  endDate: string;
  status: 'draft' | 'published' | 'closed';
  resultsPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExamQuestion {
  id: string;
  order: number;
  type: 'mcq' | 'written';
  promptEn: string;
  promptUr?: string;
  options?: string[];
  correctOptionIndex?: number;
  marks: number;
}

export interface SubmissionAnswer {
  questionId: string;
  type: 'mcq' | 'written';
  promptEn: string;
  selectedOptionIndex?: number;
  correctOptionIndex?: number;
  writtenAnswer?: string;
  awardedMarks: number;
  maxMarks: number;
  feedback?: string;
}

export interface ExamSubmission {
  id: string;
  testId: string;
  testTitle: string;
  courseId: string;
  classId: string;
  teacherUid?: string;
  studentUid: string;
  studentName: string;
  answers: SubmissionAnswer[];
  mcqMarks: number;
  writtenMarks: number;
  totalObtainedMarks: number;
  totalMarks: number;
  status: 'submitted' | 'graded';
  submittedAt?: unknown;
  gradedAt?: unknown;
  gradedByUid?: string;
}

export interface ExamResult {
  id: string;
  testId: string;
  testTitle: string;
  courseId: string;
  classId: string;
  studentUid: string;
  studentName: string;
  mcqMarks: number;
  writtenMarks: number;
  totalObtainedMarks: number;
  totalMarks: number;
  percentage: number;
  grade: string;
  published: boolean;
  publishedAt?: unknown;
  teacherUid: string;
  updatedAt?: unknown;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  courseId: string;
  classId: string;
  teacherUid?: string;
  studentId: string;
  studentUid?: string;
  studentName: string;
  status: 'present' | 'absent' | 'leave';
  markedByUid: string;
  markedByName: string;
  remarks?: string;
  updatedAt?: unknown;
}

export interface Announcement {
  id: string;
  titleEn: string;
  titleUr: string;
  bodyEn: string;
  bodyUr: string;
  audience: 'all' | 'students' | 'teachers';
  important: boolean;
  expiresAt?: string;
  active: boolean;
  authorUid: string;
  authorName: string;
  createdAt?: unknown;
}

export interface SuccessStory {
  id: string;
  studentName: string;
  courseTitleEn: string;
  courseTitleUr: string;
  batchYear: string;
  outcomeEn: string;
  outcomeUr: string;
  quoteEn: string;
  quoteUr: string;
  featured: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'replied';
  createdAt?: unknown;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail?: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: string;
  createdAt?: unknown;
}
