/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface GoogleDriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  shortcutDetails?: {
    targetId?: string;
    targetMimeType?: string;
  };
}

export interface SheetRgbColor {
  red?: number;
  green?: number;
  blue?: number;
}

export interface GoogleSheetTabInfo {
  sheetId: number;
  title: string;
  index: number;
  sheetType?: string;
  rowCount?: number;
  columnCount?: number;
  tabColor?: SheetRgbColor;
  tabColorStyle?: { rgbColor?: SheetRgbColor };
}

export interface FolderScanResult {
  spreadsheets: GoogleDriveFile[];
  excelFilesCount: number;
  subfoldersScanned: number;
}

export interface GoogleSpreadsheetMetadata {
  id: string;
  title: string;
  sheets: GoogleSheetTabInfo[];
}

export interface SheetValueRange {
  range: string;
  majorDimension?: string;
  values?: (string | number | boolean | null)[][];
}

export interface SheetRedLineInspection {
  hasRedFormatting: boolean;
  reason?: string;
}

export class GoogleApiError extends Error {
  status: number;
  reason?: string;

  constructor(message: string, status: number, reason?: string) {
    super(message);
    this.name = 'GoogleApiError';
    this.status = status;
    this.reason = reason;
  }
}

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

// Minimum gap between Google Sheets API read requests to stay comfortably under 60 req/min/user
const SHEETS_MIN_INTERVAL_MS = 350;
let lastSheetsCallTimestamp = 0;
let sheetsQueueTail: Promise<void> = Promise.resolve();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function enqueueSheetsCall<T>(fn: () => Promise<T>): Promise<T> {
  const run = sheetsQueueTail.then(async () => {
    const elapsed = Date.now() - lastSheetsCallTimestamp;
    if (elapsed < SHEETS_MIN_INTERVAL_MS) {
      await sleep(SHEETS_MIN_INTERVAL_MS - elapsed);
    }
    lastSheetsCallTimestamp = Date.now();
    return fn();
  });
  sheetsQueueTail = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function fetchSheetsApi(
  url: string,
  accessToken: string,
  options: { maxRetries?: number } = {}
): Promise<Response> {
  const maxRetries = options.maxRetries ?? 3;
  let attempt = 0;

  while (true) {
    const res = await enqueueSheetsCall(() =>
      fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
    );

    if (res.status !== 429 && res.status !== 503) {
      return res;
    }

    if (attempt >= maxRetries) {
      return res;
    }

    const retryAfterHeader = res.headers.get('Retry-After');
    const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
    const backoffMs =
      !isNaN(retryAfterSec) && retryAfterSec > 0
        ? Math.min(retryAfterSec * 1000, 20000)
        : Math.min(4000 * Math.pow(2, attempt), 16000);

    attempt++;
    await sleep(backoffMs);
  }
}

async function parseGoogleApiError(res: Response, fallbackPrefix: string): Promise<GoogleApiError> {
  let message = `${fallbackPrefix} (${res.status})`;
  let reason: string | undefined;

  try {
    const raw = await res.text();
    const parsed = JSON.parse(raw);
    const apiErr = parsed?.error;
    if (apiErr?.message) {
      message = apiErr.message;
    }
    if (Array.isArray(apiErr?.errors) && apiErr.errors[0]?.reason) {
      reason = String(apiErr.errors[0].reason);
    }
  } catch {
    // Keep fallback message if response isn't JSON
  }

  return new GoogleApiError(message, res.status, reason);
}

/**
 * Searches for folders in Google Drive (including Shared Drives & shared folders)
 */
export async function searchDriveFolders(
  accessToken: string,
  searchName?: string
): Promise<GoogleDriveFile[]> {
  let query = "mimeType = 'application/vnd.google-apps.folder' and trashed = false";
  if (searchName && searchName.trim().length > 0) {
    const escaped = searchName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    query += ` and name contains '${escaped}'`;
  }

  const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(
    query
  )}&fields=files(id,name,mimeType,modifiedTime)&pageSize=50&orderBy=modifiedTime%20desc&supportsAllDrives=true&includeItemsFromAllDrives=true&corpora=allDrives`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw await parseGoogleApiError(res, 'Failed to list folders from Google Drive');
  }

  const data = await res.json();
  return data.files || [];
}

/**
 * Lists recent Google Spreadsheets accessible to the user
 */
export async function listRecentSpreadsheets(
  accessToken: string,
  searchName?: string
): Promise<GoogleDriveFile[]> {
  let query = "mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false";
  if (searchName && searchName.trim().length > 0) {
    const escaped = searchName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    query += ` and name contains '${escaped}'`;
  }
  const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(
    query
  )}&fields=files(id,name,mimeType,modifiedTime,webViewLink)&pageSize=40&orderBy=modifiedTime%20desc&supportsAllDrives=true&includeItemsFromAllDrives=true&corpora=allDrives`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw await parseGoogleApiError(res, 'Failed to list spreadsheets from Google Drive');
  }

  const data = await res.json();
  return data.files || [];
}

