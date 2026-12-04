/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  SessionRecord,
  StudentTutorHours,
  DateFilterPreset,
  DateFilterState,
} from '../types/tutoring';

const MONTH_MAP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

/**
 * Normalizes a Date to local midnight for clean day-diff math
 */
export function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Parses tracker date strings such as:
 * - "03/20/26", "4/17/26", "20/3/26", "24/12/2025"
 * - "24 March", "13 April", "8 May", "20 August", "13 April 2026"
 * - "2026-08-20"
 */
export function parseTrackerDate(
  rawDate: string | undefined,
  preferDayFirst = false,
  referenceNow: Date = new Date()
): Date | null {
  if (!rawDate) return null;
  const trimmed = rawDate.trim();
  if (!trimmed) return null;

  // 1. ISO YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const candidate = new Date(year, month, day);
    return isNaN(candidate.getTime()) ? null : candidate;
  }

  // 2. Numeric slash or dash format: A/B/YY or A/B/YYYY
  const slashMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (slashMatch) {
    const p1 = Number(slashMatch[1]);
    const p2 = Number(slashMatch[2]);
    let year = Number(slashMatch[3]);
    if (year < 100) year += 2000;

    let month: number;
    let day: number;

    if (p1 > 12 && p2 <= 12) {
      // Unambiguously DD/MM/YY
      day = p1;
      month = p2 - 1;
    } else if (p2 > 12 && p1 <= 12) {
      // Unambiguously MM/DD/YY
      month = p1 - 1;
      day = p2;
    } else if (preferDayFirst) {
      day = p1;
      month = p2 - 1;
    } else {
      month = p1 - 1;
      day = p2;
    }

    if (month < 0 || month > 11 || day < 1 || day > 31) return null;
    const candidate = new Date(year, month, day);
    return isNaN(candidate.getTime()) ? null : candidate;
  }

  // 3. Day + Month name (e.g., "24 March", "8 May", "20 August", "13 April 2026")
  const dayMonthMatch = trimmed.match(/^(\d{1,2})\s+([A-Za-z]+)(?:\s+(\d{2,4}))?$/);
  if (dayMonthMatch) {
    const day = Number(dayMonthMatch[1]);
    const monthKey = dayMonthMatch[2].toLowerCase();
    const month = MONTH_MAP[monthKey];
    if (month === undefined || day < 1 || day > 31) return null;

    let year: number;
    if (dayMonthMatch[3]) {
      year = Number(dayMonthMatch[3]);
      if (year < 100) year += 2000;
    } else {
      year = referenceNow.getFullYear();
      const candidate = new Date(year, month, day);
      // If omitting year puts the session > 15 days in the future, treat as previous year
      const diffFutureDays =
        (startOfLocalDay(candidate).getTime() - startOfLocalDay(referenceNow).getTime()) /
        86400000;
      if (diffFutureDays > 15) {
        year -= 1;
      }
    }

    const candidate = new Date(year, month, day);
    return isNaN(candidate.getTime()) ? null : candidate;
  }

  // 4. Month + Day (e.g., "March 24" or "Aug 20, 2026")
  const monthDayMatch = trimmed.match(/^([A-Za-z]+)\s+(\d{1,2})(?:,?\s*(\d{2,4}))?$/);
  if (monthDayMatch) {
    const monthKey = monthDayMatch[1].toLowerCase();
    const day = Number(monthDayMatch[2]);
    const month = MONTH_MAP[monthKey];
    if (month === undefined || day < 1 || day > 31) return null;

    let year: number;
    if (monthDayMatch[3]) {
      year = Number(monthDayMatch[3]);
      if (year < 100) year += 2000;
    } else {
      year = referenceNow.getFullYear();
      const candidate = new Date(year, month, day);
      const diffFutureDays =
        (startOfLocalDay(candidate).getTime() - startOfLocalDay(referenceNow).getTime()) /
        86400000;
      if (diffFutureDays > 15) {
        year -= 1;
      }
    }

    const candidate = new Date(year, month, day);
    return isNaN(candidate.getTime()) ? null : candidate;
  }

  // Fallback native Date parse
  const parsed = new Date(trimmed);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Finds the latest session from a list of SessionRecords by comparing parsed dates
 * (falling back to the last entry if dates cannot be parsed).
 */
