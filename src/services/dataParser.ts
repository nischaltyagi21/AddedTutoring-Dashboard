/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { StudentTutorHours, SessionRecord } from '../types/tutoring';
import { GoogleSheetTabInfo, isRedSheetColor } from './driveSheetsApi';

/**
 * Cleans string into numeric amount
 */
export function parseNumeric(val: any): number {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val) return 0;
  const str = String(val).replace(/[^0-9.-]/g, '');
  const parsed = parseFloat(str);
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Extracts tutor's name from spreadsheet title (e.g. "Mohseena Ma'am - Session Tracker" -> "Mohseena Ma'am")
 */
export function extractTutorNameFromTitle(title: string): string {
  if (!title) return 'Unknown Tutor';
  const clean = title.replace(/[-–—]?\s*(session|hours|tracker|sheet|tutoring).*/i, '').trim();
  return clean || title.trim();
}

/**
 * Parses a single Tutor Google Sheet (containing one tab per student)
 * Matches layout shown in Image 1:
 * - Columns A-G: Date (DD/MM/YY), Duration, Tutor's Feedback, Next Session Homework, Homework Status, Test score
 * - Columns I-L: Summary block:
 *     Date of renewal | Number Hours | Total hours completed = 10
 *                                    Total hours renew = 10
 *                                    Hours remaning = 0
 */
function pickSummaryValue(
  row: (string | number | boolean | null)[],
  rows: (string | number | boolean | null)[][],
  r: number,
  c: number
): string | number | boolean | null | undefined {
  const rightCell = row[c + 1];
  if (rightCell !== undefined && rightCell !== null && String(rightCell).trim() !== '') {
    return rightCell;
  }
  const belowCell = rows[r + 1]?.[c];
  if (belowCell !== undefined && belowCell !== null && String(belowCell).trim() !== '') {
    return belowCell;
  }
  return undefined;
}