/**
 * Gets metadata for a single Google Drive item (folder, spreadsheet, or shortcut)
 */
export async function getDriveItemMetadata(
  accessToken: string,
  itemId: string,
  resourceKey?: string
): Promise<GoogleDriveFile> {
  const url = `${DRIVE_API_BASE}/files/${encodeURIComponent(
    itemId
  )}?fields=id,name,mimeType,modifiedTime,webViewLink,shortcutDetails(targetId,targetMimeType)&supportsAllDrives=true`;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
  };
  if (resourceKey) {
    headers['X-Goog-Drive-Resource-Keys'] = `${itemId}/${resourceKey}`;
  }

  const res = await fetch(url, { headers });

  if (!res.ok) {
    throw await parseGoogleApiError(res, `Failed to access Drive item ${itemId}`);
  }

  const file: GoogleDriveFile = await res.json();
  if (
    file.mimeType === 'application/vnd.google-apps.shortcut' &&
    file.shortcutDetails?.targetId
  ) {
    return getDriveItemMetadata(accessToken, file.shortcutDetails.targetId, resourceKey);
  }

  return file;
}

const EXCEL_MIME_TYPES = new Set([
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'text/csv',
]);

async function listFolderChildren(
  accessToken: string,
  folderId: string,
  resourceKey?: string
): Promise<GoogleDriveFile[]> {
  const allItems: GoogleDriveFile[] = [];
  let pageToken: string | undefined;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
  };
  if (resourceKey) {
    headers['X-Goog-Drive-Resource-Keys'] = `${folderId}/${resourceKey}`;
  }

  do {
    const query = `'${folderId}' in parents and trashed = false`;
    let url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(
      query
    )}&fields=nextPageToken,files(id,name,mimeType,modifiedTime,webViewLink,shortcutDetails(targetId,targetMimeType))&pageSize=100&orderBy=name&supportsAllDrives=true&includeItemsFromAllDrives=true&corpora=allDrives`;
    if (pageToken) {
      url += `&pageToken=${encodeURIComponent(pageToken)}`;
    }

    const res = await fetch(url, { headers });
    if (!res.ok) {
      throw await parseGoogleApiError(res, 'Failed to list files inside Drive folder');
    }

    const data = await res.json();
    if (Array.isArray(data.files)) {
      allItems.push(...data.files);
    }
    pageToken = data.nextPageToken;
  } while (pageToken && allItems.length < 500);

  return allItems;
}

/**
 * Lists all Google Sheets located inside a Drive folder (including shortcuts and up to 2 levels of subfolders)
 */
export async function listSpreadsheetsInFolder(
  accessToken: string,
  folderId: string,
  resourceKey?: string
): Promise<FolderScanResult> {
  const spreadsheets: GoogleDriveFile[] = [];
  const seenSheetIds = new Set<string>();
  const visitedFolders = new Set<string>();
  let excelFilesCount = 0;
  let subfoldersScanned = 0;

  const queue: { id: string; depth: number }[] = [{ id: folderId, depth: 0 }];

  while (queue.length > 0 && subfoldersScanned < 15) {
    const current = queue.shift()!;
    if (visitedFolders.has(current.id)) continue;
    visitedFolders.add(current.id);
    if (current.depth > 0) subfoldersScanned++;

    const children = await listFolderChildren(accessToken, current.id, resourceKey);

    for (const item of children) {
      if (item.mimeType === 'application/vnd.google-apps.spreadsheet') {
        if (!seenSheetIds.has(item.id)) {
          seenSheetIds.add(item.id);
          spreadsheets.push(item);
        }
      } else if (item.mimeType === 'application/vnd.google-apps.shortcut') {
        const targetId = item.shortcutDetails?.targetId;
        const targetMime = item.shortcutDetails?.targetMimeType;
        if (targetId && targetMime === 'application/vnd.google-apps.spreadsheet') {
          if (!seenSheetIds.has(targetId)) {
            seenSheetIds.add(targetId);
            spreadsheets.push({
              ...item,
              id: targetId,
              mimeType: targetMime,
            });
          }
        } else if (
          targetId &&
          targetMime === 'application/vnd.google-apps.folder' &&
          current.depth < 2
        ) {
          queue.push({ id: targetId, depth: current.depth + 1 });
        }
      } else if (
        item.mimeType === 'application/vnd.google-apps.folder' &&
        current.depth < 2
      ) {
        queue.push({ id: item.id, depth: current.depth + 1 });
      } else if (EXCEL_MIME_TYPES.has(item.mimeType)) {
        excelFilesCount++;
      }
    }
  }

  return { spreadsheets, excelFilesCount, subfoldersScanned };
}

/**
 * Fetches spreadsheet metadata including all sheet tabs and tab colors
 */
export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<GoogleSpreadsheetMetadata> {
  const url = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}?fields=properties.title,sheets.properties(sheetId,title,index,sheetType,gridProperties,tabColor,tabColorStyle)`;
  const res = await fetchSheetsApi(url, accessToken);

  if (!res.ok) {
    throw await parseGoogleApiError(res, 'Failed to read spreadsheet tabs');
  }

  const data = await res.json();
  return {
    id: spreadsheetId,
    title: data.properties?.title || 'Untitled Spreadsheet',
    sheets: (data.sheets || []).map((s: any) => ({
      sheetId: s.properties?.sheetId,
      title: s.properties?.title,
      index: s.properties?.index,
      sheetType: s.properties?.sheetType,
      rowCount: s.properties?.gridProperties?.rowCount,
      columnCount: s.properties?.gridProperties?.columnCount,
      tabColor: s.properties?.tabColor,
      tabColorStyle: s.properties?.tabColorStyle,
    })),
  };
}

