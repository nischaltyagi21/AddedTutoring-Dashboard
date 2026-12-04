/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  GraduationCap,
  Calendar,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertTriangle,
  CalendarClock,
} from 'lucide-react';
import { useTutoring } from '../context/TutoringContext';

export const TutorWiseView: React.FC = () => {
  const { data, isDateFilterActive, clearDateFilter } = useTutoring();
  const [selectedTutorName, setSelectedTutorName] = useState<string>('all');
  const [expandedStudent, setExpandedStudent] = useState<string | null>(null);

  const tutors = data.tutorProfiles;

  const currentTutors =
    selectedTutorName === 'all'
      ? tutors
      : tutors.filter((t) => t.tutorName === selectedTutorName);

  return (
    <div className="space-y-5">
      {/* Tutor Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
            <GraduationCap className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Tutor-Wise Hours Filter
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select a tutor to view assigned students and session logs
            </p>
          </div>
        </div>

        {/* Mobile Dropdown (< sm) */}
        <div className="sm:hidden">
          <select
            value={selectedTutorName}
            onChange={(e) => setSelectedTutorName(e.target.value)}
            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">All Tutors ({tutors.length})</option>
            {tutors.map((t) => (
              <option key={t.tutorName} value={t.tutorName}>
                {t.tutorName} ({t.students.length} students)
              </option>
            ))}
          </select>
        </div>

        {/* Tablet & Laptop Tutor Filter Buttons (>= sm) */}
        <div className="hidden sm:flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedTutorName('all')}
            className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              selectedTutorName === 'all'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            All Tutors ({tutors.length})
          </button>

          {tutors.map((t) => (
            <button
              type="button"
              key={t.tutorName}
              onClick={() => setSelectedTutorName(t.tutorName)}
              className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                selectedTutorName === t.tutorName
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {t.tutorName} ({t.students.length})
            </button>
          ))}
        </div>
      </div>

      {/* Tutor Sections */}
      <div className="space-y-5">
        {currentTutors.map((tutor) => (
          <div
            key={tutor.tutorName}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          >
            {/* Tutor Header Ribbon */}
            <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
                  {tutor.tutorName.substring(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-bold text-slate-900 dark:text-white">
                      {tutor.tutorName}
                    </h4>
                    <span className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
                      · {tutor.activeStudentsCount} active
                      {tutor.inactiveStudentsCount > 0
                        ? ` · ${tutor.inactiveStudentsCount} inactive`
                        : ''}
                    </span>
                  </div>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    Sheet: &ldquo;{tutor.tutorName} - Session Tracker&rdquo;
                  </p>
                </div>
              </div>

              {/* Tutor Sessions & Hours Totals */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:flex sm:items-center">
                <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-center dark:border-blue-900/50 dark:bg-blue-950/20">
                  <span className="block text-[10px] font-semibold text-blue-700 dark:text-blue-400">
                    {isDateFilterActive ? 'Period Sessions' : 'Sessions'}
                  </span>
                  <span className="text-xs font-bold text-blue-800 tabular-nums dark:text-blue-300">
                    {tutor.totalSessions}
                  </span>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-1.5 text-center dark:border-emerald-900/50 dark:bg-emerald-950/20">
                  <span className="block text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {isDateFilterActive ? 'Period Hours' : 'Completed'}
                  </span>
                  <span className="text-xs font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
                    {tutor.totalHoursCompleted}h
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-center dark:border-slate-700 dark:bg-slate-900">
                  <span className="block text-[10px] font-semibold text-slate-400">Purchased</span>
                  <span className="text-xs font-bold text-slate-900 tabular-nums dark:text-white">
                    {tutor.totalHoursRenewal}h
                  </span>
                </div>
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-3 py-1.5 text-center dark:border-indigo-900/50 dark:bg-indigo-950/20">
                  <span className="block text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                    Remaining
                  </span>
                  <span className="text-xs font-bold text-indigo-700 tabular-nums dark:text-indigo-300">
                    {tutor.totalHoursRemaining}h
                  </span>
                </div>
              </div>
            </div>

            {/* Mobile Card Layout (< md) */}
            <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
              {tutor.students.map((st) => {
                const isInactive = st.status === 'inactive' || st.isRedLined;
                const isExpanded = expandedStudent === `${tutor.tutorName}-${st.studentName}`;
                const isRenewal = !isInactive && st.remainingHours <= 1;
                const rawItem = data.aggregatedStudents
                  .find(
                    (s) =>
                      s.normalizedName === st.studentName.toLowerCase().trim() ||
                      s.studentName === st.studentName
                  )
                  ?.tutors.find((t) => t.tutorName === tutor.tutorName);

                return (
                  <div
                    key={st.studentName}
                    className={`p-4 ${
                      isInactive ? 'bg-rose-50/40 dark:bg-rose-950/20' : ''
                    }`}
                  >
                    <div
                      onClick={() =>
                        setExpandedStudent(isExpanded ? null : `${tutor.tutorName}-${st.studentName}`)
                      }
                      className="cursor-pointer space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                            {st.studentName}
                          </h5>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Renewal: {st.dateOfRenewal || '—'} · Last: {st.lastSessionDate || 'No sessions'}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-bold tabular-nums ${
                            isInactive
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : st.remainingHours === 0
                              ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                              : isRenewal
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          }`}
                        >
                          {st.remainingHours}h left
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                        <span className="tabular-nums">
                          <strong>{st.sessionCount}</strong> session{st.sessionCount === 1 ? '' : 's'} ·{' '}
                          <strong>{st.completedHours}h</strong> / {st.renewalHours}h
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                          <span>{isExpanded ? 'Hide Notes' : 'Notes'}</span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </span>
                      </div>

                      {st.isOverTenDaysInactive && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          <CalendarClock className="h-3 w-3" />
                          <span>{st.daysSinceLastSession} days since last session</span>
                        </div>
                      )}
                    </div>

                    {isExpanded && (
                      <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                        {!rawItem || rawItem.sessions.length === 0 ? (
                          <p className="text-xs italic text-slate-500">
                            No individual session rows logged yet.
                          </p>
                        ) : (
                          rawItem.sessions.map((sess) => (
                            <div
                              key={sess.id}
                              className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-slate-900 tabular-nums dark:text-white">
                                  {sess.date}
                                </span>
                                <span className="font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
                                  {sess.duration} hr
                                </span>
                              </div>
                              {sess.tutorsFeedback && (
                                <p className="mt-1 text-slate-600 dark:text-slate-300">
                                  {sess.tutorsFeedback}
                                </p>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Tablet & Laptop Table (>= md) */}
            <div className="hidden md:block p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h5 className="text-xs font-bold tracking-wide text-slate-500 dark:text-slate-400">
                  Students Working With {tutor.tutorName}
                </h5>
                <span className="text-xs text-slate-400">
                  Click any row to view session notes
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700 font-semibold dark:bg-slate-800/60 dark:text-slate-300">
                    <tr>
                      <th className="py-2.5 px-4">Student Name</th>
                      <th className="py-2.5 px-4 text-center">Last Session</th>
                      <th className="py-2.5 px-4 text-center">Renewal Date</th>
                      <th className="py-2.5 px-4 text-center">Sessions</th>
                      <th className="py-2.5 px-4 text-right">Completed</th>
                      <th className="py-2.5 px-4 text-right">Purchased</th>
                      <th className="py-2.5 px-4 text-center">Remaining</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {tutor.students.map((st) => {
                      const isInactive = st.status === 'inactive' || st.isRedLined;
                      const isExpanded = expandedStudent === `${tutor.tutorName}-${st.studentName}`;
                      const isRenewal = !isInactive && st.remainingHours <= 1;

                      const rawItem = data.aggregatedStudents
                        .find(
                          (s) =>
                            s.normalizedName === st.studentName.toLowerCase().trim() ||
                            s.studentName === st.studentName
                        )
                        ?.tutors.find((t) => t.tutorName === tutor.tutorName);

                      return (
                        <React.Fragment key={st.studentName}>
                          <tr
                            onClick={() =>
                              setExpandedStudent(
                                isExpanded ? null : `${tutor.tutorName}-${st.studentName}`
                              )
                            }
                            className={`cursor-pointer transition-colors ${
                              isInactive
                                ? 'bg-rose-50/40 hover:bg-rose-50/70 dark:bg-rose-950/20 dark:hover:bg-rose-950/30'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                              {st.studentName}
                            </td>
                            <td className="py-3 px-4 text-center text-slate-600 tabular-nums dark:text-slate-300 whitespace-nowrap">
                              <div>{st.lastSessionDate || '—'}</div>
                              {st.isOverTenDaysInactive && (
                                <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                                  {st.daysSinceLastSession}d ago
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center text-slate-500 tabular-nums dark:text-slate-400">
                              {st.dateOfRenewal || '—'}
                            </td>
                            <td className="py-3 px-4 text-center font-bold text-blue-600 tabular-nums dark:text-blue-400">
                              {st.sessionCount}
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
                              {st.completedHours}h
                            </td>
                            <td className="py-3 px-4 text-right font-medium text-slate-700 tabular-nums dark:text-slate-300">
                              {st.renewalHours}h
                            </td>
                            <td className="py-3 px-4 text-center font-bold tabular-nums">
                              <span
                                className={`rounded-lg px-2 py-0.5 ${
                                  isInactive
                                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                    : st.remainingHours === 0
                                    ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                                    : isRenewal
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                }`}
                              >
                                {st.remainingHours}h left
                              </span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {isInactive ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                                  <span>Red-Lined (Inactive)</span>
                                </span>
                              ) : st.remainingHours === 0 ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                                  <AlertTriangle className="h-3 w-3" />
                                  <span>Hours Expired</span>
                                </span>
                              ) : isRenewal ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                                  <AlertTriangle className="h-3 w-3" />
                                  <span>Renewal Due</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span>Active</span>
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                                <span>{isExpanded ? 'Hide Notes' : 'View Notes'}</span>
                                {isExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                              </span>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-indigo-50/30 dark:bg-indigo-950/20">
                              <td colSpan={9} className="p-4">
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                                    <span>
                                      Session Log Entries for {st.studentName} (
                                      {rawItem?.sessions.length || 0} recorded sessions)
                                    </span>
                                    <span className="text-[11px] text-slate-500">
                                      Tab: &ldquo;{st.studentName}&rdquo;
                                    </span>
                                  </div>

                                  {!rawItem || rawItem.sessions.length === 0 ? (
                                    <p className="text-xs italic text-slate-500 py-1">
                                      No individual session rows logged yet. Total hours completed:{' '}
                                      {st.completedHours}h.
                                    </p>
                                  ) : (
                                    <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                                      {rawItem.sessions.map((sess) => (
                                        <div
                                          key={sess.id}
                                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                                        >
                                          <div className="flex items-center gap-3">
                                            <span className="flex items-center gap-1 font-semibold text-slate-900 tabular-nums dark:text-white">
                                              <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                                              {sess.date}
                                            </span>
                                            <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 tabular-nums dark:bg-indigo-950 dark:text-indigo-300">
                                              {sess.duration} hr{sess.duration > 1 ? 's' : ''}
                                            </span>
                                            {sess.tutorsFeedback && (
                                              <span className="text-slate-600 dark:text-slate-300">
                                                <strong>Feedback:</strong> {sess.tutorsFeedback}
                                              </span>
                                            )}
                                          </div>

                                          {sess.nextSessionHomework && (
                                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                              Homework: {sess.nextSessionHomework}
                                            </span>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ))}

        {currentTutors.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
            <Calendar className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
              No sessions found for the selected dates
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Try widening your date range or reset the date filter to view all tutor sheets.
            </p>
            {isDateFilterActive && (
              <button
                type="button"
                onClick={clearDateFilter}
                className="mt-4 inline-flex min-h-[40px] items-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Show All Dates
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
