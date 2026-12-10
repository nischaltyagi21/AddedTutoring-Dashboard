/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  ReactNode,
} from 'react';
import { User } from 'firebase/auth';
import {
  TutoringAppData,
  AggregatedStudent,
  DriveFolderConfig,
  StudentTutorHours,
  NewStudentInput,
  DateFilterPreset,
  DateFilterState,
} from '../types/tutoring';
import {
  MOCK_STUDENT_TUTOR_HOURS,
  aggregateStudents,
  buildTutorProfiles,
  buildTutorStudentPairs,
} from '../data/mockData';
import {
  initAuth,
  googleSignIn,
  logout,
  getAccessTokenSync,
  setAccessTokenInMemory,
} from '../services/auth';
import {
  GoogleApiError,
  GoogleDriveFile,
  getDriveItemMetadata,
  listSpreadsheetsInFolder,
  getSpreadsheetMetadata,
  batchGetSheetValues,
  batchInspectRedLineFormatting,
} from '../services/driveSheetsApi';
import { parseTutorSpreadsheet } from '../services/dataParser';
import {
  filterTutorHoursByDate,
  getDatePresetRange,
} from '../utils/dateUtils';

interface TutoringContextType {
  user: User | null;
  accessToken: string | null;
  isAuthenticating: boolean;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  driveConfig: DriveFolderConfig;
  updateDriveConfig: (config: Partial<DriveFolderConfig>) => void;
  data: TutoringAppData;
  overdueStudents: AggregatedStudent[];
  allTutorNames: string[];
  dateFilter: DateFilterState;
  isDateFilterActive: boolean;
  totalMatchingSessions: number;
  applyDatePreset: (preset: DateFilterPreset) => void;
  setCustomDateRange: (
    startDate: string,
    endDate: string,
    presetOverride?: DateFilterPreset
  ) => void;
  clearDateFilter: () => void;
  login: (forceConsent?: boolean) => Promise<boolean>;
  logoutUser: () => Promise<void>;
  syncWithGoogleDrive: (configOverride?: Partial<DriveFolderConfig>) => Promise<boolean>;
  clearError: () => void;
  loadDemoData: () => void;
  addStudentRecord: (input: NewStudentInput) => Promise<{ ok: boolean; message: string }>;
}

const STORAGE_KEY_DRIVE_CONFIG = 'ae_tutoring_hours_drive_config';
const STORAGE_KEY_THEME = 'ae_tutoring_theme_v2';
const STORAGE_KEY_CUSTOM_STUDENTS = 'addedtutoring_custom_students_v1';

const initialDriveConfig: DriveFolderConfig = {
  studentHoursFolderId: '',
  studentHoursFolderName: '',
  autoSyncIntervalMinutes: 5,
};

function mergeTutorHours(
  baseList: StudentTutorHours[],
  customList: StudentTutorHours[]
): StudentTutorHours[] {
  const merged = [...baseList];
  for (const custom of customList) {
    const exists = merged.some(
      (item) =>
        item.tutorName.trim().toLowerCase() === custom.tutorName.trim().toLowerCase() &&
        item.studentTabName.trim().toLowerCase() === custom.studentTabName.trim().toLowerCase()
    );
    if (!exists) {
      merged.push(custom);
    }
  }
  return merged;
}