/**
 * Checks whether an RGB color from Google Sheets API is noticeably red
 */
export function isRedSheetColor(color?: SheetRgbColor | null): boolean {
  if (!color) return false;
  const r = color.red ?? 0;
  const g = color.green ?? 0;
  const b = color.blue ?? 0;
  return r >= 0.28 && r - g >= 0.12 && r - b >= 0.12 && g <= 0.85 && g - b <= 0.18;
}

/**
 * Splits encoded `ranges=...` params so GET URLs stay safely under HTTP URL length limits (~1,800 chars)
 */
function chunkRangeItems<T>(
  items: T[],
  toRangeString: (item: T) => string,
  baseLength: number,
  maxItemsPerChunk: number,
  maxTotalUrlLength = 1850
): T[][] {
  const chunks: T[][] = [];
  let currentChunk: T[] = [];
  let currentLen = baseLength;

  for (const item of items) {
    const paramLen = `ranges=${encodeURIComponent(toRangeString(item))}&`.length;
    if (
      currentChunk.length > 0 &&
      (currentChunk.length >= maxItemsPerChunk || currentLen + paramLen > maxTotalUrlLength)
    ) {
      chunks.push(currentChunk);
      currentChunk = [];
      currentLen = baseLength;
    }
    currentChunk.push(item);
    currentLen += paramLen;
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk);
  }

  return chunks;
}

/**
 * Inspects sheet tab grid formatting (red fill rows, red border lines, red text rows, strikethrough)
 * Optimized to skip non-student / already-flagged tabs, stay within safe URL lengths, and degrade gracefully on 429.
 */