export function parseTutorSpreadsheet(
  spreadsheetId: string,
  spreadsheetTitle: string,
  tabs: GoogleSheetTabInfo[],
  tabDataMap: Map<string, (string | number | boolean | null)[][]>,
  redFormattedTabMap?: Map<string, boolean>
): StudentTutorHours[] {
  const tutorName = extractTutorNameFromTitle(spreadsheetTitle);
  const result: StudentTutorHours[] = [];

  for (const tab of tabs) {
    if (tab.sheetType && tab.sheetType !== 'GRID') {
      continue;
    }
    const tabTitle = tab.title.trim();
    // Skip general template or instruction tabs (keep Sheet1 if it is the only tab)
    if (
      /^(template|master|summary|instructions|overview)$/i.test(tabTitle) ||
      (tabs.length > 1 && /^sheet1$/i.test(tabTitle))
    ) {
      continue;
    }

    const rows = tabDataMap.get(tab.title) || tabDataMap.get(tabTitle) || [];
    if (!rows || rows.length === 0) continue;

    let renewalHours = 0;
    let completedHours = 0;
    let remainingHours = 0;
    let dateOfRenewal = '';
    let isRedLined =
      Boolean(redFormattedTabMap?.get(tab.title)) ||
      Boolean(redFormattedTabMap?.get(tabTitle));
    const sessions: SessionRecord[] = [];

    // Check if tab has a red tabColor or tabColorStyle set in Google Sheets (red line indicator)
    if (
      isRedSheetColor(tab.tabColor) ||
      isRedSheetColor(tab.tabColorStyle?.rgbColor)
    ) {
      isRedLined = true;
    }

    // Check if tab title has inactive or red-line markers (e.g. "Testing Student", "[Red]", "(Inactive)")
    if (
      /testing\s*student/i.test(tabTitle) ||
      /\binactive\b/i.test(tabTitle) ||
      /red\s*line/i.test(tabTitle) ||
      /\[red\]/i.test(tabTitle) ||
      /\(paused\)/i.test(tabTitle) ||
      /\bdiscontinued\b/i.test(tabTitle)
    ) {
      isRedLined = true;
    }

    // Scan cells for the Summary block (Columns I-L or wherever "Total hours completed" is written)
    let foundSummaryBlock = false;
    let headerRowIndex = 0;

    for (let r = 0; r < Math.min(rows.length, 30); r++) {
      const row = rows[r];
      if (!row) continue;

      const col0 = String(row[0] || '').trim();
      if (/^date\b/i.test(col0)) {
        headerRowIndex = r;
      }

      for (let c = 0; c < row.length; c++) {
        const cell = String(row[c] || '').trim();
        if (!cell) continue;

        // Check for explicit red line or inactive status markers (avoid false positives inside session feedback text)
        const isOutsideFeedbackCols = r === 0 || c >= 7;
        if (
          /red\s*line/i.test(cell) ||
          /testing\s*student/i.test(cell) ||
          /status\s*[:=]\s*(inactive|paused|discontinued|red)/i.test(cell) ||
          /^\s*(inactive|paused|discontinued|red\s*line|stopped)\s*$/i.test(cell) ||
          (isOutsideFeedbackCols && /\binactive\b/i.test(cell))
        ) {
          isRedLined = true;
        }

        // Check for "Date of renewal"
        if (/date\s*of\s*renewal/i.test(cell)) {
          const val = pickSummaryValue(row, rows, r, c);
          if (val !== undefined) dateOfRenewal = String(val).trim();
        }

        // Check for "Total hours completed"
        if (/total\s*hours\s*completed/i.test(cell)) {
          foundSummaryBlock = true;
          const val = pickSummaryValue(row, rows, r, c);
          if (val !== undefined) {
            completedHours = parseNumeric(val);
          } else if (/=\s*[\d.]+/.test(cell)) {
            completedHours = parseNumeric(cell.split('=').pop());
          }
        }

        // Check for "Total hours renew" or "Renewal hours"
        if (/total\s*hours\s*renew/i.test(cell) || /renewal\s*hours/i.test(cell)) {
          foundSummaryBlock = true;
          const val = pickSummaryValue(row, rows, r, c);
          if (val !== undefined) {
            renewalHours = parseNumeric(val);
          } else if (/=\s*[\d.]+/.test(cell)) {
            renewalHours = parseNumeric(cell.split('=').pop());
          }
        }

        // Check for "Hours remaning" or "Hours remaining"
        if (/hours\s*reman/i.test(cell) || /hours\s*remain/i.test(cell)) {
          foundSummaryBlock = true;
          const val = pickSummaryValue(row, rows, r, c);
          if (val !== undefined) {
            remainingHours = parseNumeric(val);
          } else if (/=\s*[\d.]+/.test(cell)) {
            remainingHours = parseNumeric(cell.split('=').pop());
          }
        }
      }
    }

    // Parse individual session rows (after the header row)
    let computedDurationSum = 0;
    for (let r = headerRowIndex + 1; r < rows.length; r++) {
      const row = rows[r];
      if (!row || row.length === 0) continue;

      const dateVal = String(row[0] || '').trim();
      if (!dateVal || /^date\b/i.test(dateVal)) continue;

      const durVal = parseNumeric(row[1]);

      if (durVal > 0 || row[2]) {
        if (durVal > 0) computedDurationSum += durVal;
        sessions.push({
          id: `${tabTitle}-${r}`,
          date: dateVal,
          duration: durVal || 1,
          tutorsFeedback: row[2] ? String(row[2]).trim() : undefined,
          nextSessionHomework: row[3] ? String(row[3]).trim() : undefined,
          homeworkStatus: row[5] ? String(row[5]).trim() : undefined,
          testScore: row[6] ? String(row[6]).trim() : undefined,
        });
      }
    }

    // Skip tabs that have neither a summary block nor any session entries
    if (!foundSummaryBlock && sessions.length === 0) {
      continue;
    }

    // If summary block didn't provide completedHours or if computed sessions sum is valid, reconcile
    if (!foundSummaryBlock || completedHours === 0) {
      completedHours = computedDurationSum;
    }
    if (renewalHours === 0 && completedHours > 0) {
      renewalHours = Math.max(10, completedHours);
    }
    if (remainingHours === 0 && renewalHours > 0) {
      remainingHours = Math.max(0, renewalHours - completedHours);
    }

    result.push({
      tutorName,
      sheetId: spreadsheetId,
      studentTabName: tabTitle,
      dateOfRenewal: dateOfRenewal || undefined,
      renewalHours,
      completedHours,
      remainingHours,
      isRedLined,
      sessions,
    });
  }

  return result;
}
