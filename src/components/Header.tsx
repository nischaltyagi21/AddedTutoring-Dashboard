/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Sun,
  Moon,
  RefreshCw,
  FolderSync,
  LogOut,
  AlertCircle,
  UserPlus,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useTutoring } from '../context/TutoringContext';
import { AtLogo } from './AtLogo';

interface HeaderProps {
  onOpenDriveModal: () => void;
  onOpenAddStudentModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenDriveModal,
  onOpenAddStudentModal,
}) => {
  const {
    user,
    isAuthenticating,
    theme,
    toggleTheme,
    data,
    driveConfig,
    login,
    logoutUser,
    syncWithGoogleDrive,
    clearError,
  } = useTutoring();

  const isSheetConnected =
    data.dataSource === 'live_google_drive' && data.syncStatus !== 'error';

  const handleHeaderLogin = async () => {
    const ok = await login(false);
    if (ok && !driveConfig.studentHoursFolderId) {
      onOpenDriveModal();
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
        {/* Brand & Logo + Dynamic Sheet Connection Status */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xs transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-white sm:h-11 sm:w-11">
            <AtLogo className="h-8 w-8" />
          </div>

          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white">
              AddedTutoring
            </h1>
            {data.syncStatus === 'syncing' ? (
              <p className="flex items-center gap-1 truncate text-[11px] font-semibold text-indigo-600 sm:text-xs dark:text-indigo-400">
                <RefreshCw className="h-3 w-3 shrink-0 animate-spin" />
                <span className="truncate">Syncing sheet...</span>
              </p>
            ) : isSheetConnected ? (
              <p className="flex items-center gap-1 truncate text-[11px] font-semibold text-emerald-600 sm:text-xs dark:text-emerald-400">
                <CheckCircle2 className="h-3 w-3 shrink-0" />
                <span className="truncate">
                  Sheet connected
                  {driveConfig.studentHoursFolderName
                    ? ` · ${driveConfig.studentHoursFolderName}`
                    : ''}
                </span>
              </p>
            ) : (
              <button
                type="button"
                onClick={onOpenDriveModal}
                title="Click to connect your Google Drive Sheet folder"
                className="flex max-w-full items-center gap-1 truncate text-left text-[11px] font-semibold text-amber-600 hover:underline sm:text-xs dark:text-amber-400"
              >
                <AlertCircle className="h-3 w-3 shrink-0" />
                <span className="truncate">Sheet not connected</span>
              </button>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Last Synced Timestamp (Laptop/Desktop) */}
          {data.lastSyncedAt && (
            <span className="hidden text-xs text-slate-500 lg:inline whitespace-nowrap dark:text-slate-400 tabular-nums">
              Updated {data.lastSyncedAt}
            </span>
          )}

          {/* Add Student CTA */}
          <button
            type="button"
            onClick={onOpenAddStudentModal}
            title="Add new student tab under a tutor"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0 sm:min-h-[36px] sm:px-3.5 sm:py-1.5"
          >
            <UserPlus className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden xs:inline sm:inline">Add Student</span>
            <span className="xs:hidden sm:hidden">Add</span>
          </button>

          {/* Sync Button */}
          <button
            type="button"
            onClick={() => syncWithGoogleDrive()}
            disabled={data.syncStatus === 'syncing'}
            title="Refresh & sync data from Google Drive sheets"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 sm:min-h-[36px] sm:px-3 sm:py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${
                data.syncStatus === 'syncing' ? 'animate-spin text-indigo-500' : ''
              }`}
            />
            <span className="hidden md:inline">
              {data.syncStatus === 'syncing' ? 'Syncing...' : 'Sync Now'}
            </span>
          </button>

          {/* Google Drive Folder Settings */}
          <button
            type="button"
            onClick={onOpenDriveModal}
            title="Configure Google Drive Student Hours Folder"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 sm:min-h-[36px] sm:px-3 sm:py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <FolderSync className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span className="hidden lg:inline">Drive Folder</span>
          </button>

          {/* Single Icon-Only Theme Toggle Button (Sun & Moon) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 sm:h-9 sm:w-9 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-600" />
            )}
          </button>

          {/* Google Auth Status / Button */}
          {user ? (
            <div className="flex items-center gap-1.5 border-l border-slate-200 pl-1.5 sm:gap-2 sm:pl-2 dark:border-slate-700">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Google User'}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-full border border-indigo-300 object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                  {(user.displayName || user.email || 'U')[0].toUpperCase()}
                </div>
              )}
              <div className="hidden flex-col text-left xl:flex">
                <span className="max-w-[120px] truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                  {user.displayName || user.email}
                </span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400">
                  Connected
                </span>
              </div>
              <button
                type="button"
                onClick={logoutUser}
                title="Sign out of Google"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-red-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleHeaderLogin}
              disabled={isAuthenticating}
              title="Sign in with Google to connect your sheets"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 sm:min-h-[36px] sm:px-3 sm:py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 48 48">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span className="hidden sm:inline">
                {isAuthenticating ? 'Signing in...' : 'Sign in with Google'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Error Banner if any */}
      {data.errorMessage && (
        <div className="flex items-center justify-between gap-2 border-t border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="truncate sm:whitespace-normal">{data.errorMessage}</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onOpenDriveModal}
              className="font-semibold underline hover:text-rose-900 dark:hover:text-rose-100 whitespace-nowrap"
            >
              Connect Sheet
            </button>
            <button
              type="button"
              onClick={clearError}
              aria-label="Dismiss error"
              className="rounded p-1 hover:bg-rose-100 dark:hover:bg-rose-900/60"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