export async function batchInspectRedLineFormatting(
  accessToken: string,
  spreadsheetId: string,
  tabs: GoogleSheetTabInfo[],
  tabDataMap?: Map<string, (string | number | boolean | null)[][]>
): Promise<Map<string, boolean>> {
  const redMap = new Map<string, boolean>();
  if (tabs.length === 0) return redMap;

  const tabsNeedingGridCheck: { tab: GoogleSheetTabInfo; maxRow: number }[] = [];
  for (const tab of tabs) {
    if (tab.sheetType && tab.sheetType !== 'GRID') {
      continue;
    }
    const cleanTitle = tab.title.trim();

    // Skip template/instruction tabs that parser ignores
    if (
      /^(template|master|summary|instructions|overview)$/i.test(cleanTitle) ||
      (tabs.length > 1 && /^sheet1$/i.test(cleanTitle))
    ) {
      continue;
    }

    // Check tab colors directly (0 extra API calls)
    if (
      isRedSheetColor(tab.tabColor) ||
      isRedSheetColor(tab.tabColorStyle?.rgbColor)
    ) {
      redMap.set(tab.title, true);
      continue;
    }

    // If tab values are already fetched, skip empty tabs or tabs already flagged by title/text markers
    if (tabDataMap) {
      const rows = tabDataMap.get(tab.title) || tabDataMap.get(cleanTitle) || [];
      if (rows.length === 0) continue;

      if (
        /testing\s*student|red\s*line|\binactive\b|\[red\]|\(paused\)|\bdiscontinued\b/i.test(
          cleanTitle
        )
      ) {
        redMap.set(tab.title, true);
        continue;
      }

      const maxRow = Math.min(Math.max(rows.length + 2, 12), 100);
      tabsNeedingGridCheck.push({ tab, maxRow });
    } else {
      tabsNeedingGridCheck.push({ tab, maxRow: 80 });
    }
  }

  const fields =
    'sheets(properties.title,data.rowData.values(effectiveFormat(backgroundColor,backgroundColorStyle,textFormat(strikethrough,foregroundColor,foregroundColorStyle),borders(top(style,color,colorStyle),bottom(style,color,colorStyle)))))';
  const baseUrl = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}?includeGridData=true&fields=${encodeURIComponent(fields)}&`;

  const chunks = chunkRangeItems(
    tabsNeedingGridCheck,
    ({ tab, maxRow }) => `'${tab.title.replace(/'/g, "''")}'!A1:G${maxRow}`,
    baseUrl.length,
    20
  );

  for (const slice of chunks) {
    const params = slice
      .map(
        ({ tab, maxRow }) =>
          `ranges=${encodeURIComponent(`'${tab.title.replace(/'/g, "''")}'!A1:G${maxRow}`)}`
      )
      .join('&');
    const url = `${baseUrl}${params}`;

    try {
      // Do not burn retries on optional formatting inspection if rate-limited
      const res = await fetchSheetsApi(url, accessToken, { maxRetries: 0 });
      if (res.status === 429 || res.status === 503) {
        break;
      }
      if (!res.ok) continue;

      const data = await res.json();
      for (const sheet of data.sheets || []) {
        const title = sheet.properties?.title;
        if (!title) continue;

        let foundRedLine = false;
        const rowData = sheet.data?.[0]?.rowData || [];
        const rawRows =
          tabDataMap?.get(title) || tabDataMap?.get(title.trim()) || undefined;

        for (let rowIdx = 0; rowIdx < rowData.length; rowIdx++) {
          const row = rowData[rowIdx];
          const cells = row?.values || [];
          const valueRow = rawRows?.[rowIdx];
          let sessionRedBgCount = 0;
          let sessionRedBorderCount = 0;
          let sessionRedTextCount = 0;
          let sessionStrikethroughCount = 0;

          for (let colIdx = 0; colIdx < Math.min(cells.length, 7); colIdx++) {
            const cell = cells[colIdx];
            const fmt = cell?.effectiveFormat;
            if (!fmt) continue;

            const rawVal = valueRow?.[colIdx];
            const hasText =
              !rawRows ||
              (rawVal !== undefined &&
                rawVal !== null &&
                String(rawVal).trim() !== '');

            const bg = fmt.backgroundColor || fmt.backgroundColorStyle?.rgbColor;
            if (isRedSheetColor(bg)) {
              sessionRedBgCount++;
            }

            const topBorder = fmt.borders?.top;
            const bottomBorder = fmt.borders?.bottom;
            const hasRedTop =
              topBorder &&
              topBorder.style &&
              topBorder.style !== 'NONE' &&
              isRedSheetColor(topBorder.color || topBorder.colorStyle?.rgbColor);
            const hasRedBottom =
              bottomBorder &&
              bottomBorder.style &&
              bottomBorder.style !== 'NONE' &&
              isRedSheetColor(bottomBorder.color || bottomBorder.colorStyle?.rgbColor);
            if (hasRedTop || hasRedBottom) {
              sessionRedBorderCount++;
            }

            if (hasText) {
              if (fmt.textFormat?.strikethrough) {
                sessionStrikethroughCount++;
              }
              const fg =
                fmt.textFormat?.foregroundColor ||
                fmt.textFormat?.foregroundColorStyle?.rgbColor;
              if (isRedSheetColor(fg)) {
                sessionRedTextCount++;
              }
            }
          }

          if (
            sessionRedBgCount >= 2 ||
            sessionRedBorderCount >= 2 ||
            sessionStrikethroughCount >= 2 ||
            sessionRedTextCount >= 2
          ) {
            foundRedLine = true;
            break;
          }
        }

        if (foundRedLine) {
          redMap.set(title, true);
        }
      }
    } catch {
      // Formatting inspection is additive; never fail the sync if grid formatting is unavailable
    }
  }

  return redMap;
}