export function getLatestSessionInfo(
  sessions: SessionRecord[],
  referenceNow: Date = new Date()
): {
  lastSessionDate?: string;
  lastSessionTimestamp?: number;
  daysSinceLastSession?: number;
  lastFeedback?: string;
} {
  if (!sessions || sessions.length === 0) {
    return {};
  }

  // Detect if any numeric date in this tracker unambiguously uses DD/MM (first number > 12)
  const preferDayFirst = sessions.some((s) => {
    const m = s.date.trim().match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
    return m ? Number(m[1]) > 12 && Number(m[2]) <= 12 : false;
  });

  let latestSession: SessionRecord = sessions[sessions.length - 1];
  let latestDate: Date | null = null;

  for (const sess of sessions) {
    const parsed = parseTrackerDate(sess.date, preferDayFirst, referenceNow);
    if (parsed) {
      if (!latestDate || parsed.getTime() >= latestDate.getTime()) {
        latestDate = parsed;
        latestSession = sess;
      }
    }
  }

  if (!latestDate) {
    return {
      lastSessionDate: latestSession.date,
      lastFeedback: latestSession.tutorsFeedback,
    };
  }

  const todayMs = startOfLocalDay(referenceNow).getTime();
  const lastMs = startOfLocalDay(latestDate).getTime();
  const diffDays = Math.max(0, Math.floor((todayMs - lastMs) / 86400000));

  return {
    lastSessionDate: latestSession.date,
    lastSessionTimestamp: lastMs,
    daysSinceLastSession: diffDays,
    lastFeedback: latestSession.tutorsFeedback,
  };
}

/**
 * Formats today's date as DD/MM/YY for tracker renewal entries
 */
