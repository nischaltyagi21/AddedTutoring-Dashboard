/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Folder,
  FolderSearch,
  Search,
  Check,
  RefreshCw,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';
import { useTutoring } from '../context/TutoringContext';
import { getAccessTokenSync } from '../services/auth';
import {
  searchDriveFolders,
  listRecentSpreadsheets,
  extractDriveFolderId,
  extractDriveResourceKey,
  GoogleDriveFile,
} from '../services/driveSheetsApi';

interface DriveConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DriveConfigModal: React.FC<DriveConfigModalProps> = ({ isOpen, onClose }) => {
  const {
    user,
    accessToken,
    isAuthenticating,
    data,
    login,
    driveConfig,
    updateDriveConfig,
    syncWithGoogleDrive,
    clearError,
  } = useTutoring();

  const [studentHoursInput, setStudentHoursInput] = useState(driveConfig.studentHoursFolderId || '');
  const [intervalMinutes, setIntervalMinutes] = useState(driveConfig.autoSyncIntervalMinutes || 5);
  const [isBrowsing, setIsBrowsing] = useState(false);
  const [driveSearchQuery, setDriveSearchQuery] = useState('');
  const [driveFolders, setDriveFolders] = useState<GoogleDriveFile[]>([]);
  const [driveSheets, setDriveSheets] = useState<GoogleDriveFile[]>([]);
  const [isSearchingDrive, setIsSearchingDrive] = useState(false);
  const [browseError, setBrowseError] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStudentHoursInput(driveConfig.studentHoursFolderId || '');
      setIntervalMinutes(driveConfig.autoSyncIntervalMinutes ?? 5);
      setLocalError(null);
      setBrowseError(null);
    }
  }, [driveConfig.studentHoursFolderId, driveConfig.autoSyncIntervalMinutes, isOpen]);

  if (!isOpen) return null;

  const fetchDriveItems = async (token: string, queryText: string) => {
    setIsBrowsing(true);
    setIsSearchingDrive(true);
    setBrowseError(null);
    try {
      const [folders, sheets] = await Promise.all([
        searchDriveFolders(token, queryText),
        listRecentSpreadsheets(token, queryText),
      ]);
      setDriveFolders(folders);
      setDriveSheets(sheets);
    } catch (err: unknown) {
      setDriveFolders([]);
      setDriveSheets([]);
      setBrowseError(
        err instanceof Error ? err.message : 'Unable to browse Google Drive files.'
      );
    } finally {
      setIsSearchingDrive(false);
    }
  };

  const handleBrowseDrive = async (queryText = driveSearchQuery) => {
    setBrowseError(null);
    let token = accessToken || getAccessTokenSync();
    if (!token) {
      const ok = await login(false);
      if (!ok) return;
      token = getAccessTokenSync();
    }
    if (!token) return;
    await fetchDriveItems(token, queryText);
  };

  const handleSelectDriveItem = (item: GoogleDriveFile) => {
    setStudentHoursInput(item.id);
    setLocalError(null);
    updateDriveConfig({
      studentHoursFolderId: item.id,
      studentHoursFolderName: item.name,
      studentHoursResourceKey: undefined,
    });
    setIsBrowsing(false);
  };

  const handleSaveAndSync = async () => {
    setLocalError(null);
    clearError();

    const cleanStudentId = extractDriveFolderId(studentHoursInput);
    const resourceKey = extractDriveResourceKey(studentHoursInput);
    if (!cleanStudentId) {
      setLocalError(
        'Please paste a specific Google Drive folder link (e.g. drive.google.com/drive/folders/...), a Google Sheet link, or pick one from Browse My Drive.'
      );
      return;
    }

    setIsSaving(true);
    try {
      const ok = await syncWithGoogleDrive({
        studentHoursFolderId: cleanStudentId,
        studentHoursResourceKey: resourceKey,
        autoSyncIntervalMinutes: Number(intervalMinutes),
      });
      if (ok) {
        onClose();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const activeError = localError || data.errorMessage;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="relative flex max-h-[92vh] w-full max-w-xl flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:p-5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <FolderSearch className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Connect Google Drive &amp; Sheets
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Link your Student Hours Drive folder or a Tutor Google Sheet
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* User Sign-In Banner */}
          {!user ? (
            <div className="flex flex-col gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>Sign in with your Google account to browse and sync your sheets.</span>
              </div>
              <button
                type="button"
                onClick={() => login(false)}
                disabled={isAuthenticating}
                className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
              >
                <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                <span>{isAuthenticating ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-300">
              <div className="flex items-center gap-2 min-w-0">
                <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="truncate">
                  Signed in as <strong>{user.email}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => login(true)}
                disabled={isAuthenticating}
                className="text-[11px] font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
              >
                Switch account / re-grant
              </button>
            </div>
          )}

          {/* Error Feedback */}
          {activeError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="flex-1 space-y-1.5">
                <p>{activeError}</p>
                {(activeError.toLowerCase().includes('permission') ||
                  activeError.toLowerCase().includes('expired') ||
                  activeError.toLowerCase().includes('sign in')) && (
                  <button
                    type="button"
                    onClick={() => login(true)}
                    disabled={isAuthenticating}
                    className="font-semibold underline hover:text-rose-900 dark:hover:text-rose-200"
                  >
                    Re-authorize Google Drive &amp; Sheets permissions
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Folder or Sheet Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                <Folder className="h-4 w-4 text-indigo-500" />
                <span>Drive Folder or Google Sheet Link / ID</span>
              </label>
              <button
                type="button"
                onClick={() => handleBrowseDrive(driveSearchQuery)}
                disabled={isAuthenticating || isSearchingDrive}
                className="text-xs font-semibold text-indigo-600 hover:underline disabled:opacity-50 dark:text-indigo-400"
              >
                {isSearchingDrive ? 'Scanning Drive...' : 'Browse My Drive...'}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Paste a Google Drive folder link (containing all tutor sheets) or a single Google Spreadsheet link, or pick one from Browse My Drive.
            </p>
            <input
              type="text"
              value={studentHoursInput}
              onChange={(e) => {
                setStudentHoursInput(e.target.value);
                setLocalError(null);
              }}
              placeholder="https://drive.google.com/drive/folders/... or https://docs.google.com/spreadsheets/d/..."
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {/* Folder & Sheet Picker Sub-panel */}
          {isBrowsing && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 space-y-3 dark:border-indigo-900/50 dark:bg-indigo-950/30">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                  Select a Drive Folder or Google Sheet
                </span>
                <button
                  type="button"
                  onClick={() => setIsBrowsing(false)}
                  className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400"
                >
                  Close
                </button>
              </div>

              {/* Search inside Drive */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={driveSearchQuery}
                    onChange={(e) => setDriveSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleBrowseDrive(driveSearchQuery);
                      }
                    }}
                    placeholder="Search folder or sheet name..."
                    className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleBrowseDrive(driveSearchQuery)}
                  disabled={isSearchingDrive}
                  className="min-h-[36px] rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  Search
                </button>
              </div>

              {browseError && (
                <div className="space-y-1 text-xs text-rose-600 dark:text-rose-400">
                  <p>{browseError}</p>
                  <button
                    type="button"
                    onClick={() => login(true)}
                    className="font-semibold underline"
                  >
                    Re-authorize Google Drive access
                  </button>
                </div>
              )}

              {isSearchingDrive ? (
                <div className="py-4 text-center text-xs text-indigo-600 dark:text-indigo-400">
                  <RefreshCw className="mx-auto mb-1 h-5 w-5 animate-spin" />
                  Loading your Google Drive folders and spreadsheets...
                </div>
              ) : driveFolders.length === 0 && driveSheets.length === 0 ? (
                <p className="py-2 text-center text-xs text-slate-500 dark:text-slate-400">
                  No folders or spreadsheets found. Paste the Google Drive folder or Sheet URL directly above.
                </p>
              ) : (
                <div className="max-h-52 overflow-y-auto space-y-3">
                  {driveFolders.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        Folders ({driveFolders.length})
                      </p>
                      {driveFolders.map((f) => (
                        <button
                          type="button"
                          key={f.id}
                          onClick={() => handleSelectDriveItem(f)}
                          className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-2 text-left text-xs hover:bg-indigo-100/60 dark:bg-slate-800 dark:hover:bg-slate-700"
                        >
                          <span className="flex items-center gap-2 font-medium text-slate-900 dark:text-white truncate">
                            <Folder className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                            <span className="truncate">{f.name}</span>
                          </span>
                          <span className="text-[10px] font-semibold text-indigo-600 shrink-0 dark:text-indigo-400">
                            Select
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {driveSheets.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        Google Spreadsheets ({driveSheets.length})
                      </p>
                      {driveSheets.map((s) => (
                        <button
                          type="button"
                          key={s.id}
                          onClick={() => handleSelectDriveItem(s)}
                          className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-2 text-left text-xs hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-slate-700"
                        >
                          <span className="flex items-center gap-2 font-medium text-slate-900 dark:text-white truncate">
                            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span className="truncate">{s.name}</span>
                          </span>
                          <span className="text-[10px] font-semibold text-emerald-600 shrink-0 dark:text-emerald-400">
                            Select
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Auto-Sync Frequency */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Automatic Sync Frequency
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Manual Only', value: 0 },
                { label: 'Every 1 min', value: 1 },
                { label: 'Every 5 min (Recommended)', value: 5 },
                { label: 'Every 15 min', value: 15 },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setIntervalMinutes(opt.value)}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    intervalMinutes === opt.value
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 p-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveAndSync}
            disabled={isSaving || data.syncStatus === 'syncing'}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-60"
          >
            {isSaving || data.syncStatus === 'syncing' ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>Connecting...</span>
              </>
            ) : (
              <span>Save &amp; Connect Sheet</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