/**
 * Batch fetches multiple ranges from a spreadsheet while keeping URL lengths safe
 */
export async function batchGetSheetValues(
  accessToken: string,
  spreadsheetId: string,
  ranges: string[]
): Promise<SheetValueRange[]> {
  if (ranges.length === 0) return [];

  const baseUrl = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}/values:batchGet?`;
  const chunks = chunkRangeItems(ranges, (r) => r, baseUrl.length, 25);
  const allResults: SheetValueRange[] = [];

  for (const slice of chunks) {
    const params = slice.map((r) => `ranges=${encodeURIComponent(r)}`).join('&');
    const url = `${baseUrl}${params}`;

    const res = await fetchSheetsApi(url, accessToken, { maxRetries: 3 });

    if (!res.ok) {
      throw await parseGoogleApiError(res, 'Failed to read spreadsheet values');
    }

    const data = await res.json();
    if (data.valueRanges) {
      allResults.push(...data.valueRanges);
    }
  }

  return allResults;
}

/**
 * Helper to extract a Drive folder ID or Google Sheet ID from a URL or bare ID
 */
export function extractDriveFolderId(input: string): string {
  if (!input) return '';
  const trimmed = input.trim().replace(/^["'<]+|[>"']+$/g, '');

  // Match https://drive.google.com/drive/folders/1aBcDeFg... or /u/0/folders/1aBc...
  const folderUrlMatch = trimmed.match(/folders\/([a-zA-Z0-9_-]+)/);
  if (folderUrlMatch && folderUrlMatch[1]) {
    return folderUrlMatch[1];
  }

  // Match https://docs.google.com/spreadsheets/d/1aBcDeFg.../edit or /file/d/...
  const docUrlMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (docUrlMatch && docUrlMatch[1]) {
    return docUrlMatch[1];
  }

  // Match https://drive.google.com/open?id=1aBcDeFg... or folderview?id=...
  const queryIdMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (queryIdMatch && queryIdMatch[1]) {
    return queryIdMatch[1];
  }

  // If user pasted a Drive URL without an item ID (e.g. drive.google.com/drive/my-drive), return empty
  if (/^https?:\/\//i.test(trimmed)) {
    return '';
  }

  return trimmed;
}

/**
 * Extracts optional Google Drive ?resourcekey=... from a pasted URL
 */
export function extractDriveResourceKey(input: string): string | undefined {
  if (!input) return undefined;
  const match = input.match(/[?&]resourcekey=([a-zA-Z0-9_-]+)/i);
  return match?.[1] || undefined;
}