export function formatTodayDDMMYY(date: Date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yy = String(date.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
}

/**
 * Formats a local Date into YYYY-MM-DD for <input type="date">
 */
export function formatYYYYMMDD(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Parses a YYYY-MM-DD input string into local midnight Date (avoids UTC timezone shift)
 */
export function parseInputDateYYYYMMDD(value: string | undefined): Date | null {
  if (!value) return null;
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Formats YYYY-MM-DD into a clean human-readable label (e.g. "15 Nov 2026")
 */
export function formatReadableDateLabel(value: string): string {
  const parsed = parseInputDateYYYYMMDD(value);
  if (!parsed) return value;
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats YYYY-MM into a clean readable month label (e.g. "Nov 2026")
 */
export function formatReadableMonthLabel(monthStr: string): string {
  const m = monthStr.trim().match(/^(\d{4})-(\d{2})$/);
  if (!m) return monthStr;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, 1);
  return d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

/**
 * Returns { startDate, endDate } for a YYYY-MM month string
 */
export function getMonthDateRange(monthStr: string): {
  startDate: string;
  endDate: string;
} {
  const m = monthStr.trim().match(/^(\d{4})-(\d{2})$/);
  if (!m) return { startDate: '', endDate: '' };
  const year = Number(m[1]);
  const monthIdx = Number(m[2]) - 1;
  const start = new Date(year, monthIdx, 1);
  const end = new Date(year, monthIdx + 1, 0);
  return { startDate: formatYYYYMMDD(start), endDate: formatYYYYMMDD(end) };
}

/**
 * Computes YYYY-MM-DD start/end bounds for quick date filter presets
 */
export function getDatePresetRange(
  preset: DateFilterPreset,
  referenceNow: Date = new Date()
): { startDate: string; endDate: string } {
  const today = startOfLocalDay(referenceNow);

  switch (preset) {
    case 'all':
      return { startDate: '', endDate: '' };
    case 'today': {
      const todayStr = formatYYYYMMDD(today);
      return { startDate: todayStr, endDate: todayStr };
    }
    case 'last_7': {
      const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
      return { startDate: formatYYYYMMDD(start), endDate: formatYYYYMMDD(today) };
    }
    case 'last_30': {
      const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29);
      return { startDate: formatYYYYMMDD(start), endDate: formatYYYYMMDD(today) };
    }
    case 'this_month':
    case 'month': {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      return { startDate: formatYYYYMMDD(start), endDate: formatYYYYMMDD(end) };
    }
    case 'last_month': {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const end = new Date(today.getFullYear(), today.getMonth(), 0);
      return { startDate: formatYYYYMMDD(start), endDate: formatYYYYMMDD(end) };
    }
    case 'exact_date': {
      const todayStr = formatYYYYMMDD(today);
      return { startDate: todayStr, endDate: todayStr };
    }
    default:
      return { startDate: '', endDate: '' };
  }
}

function getNormalizedBoundsMs(
  startDateStr: string,
  endDateStr: string
): { startMs: number | null; endMs: number | null } {
  const s = parseInputDateYYYYMMDD(startDateStr);
  const e = parseInputDateYYYYMMDD(endDateStr);
  let startMs = s ? startOfLocalDay(s).getTime() : null;
  let endMs = e ? startOfLocalDay(e).getTime() : null;

  if (startMs !== null && endMs !== null && startMs > endMs) {
    const tmp = startMs;
    startMs = endMs;
    endMs = tmp;
  }

  return { startMs, endMs };
}

/**
 * Filters a student's sessions to those falling inside [startDateStr, endDateStr]
 */
export function filterSessionsByDateRange(
  sessions: SessionRecord[],
  startDateStr: string,
  endDateStr: string,
  referenceNow: Date = new Date()
): SessionRecord[] {
  const { startMs, endMs } = getNormalizedBoundsMs(startDateStr, endDateStr);
  if (startMs === null && endMs === null) return sessions;

  const preferDayFirst = sessions.some((s) => {
    const m = s.date.trim().match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
    return m ? Number(m[1]) > 12 && Number(m[2]) <= 12 : false;
  });

  return sessions.filter((sess) => {
    const parsed = parseTrackerDate(sess.date, preferDayFirst, referenceNow);
    if (!parsed) return false;
    const ms = startOfLocalDay(parsed).getTime();
    if (startMs !== null && ms < startMs) return false;
    if (endMs !== null && ms > endMs) return false;
    return true;
  });
}

/**
 * Filters the entire StudentTutorHours dataset by the active global DateFilterState.
 * Matching records keep only sessions inside the selected date window, and update
 * completedHours to reflect hours logged within that window.
 */
export function filterTutorHoursByDate(
  list: StudentTutorHours[],
  filter: DateFilterState,
  referenceNow: Date = new Date()
): StudentTutorHours[] {
  const { startMs, endMs } = getNormalizedBoundsMs(filter.startDate, filter.endDate);
  if (startMs === null && endMs === null) {
    return list;
  }

  const results: StudentTutorHours[] = [];

  for (const item of list) {
    const matchingSessions = filterSessionsByDateRange(
      item.sessions,
      filter.startDate,
      filter.endDate,
      referenceNow
    );

    if (matchingSessions.length > 0) {
      const completedInRange =
        Math.round(
          matchingSessions.reduce((sum, s) => sum + Number(s.duration || 0), 0) * 100
        ) / 100;

      results.push({
        ...item,
        sessions: matchingSessions,
        completedHours: completedInRange,
      });
      continue;
    }

    // If student has no logged sessions yet (e.g., newly added), check dateOfRenewal
    if (item.sessions.length === 0 && item.dateOfRenewal) {
      const renewalDate = parseTrackerDate(item.dateOfRenewal, true, referenceNow);
      if (renewalDate) {
        const ms = startOfLocalDay(renewalDate).getTime();
        const inStart = startMs === null || ms >= startMs;
        const inEnd = endMs === null || ms <= endMs;
        if (inStart && inEnd) {
          results.push({ ...item });
        }
      }
    }
  }

  return results;
}
