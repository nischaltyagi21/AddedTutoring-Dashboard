/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SessionRecord {
  id: string;
  date: string;
  duration: number; // in hours, e.g. 1, 1.5, 2
  tutorsFeedback?: string;
  nextSessionHomework?: string;
  homeworkStatus?: string;
  testScore?: string;
}

export interface StudentTutorHours {
  tutorName: string;
  sheetId?: string;
  studentTabName: string;
  dateOfRenewal?: string;
  renewalHours: number;
  completedHours: number;
  remainingHours: number;
  isRedLined?: boolean; // If a red line / strikethrough / red tab is on the sheet
  isCustomAdded?: boolean; // Added directly from the dashboard Add Student workflow
  sessions: SessionRecord[];
}

export interface AggregatedStudent {
  studentName: string;
  normalizedName: string;
  totalRenewalHours: number;
  totalCompletedHours: number;
  totalRemainingHours: number;
  isRedLined?: boolean; // Red-lined in Google sheet
  tutors: StudentTutorHours[];
  tutorNames: string[];
  status: 'active' | 'renewal_needed' | 'completed' | 'inactive';
  lastSessionDate?: string;
  lastSessionTimestamp?: number;
  daysSinceLastSession?: number;
  lastSessionFeedback?: string;
  isOverTenDaysInactive?: boolean;
}

export interface TutorProfile {
  tutorName: string;
  sheetId?: string;
  totalStudents: number;
  activeStudentsCount: number;
  inactiveStudentsCount: number;
  totalSessions: number;
  totalHoursRenewal: number;
  totalHoursCompleted: number;
  totalHoursRemaining: number;
  students: {
    studentName: string;
    renewalHours: number;
    completedHours: number;
    remainingHours: number;
    dateOfRenewal?: string;
    isRedLined?: boolean;
    status: 'active' | 'renewal_needed' | 'completed' | 'inactive';
    sessionCount: number;
    lastSessionDate?: string;
    daysSinceLastSession?: number;
    isOverTenDaysInactive?: boolean;
  }[];
}

export interface TutorStudentPair {
  tutorName: string;
  studentName: string;
  renewalHours: number;
  completedHours: number;
  remainingHours: number;
  dateOfRenewal?: string;
  isRedLined?: boolean;
  sessionCount: number;
  lastSessionDate?: string;
  daysSinceLastSession?: number;
  lastSessionFeedback?: string;
  isOverTenDaysInactive?: boolean;
  status: 'active' | 'renewal_needed' | 'completed' | 'inactive';
}

export interface DriveFolderConfig {
  studentHoursFolderId: string;
  studentHoursFolderName?: string;
  studentHoursResourceKey?: string;
  autoSyncIntervalMinutes: number; // 0 for off, 1, 5, 15
}

export interface NewStudentInput {
  tutorName: string;
  studentName: string;
  renewalHours: number;
  dateOfRenewal: string;
  isRedLined?: boolean;
  firstSessionDate?: string;
  firstSessionDuration?: number;
  firstSessionFeedback?: string;
}

export type DateFilterPreset =
  | 'all'
  | 'today'
  | 'last_7'
  | 'last_30'
  | 'this_month'
  | 'last_month'
  | 'month'
  | 'exact_date'
  | 'custom';

export interface DateFilterState {
  preset: DateFilterPreset;
  startDate: string; // YYYY-MM-DD or ''
  endDate: string;   // YYYY-MM-DD or ''
}

export interface TutoringAppData {
  aggregatedStudents: AggregatedStudent[];
  tutorProfiles: TutorProfile[];
  tutorStudentPairs: TutorStudentPair[];

  // Hours & Follow-Up KPIs
  totalActiveStudents: number;
  totalInactiveStudents: number;
  overTenDaysInactiveCount: number;
  totalTutorsCount: number;
  totalHoursCompleted: number;
  totalHoursRemaining: number;
  totalHoursPurchased: number;
  renewalNeededCount: number;

  lastSyncedAt: string;
  dataSource: 'live_google_drive' | 'demo_snapshot';
  syncStatus: 'idle' | 'syncing' | 'success' | 'error';
  errorMessage?: string;
}