function computeAppData(
  tutorHours: StudentTutorHours[],
  dataSource: 'live_google_drive' | 'demo_snapshot',
  syncStatus: 'idle' | 'syncing' | 'success' | 'error' = 'idle',
  errorMessage?: string
): TutoringAppData {
  const aggregatedStudents = aggregateStudents(tutorHours);
  const tutorProfiles = buildTutorProfiles(tutorHours);
  const tutorStudentPairs = buildTutorStudentPairs(tutorHours);

  let totalHoursCompleted = 0;
  let totalHoursRemaining = 0;
  let totalHoursPurchased = 0;
  let renewalNeededCount = 0;
  let totalActiveStudents = 0;
  let totalInactiveStudents = 0;
  let overTenDaysInactiveCount = 0;

  for (const s of aggregatedStudents) {
    if (s.status === 'inactive' || s.isRedLined) {
      totalInactiveStudents++;
      continue;
    }
    totalHoursCompleted += s.totalCompletedHours;
    totalHoursRemaining += s.totalRemainingHours;
    totalHoursPurchased += s.totalRenewalHours;
    if (s.totalRemainingHours <= 1 && s.totalCompletedHours > 0) {
      renewalNeededCount++;
    }
    if (s.totalRemainingHours > 0 || s.totalCompletedHours > 0) {
      totalActiveStudents++;
    }
    if (s.isOverTenDaysInactive) {
      overTenDaysInactiveCount++;
    }
  }

  return {
    aggregatedStudents,
    tutorProfiles,
    tutorStudentPairs,
    totalActiveStudents,
    totalInactiveStudents,
    overTenDaysInactiveCount,
    totalTutorsCount: tutorProfiles.length,
    totalHoursCompleted: Math.round(totalHoursCompleted * 100) / 100,
    totalHoursRemaining: Math.round(totalHoursRemaining * 100) / 100,
    totalHoursPurchased: Math.round(totalHoursPurchased * 100) / 100,
    renewalNeededCount,
    lastSyncedAt: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    dataSource,
    syncStatus,
    errorMessage,
  };
}

const TutoringContext = createContext<TutoringContextType | undefined>(undefined);

export const TutoringProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);

  // Theme state: defaults to 'light'
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_THEME);
    if (saved === 'dark' || saved === 'light') return saved;
    return 'light';
  });

  // Google Drive folder config
  const [driveConfig, setDriveConfigState] = useState<DriveFolderConfig>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_DRIVE_CONFIG);
    if (saved) {
      try {
        return { ...initialDriveConfig, ...JSON.parse(saved) };
      } catch {
        // ignore invalid storage
      }
    }
    return initialDriveConfig;
  });

  // Custom added students (persisted locally for real-time dashboard updates)
  const [customStudents, setCustomStudents] = useState<StudentTutorHours[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_CUSTOM_STUDENTS);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  });

  // Raw data buffers
  const [rawTutorHours, setRawTutorHours] = useState<StudentTutorHours[]>(MOCK_STUDENT_TUTOR_HOURS);
  const [dataSource, setDataSource] = useState<'live_google_drive' | 'demo_snapshot'>('demo_snapshot');
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);

  // Global date-wise filter for whole dashboard
  const [dateFilter, setDateFilter] = useState<DateFilterState>({
    preset: 'all',
    startDate: '',
    endDate: '',
  });

  // Combined data (synced/base + newly added student tabs)
  const combinedTutorHours = mergeTutorHours(rawTutorHours, customStudents);
  const allTutorNames = Array.from(
    new Set(combinedTutorHours.map((item) => item.tutorName.trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const isDateFilterActive = Boolean(dateFilter.startDate || dateFilter.endDate);
  const dateFilteredTutorHours = filterTutorHoursByDate(combinedTutorHours, dateFilter);
  const totalMatchingSessions = dateFilteredTutorHours.reduce(
    (sum, item) => sum + item.sessions.length,
    0
  );

  // Always compute 10+ Days Gap from the full unfiltered tracker so picking a past month doesn't distort gaps
  const unfilteredAggregated = isDateFilterActive
    ? aggregateStudents(combinedTutorHours)
    : undefined;
  const baseAppData = computeAppData(dateFilteredTutorHours, dataSource, syncStatus, errorMessage);
  const overdueStudents = (unfilteredAggregated ?? baseAppData.aggregatedStudents).filter(
    (s) => s.status !== 'inactive' && !s.isRedLined && !!s.isOverTenDaysInactive
  );
  const overdueStudentMap = new Map(
    overdueStudents.map((s) => [s.normalizedName, s] as const)
  );
  const appData: TutoringAppData = isDateFilterActive
    ? {
        ...baseAppData,
        overTenDaysInactiveCount: overdueStudents.length,
        aggregatedStudents: baseAppData.aggregatedStudents.map((s) => {
          const realOverdue = overdueStudentMap.get(s.normalizedName);
          return {
            ...s,
            isOverTenDaysInactive: Boolean(realOverdue) && !s.isRedLined && s.status !== 'inactive',
            daysSinceLastSession: realOverdue ? realOverdue.daysSinceLastSession : s.daysSinceLastSession,
          };
        }),
        tutorProfiles: baseAppData.tutorProfiles.map((tp) => ({
          ...tp,
          students: tp.students.map((st) => {
            const realOverdue = overdueStudentMap.get(st.studentName.toLowerCase().replace(/\s+/g, ' ').replace(/[()]/g, '').trim());
            return {
              ...st,
              isOverTenDaysInactive: Boolean(realOverdue) && !st.isRedLined && st.status !== 'inactive',
              daysSinceLastSession: realOverdue ? realOverdue.daysSinceLastSession : st.daysSinceLastSession,
            };
          }),
        })),
        tutorStudentPairs: baseAppData.tutorStudentPairs.map((pair) => {
          const realOverdue = overdueStudentMap.get(pair.studentName.toLowerCase().replace(/\s+/g, ' ').replace(/[()]/g, '').trim());
          return {
            ...pair,
            isOverTenDaysInactive: Boolean(realOverdue) && !pair.isRedLined && pair.status !== 'inactive',
            daysSinceLastSession: realOverdue ? realOverdue.daysSinceLastSession : pair.daysSinceLastSession,
          };
        }),
      }
    : baseAppData;

  const applyDatePreset = (preset: DateFilterPreset) => {
    const range = getDatePresetRange(preset);
    setDateFilter({
      preset,
      startDate: range.startDate,
      endDate: range.endDate,
    });
  };

  const setCustomDateRange = (
    startDate: string,
    endDate: string,
    presetOverride?: DateFilterPreset
  ) => {
    if (!startDate && !endDate && presetOverride !== 'exact_date') {
      setDateFilter({ preset: 'all', startDate: '', endDate: '' });
      return;
    }
    setDateFilter({
      preset: presetOverride || 'custom',
      startDate,
      endDate,
    });
  };

  const clearDateFilter = () => {
    setDateFilter({ preset: 'all', startDate: '', endDate: '' });
  };

  // Sync theme with document element
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    localStorage.setItem(STORAGE_KEY_THEME, theme);
  }, [theme]);

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const setTheme = (newTheme: 'light' | 'dark') => {
    setThemeState(newTheme);
  };

  const driveConfigRef = useRef<DriveFolderConfig>(driveConfig);
  driveConfigRef.current = driveConfig;
  const accessTokenRef = useRef<string | null>(accessToken);
  accessTokenRef.current = accessToken;

  // Deduplicate concurrent sync calls & cache unchanged spreadsheets by Drive modifiedTime
  const syncInFlightRef = useRef<Promise<boolean> | null>(null);
  const spreadsheetCacheRef = useRef<
    Map<string, { modifiedTime: string; parsed: StudentTutorHours[] }>
  >(new Map());

  const updateDriveConfig = useCallback((partial: Partial<DriveFolderConfig>) => {
    setDriveConfigState((prev) => {
      const updated = { ...prev, ...partial };
      driveConfigRef.current = updated;
      localStorage.setItem(STORAGE_KEY_DRIVE_CONFIG, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearError = useCallback(() => {
    setErrorMessage(undefined);
    if (syncStatus === 'error') {
      setSyncStatus('idle');
    }
  }, [syncStatus]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setAccessToken(token);
        accessTokenRef.current = token;
      },
      () => {
        setUser(null);
        setAccessToken(null);
        accessTokenRef.current = null;
      }
    );
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const syncWithGoogleDriveInternal = useCallback(
    async (token: string, config: DriveFolderConfig): Promise<boolean> => {
      if (syncInFlightRef.current) {
        return syncInFlightRef.current;
      }

      if (!token) {
        setSyncStatus('error');
        setErrorMessage('Please sign in with Google to connect your sheets.');
        return false;
      }

      if (!config.studentHoursFolderId) {
        setSyncStatus('error');
        setErrorMessage('Please select a Google Drive Folder or paste a Google Sheet link to connect.');
        return false;
      }

      const runSync = async (): Promise<boolean> => {
        setSyncStatus('syncing');
        setErrorMessage(undefined);

        try {
          const parsedTutorHours: StudentTutorHours[] = [];
          const fileErrors: unknown[] = [];
          const targetItem = await getDriveItemMetadata(
            token,
            config.studentHoursFolderId,
            config.studentHoursResourceKey
          );

          let filesToSync: GoogleDriveFile[] = [];
          let excelFilesCount = 0;
          if (targetItem.mimeType === 'application/vnd.google-apps.spreadsheet') {
            filesToSync = [targetItem];
          } else if (targetItem.mimeType === 'application/vnd.google-apps.folder') {
            const scanResult = await listSpreadsheetsInFolder(
              token,
              targetItem.id,
              config.studentHoursResourceKey
            );
            filesToSync = scanResult.spreadsheets;
            excelFilesCount = scanResult.excelFilesCount;
          } else {
            throw new Error(
              `"${targetItem.name}" is not a Google Drive folder or Google Spreadsheet.`
            );
          }

          if (targetItem.name && targetItem.name !== config.studentHoursFolderName) {
            updateDriveConfig({ studentHoursFolderName: targetItem.name });
          }

          if (filesToSync.length === 0) {
            if (excelFilesCount > 0) {
              throw new Error(
                `Found ${excelFilesCount} Excel/CSV file(s) inside "${targetItem.name}" and no native Google Sheets. Open each file in Google Sheets and choose File -> Save as Google Sheets.`
              );
            }
            throw new Error(
              `No Google Spreadsheets found inside "${targetItem.name}". Add your tutor Google Sheets (or shortcuts) to this folder, or select a spreadsheet directly.`
            );
          }

          for (const file of filesToSync) {
            try {
              const cached = spreadsheetCacheRef.current.get(file.id);
              if (
                cached &&
                file.modifiedTime &&
                cached.modifiedTime === file.modifiedTime
              ) {
                parsedTutorHours.push(...cached.parsed);
                continue;
              }

              const metadata = await getSpreadsheetMetadata(token, file.id);
              const studentTabs = metadata.sheets.filter((s) => {
                if (s.sheetType && s.sheetType !== 'GRID') {
                  return false;
                }
                const title = s.title.trim();
                if (/^(template|master|summary|instructions|overview)$/i.test(title)) {
                  return false;
                }
                if (metadata.sheets.length > 1 && /^sheet1$/i.test(title)) {
                  return false;
                }
                return true;
              });

              const ranges = studentTabs.map(
                (s) => `'${s.title.replace(/'/g, "''")}'!A1:L250`
              );
              const valueRanges = await batchGetSheetValues(token, file.id, ranges);

              const tabDataMap = new Map<string, (string | number | boolean | null)[][]>();
              for (let i = 0; i < studentTabs.length; i++) {
                const tabTitle = studentTabs[i].title;
                const rangeData = valueRanges[i]?.values || [];
                tabDataMap.set(tabTitle, rangeData);
              }

              const redFormattedTabMap = await batchInspectRedLineFormatting(
                token,
                file.id,
                studentTabs,
                tabDataMap
              );

              const parsedFromSheet = parseTutorSpreadsheet(
                file.id,
                file.name || metadata.title,
                studentTabs,
                tabDataMap,
                redFormattedTabMap
              );

              if (file.modifiedTime) {
                spreadsheetCacheRef.current.set(file.id, {
                  modifiedTime: file.modifiedTime,
                  parsed: parsedFromSheet,
                });
              }
              parsedTutorHours.push(...parsedFromSheet);
            } catch (fileErr) {
              fileErrors.push(fileErr);
              // Stop immediately on auth or quota exhaustion
              if (
                fileErr instanceof GoogleApiError &&
                (fileErr.status === 401 || fileErr.status === 429)
              ) {
                throw fileErr;
              }
            }
          }

          if (parsedTutorHours.length === 0) {
            if (fileErrors.length > 0) {
              throw fileErrors[0];
            }
            throw new Error(
              `Connected to "${targetItem.name}" (${filesToSync.length} sheet(s)), but no student tabs with session rows or hours summary blocks were found.`
            );
          }

          setRawTutorHours(parsedTutorHours);
          setDataSource('live_google_drive');
          setSyncStatus('success');
          setTimeout(() => setSyncStatus('idle'), 4000);
          return true;
        } catch (err: unknown) {
          if (err instanceof GoogleApiError) {
            if (err.status === 401) {
              setAccessToken(null);
              accessTokenRef.current = null;
              setAccessTokenInMemory(null);
              setSyncStatus('error');
              setErrorMessage('Google session expired. Please click Sign in with Google to reconnect.');
              return false;
            }
            if (err.status === 403) {
              setSyncStatus('error');
              const detail = err.message ? ` (${err.message})` : '';
              setErrorMessage(
                `Permission or API access required to read Google Drive & Sheets${detail}. Please re-authorize permissions and verify your signed-in account has access.`
              );
              return false;
            }
            if (err.status === 404) {
              setSyncStatus('error');
              setErrorMessage(
                'Folder or Google Sheet not found. Verify the link/ID and ensure your signed-in Google account has Viewer or Editor access to it.'
              );
              return false;
            }
            if (err.status === 429 || /quota exceeded/i.test(err.message)) {
              setSyncStatus('error');
              setErrorMessage(
                'Google Sheets API rate limit (60 read requests/min) reached. Please wait 30–60 seconds and click Sync Now — unchanged sheets are cached automatically.'
              );
              return false;
            }
          }

          const rawMsg =
            err instanceof Error ? err.message : 'Failed to sync with Google Drive & Sheets';
          setSyncStatus('error');
          setErrorMessage(
            /quota exceeded/i.test(rawMsg)
              ? 'Google Sheets API rate limit (60 read requests/min) reached. Please wait 30–60 seconds and click Sync Now.'
              : rawMsg
          );
          return false;
        } finally {
          syncInFlightRef.current = null;
        }
      };

      syncInFlightRef.current = runSync();
      return syncInFlightRef.current;
    },
    [updateDriveConfig]
  );

  const login = useCallback(
    async (forceConsent = false): Promise<boolean> => {
      setIsAuthenticating(true);
      setErrorMessage(undefined);
      try {
        if (forceConsent) {
          spreadsheetCacheRef.current.clear();
        }
        const result = await googleSignIn(forceConsent);
        if (result) {
          setUser(result.user);
          setAccessToken(result.accessToken);
          accessTokenRef.current = result.accessToken;

          const latestConfig = driveConfigRef.current;
          if (latestConfig.studentHoursFolderId) {
            await syncWithGoogleDriveInternal(result.accessToken, latestConfig);
          }
          return true;
        }
        return false;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Google sign-in failed';
        setErrorMessage(msg);
        return false;
      } finally {
        setIsAuthenticating(false);
      }
    },
    [syncWithGoogleDriveInternal]
  );

  const logoutUser = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    accessTokenRef.current = null;
    setAccessTokenInMemory(null);
  };

  const syncWithGoogleDrive = useCallback(
    async (configOverride?: Partial<DriveFolderConfig>): Promise<boolean> => {
      const folderChanged =
        configOverride?.studentHoursFolderId &&
        configOverride.studentHoursFolderId !== driveConfigRef.current.studentHoursFolderId;

      const normalizedOverride =
        configOverride && folderChanged && configOverride.studentHoursFolderName === undefined
          ? { ...configOverride, studentHoursFolderName: '' }
          : configOverride;

      const effectiveConfig: DriveFolderConfig = normalizedOverride
        ? { ...driveConfigRef.current, ...normalizedOverride }
        : driveConfigRef.current;

      if (normalizedOverride) {
        driveConfigRef.current = effectiveConfig;
        updateDriveConfig(normalizedOverride);
      }

      let token = accessTokenRef.current || getAccessTokenSync();
      if (!token) {
        setIsAuthenticating(true);
        setErrorMessage(undefined);
        try {
          const result = await googleSignIn(false);
          if (!result) {
            return false;
          }
          setUser(result.user);
          setAccessToken(result.accessToken);
          accessTokenRef.current = result.accessToken;
          token = result.accessToken;
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Google sign-in failed';
          setErrorMessage(msg);
          return false;
        } finally {
          setIsAuthenticating(false);
        }
      }

      if (!token) return false;
      return await syncWithGoogleDriveInternal(token, effectiveConfig);
    },
    [syncWithGoogleDriveInternal, updateDriveConfig]
  );

  const loadDemoData = () => {
    setRawTutorHours(MOCK_STUDENT_TUTOR_HOURS);
    setDataSource('demo_snapshot');
    setSyncStatus('idle');
    setErrorMessage(undefined);
  };

  const addStudentRecord = async (
    input: NewStudentInput
  ): Promise<{ ok: boolean; message: string }> => {
    const cleanTutor = input.tutorName.trim();
    const cleanStudent = input.studentName.trim();
    const renewalHours = Math.max(0, Number(input.renewalHours) || 0);

    if (!cleanTutor || !cleanStudent) {
      return { ok: false, message: 'Please select a tutor and enter a student name.' };
    }

    const duplicate = combinedTutorHours.some(
      (item) =>
        item.tutorName.trim().toLowerCase() === cleanTutor.toLowerCase() &&
        item.studentTabName.trim().toLowerCase() === cleanStudent.toLowerCase()
    );
    if (duplicate) {
      return {
        ok: false,
        message: `"${cleanStudent}" already exists under ${cleanTutor}.`,
      };
    }

    const firstDur =
      input.firstSessionDate && Number(input.firstSessionDuration) > 0
        ? Number(input.firstSessionDuration)
        : 0;

    const sessions =
      input.firstSessionDate && firstDur > 0
        ? [
            {
              id: `custom-${Date.now()}`,
              date: input.firstSessionDate.trim(),
              duration: firstDur,
              tutorsFeedback: input.firstSessionFeedback?.trim() || 'Initial session',
              homeworkStatus: 'Pending',
            },
          ]
        : [];

    const existingTutorProfile = appData.tutorProfiles.find(
      (t) => t.tutorName.trim().toLowerCase() === cleanTutor.toLowerCase()
    );

    const newRecord: StudentTutorHours = {
      tutorName: cleanTutor,
      sheetId: existingTutorProfile?.sheetId,
      studentTabName: cleanStudent,
      dateOfRenewal: input.dateOfRenewal.trim() || undefined,
      renewalHours,
      completedHours: firstDur,
      remainingHours: Math.max(0, renewalHours - firstDur),
      isRedLined: !!input.isRedLined,
      isCustomAdded: true,
      sessions,
    };

    setCustomStudents((prev) => {
      const next = [...prev, newRecord];
      localStorage.setItem(STORAGE_KEY_CUSTOM_STUDENTS, JSON.stringify(next));
      return next;
    });

    return {
      ok: true,
      message: `Added "${cleanStudent}" under ${cleanTutor} in the dashboard.`,
    };
  };

  // Auto-sync interval timer
  useEffect(() => {
    if (
      driveConfig.autoSyncIntervalMinutes <= 0 ||
      dataSource !== 'live_google_drive' ||
      !accessToken
    ) {
      return;
    }

    const intervalMs = driveConfig.autoSyncIntervalMinutes * 60 * 1000;
    const timer = setInterval(() => {
      syncWithGoogleDrive();
    }, intervalMs);

    return () => clearInterval(timer);
  }, [driveConfig.autoSyncIntervalMinutes, dataSource, accessToken, syncWithGoogleDrive]);

  return (
    <TutoringContext.Provider
      value={{
        user,
        accessToken,
        isAuthenticating,
        theme,
        setTheme,
        toggleTheme,
        driveConfig,
        updateDriveConfig,
        data: appData,
        overdueStudents,
        allTutorNames,
        dateFilter,
        isDateFilterActive,
        totalMatchingSessions,
        applyDatePreset,
        setCustomDateRange,
        clearDateFilter,
        login,
        logoutUser,
        syncWithGoogleDrive,
        clearError,
        loadDemoData,
        addStudentRecord,
      }}
    >
      {children}
    </TutoringContext.Provider>
  );
};

export const useTutoring = () => {
  const context = useContext(TutoringContext);
  if (!context) {
    throw new Error('useTutoring must be used within a TutoringProvider');
  }
  return context;
};
