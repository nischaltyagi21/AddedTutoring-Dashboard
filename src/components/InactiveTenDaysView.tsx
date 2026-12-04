/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  CalendarClock,
  Search,
  Download,
  Copy,
  Check,
  X,
  Calendar,
  AlertCircle,
  ArrowUpDown,
} from 'lucide-react';
import { useTutoring } from '../context/TutoringContext';
import { AggregatedStudent } from '../types/tutoring';

export const InactiveTenDaysView: React.FC = () => {
  const { overdueStudents } = useTutoring();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTutor, setSelectedTutor] = useState<string>('all');
  const [hoursFilter, setHoursFilter] = useState<'all' | 'has_hours' | 'zero_hours'>('all');
  const [sortBy, setSortBy] = useState<'days_desc' | 'name_asc' | 'hours_desc'>('days_desc');
  const [selectedStudent, setSelectedStudent] = useState<AggregatedStudent | null>(null);
  const [copied, setCopied] = useState(false);

  const allTutors = Array.from(
    new Set(overdueStudents.flatMap((s) => s.tutorNames))
  ).sort();

  const filtered = overdueStudents
    .filter((s) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        s.studentName.toLowerCase().includes(q) ||
        s.tutorNames.some((t) => t.toLowerCase().includes(q)) ||
        (s.lastSessionFeedback || '').toLowerCase().includes(q);

      const matchesTutor =
        selectedTutor === 'all' ? true : s.tutorNames.includes(selectedTutor);

      const matchesHours =
        hoursFilter === 'all'
          ? true
          : hoursFilter === 'has_hours'
          ? s.totalRemainingHours > 0
          : s.totalRemainingHours <= 0;

      return matchesSearch && matchesTutor && matchesHours;
    })
    .sort((a, b) => {
      if (sortBy === 'name_asc') {
        return a.studentName.localeCompare(b.studentName);
      }
      if (sortBy === 'hours_desc') {
        return b.totalRemainingHours - a.totalRemainingHours;
      }
      return (b.daysSinceLastSession || 0) - (a.daysSinceLastSession || 0);
    });

  const handleExportCSV = () => {
    const headers = [
      'Student Name',
      'Tutor(s)',
      'Last Session Date',
      'Days Since Last Session',
      'Remaining Hours',
      'Completed Hours',
      'Purchased Hours',
      'Last Feedback',
    ];
    const rows = filtered.map((s) => [
      `"${s.studentName.replace(/"/g, '""')}"`,
      `"${s.tutorNames.join(', ').replace(/"/g, '""')}"`,
      `"${s.lastSessionDate || ''}"`,
      s.daysSinceLastSession ?? '',
      s.totalRemainingHours,
      s.totalCompletedHours,
      s.totalRenewalHours,
      `"${(s.lastSessionFeedback || '').replace(/"/g, '""')}"`,
    ]);

    const csv =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csv));
    link.setAttribute(
      'download',
      `students_over_10_days_no_session_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyFollowUpList = async () => {
    const lines = filtered.map(
      (s, i) =>
        `${i + 1}. ${s.studentName} (${s.tutorNames.join(', ')}) — Last session: ${
          s.lastSessionDate || 'N/A'
        } (${s.daysSinceLastSession ?? '?'} days ago) · ${s.totalRemainingHours}h left`
    );
    const text = `Students with >10 Days Since Last Session (${filtered.length}):\n\n${lines.join(
      '\n'
    )}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // clipboard fallback ignored
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Filter Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                Follow-Up List: No Session in 10+ Days
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active students whose tracker&apos;s last logged session date is more than 10 days ago. Check in with their tutor or family.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyFollowUpList}
              disabled={filtered.length === 0}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 sm:min-h-[36px] sm:py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copied ? 'Copied List' : 'Copy List'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              disabled={filtered.length === 0}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 sm:min-h-[36px] sm:py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="mt-4 flex flex-col gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between dark:border-slate-800">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student, tutor, or last topic..."
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Tutor Filter */}
            <select
              value={selectedTutor}
              onChange={(e) => setSelectedTutor(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">All Tutors ({allTutors.length})</option>
              {allTutors.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            {/* Remaining Hours Filter */}
            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setHoursFilter('all')}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  hoursFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                All ({overdueStudents.length})
              </button>
              <button
                type="button"
                onClick={() => setHoursFilter('has_hours')}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  hoursFilter === 'has_hours'
                    ? 'bg-white text-rose-700 shadow-2xs dark:bg-slate-700 dark:text-rose-300'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                Has Hours Left
              </button>
              <button
                type="button"
                onClick={() => setHoursFilter('zero_hours')}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  hoursFilter === 'zero_hours'
                    ? 'bg-white text-amber-700 shadow-2xs dark:bg-slate-700 dark:text-amber-300'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                0h Left
              </button>
            </div>

            {/* Sort */}
            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="days_desc">Most Days Gap</option>
                <option value="hours_desc">Most Hours Left</option>
                <option value="name_asc">Name (A-Z)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 px-4 text-center dark:border-slate-700 dark:bg-slate-900">
          <CalendarClock className="mx-auto h-10 w-10 text-emerald-500" />
          <h4 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
            {overdueStudents.length === 0
              ? 'All active students had a session within the last 10 days'
              : 'No students match your current filter'}
          </h4>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {overdueStudents.length === 0
              ? 'Any non-inactive student whose tracker has no session in >10 days will automatically appear here.'
              : 'Try clearing the search query or switching the tutor/hours filter.'}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Phone Card List (< md) */}
          <div className="space-y-3 md:hidden">
            {filtered.map((student) => {
              const days = student.daysSinceLastSession ?? 0;
              return (
                <div
                  key={student.normalizedName}
                  onClick={() => setSelectedStudent(student)}
                  className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-rose-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-rose-700"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {student.studentName}
                      </h4>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Tutor: <span className="font-semibold text-slate-700 dark:text-slate-200">{student.tutorNames.join(', ')}</span>
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700 tabular-nums dark:bg-rose-950 dark:text-rose-300">
                      {days}d gap
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center text-xs dark:border-slate-800">
                    <div>
                      <span className="block text-[10px] text-slate-400">Last Session</span>
                      <span className="font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                        {student.lastSessionDate || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400">Remaining</span>
                      <span
                        className={`font-bold tabular-nums ${
                          student.totalRemainingHours === 0
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-indigo-600 dark:text-indigo-400'
                        }`}
                      >
                        {student.totalRemainingHours}h
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400">Completed</span>
                      <span className="font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                        {student.totalCompletedHours}h / {student.totalRenewalHours}h
                      </span>
                    </div>
                  </div>

                  {student.lastSessionFeedback && (
                    <p className="mt-2.5 truncate rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                      Last note: {student.lastSessionFeedback}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Tablet & Laptop Table (>= md) */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-700 font-semibold dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                  <tr>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Tutor(s)</th>
                    <th className="py-3 px-4 text-center">Last Session Date</th>
                    <th className="py-3 px-4 text-center">Gap Since Session</th>
                    <th className="py-3 px-4 text-right">Remaining</th>
                    <th className="py-3 px-4 text-right">Completed / Purchased</th>
                    <th className="py-3 px-4">Last Feedback / Context</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((student) => {
                    const days = student.daysSinceLastSession ?? 0;
                    return (
                      <tr
                        key={student.normalizedName}
                        onClick={() => setSelectedStudent(student)}
                        className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                          {student.studentName}
                        </td>
                        <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                          {student.tutorNames.join(', ')}
                        </td>
                        <td className="py-3 px-4 text-center font-mono text-slate-700 tabular-nums dark:text-slate-300 whitespace-nowrap">
                          {student.lastSessionDate || '—'}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums ${
                              days >= 30
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            }`}
                          >
                            <AlertCircle className="h-3 w-3 shrink-0" />
                            <span>{days} days ago</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-bold tabular-nums whitespace-nowrap">
                          <span
                            className={
                              student.totalRemainingHours === 0
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-indigo-600 dark:text-indigo-400'
                            }
                          >
                            {student.totalRemainingHours}h
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right text-slate-600 tabular-nums dark:text-slate-400 whitespace-nowrap">
                          {student.totalCompletedHours}h / {student.totalRenewalHours}h
                        </td>
                        <td className="py-3 px-4 max-w-[240px] truncate text-slate-500 dark:text-slate-400">
                          {student.lastSessionFeedback || 'No feedback logged'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <span className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                            Check Log
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Detail Inspection Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:p-5 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 sm:text-lg dark:text-white">
                  {selectedStudent.studentName}
                </h3>
                <p className="text-xs text-rose-600 font-semibold dark:text-rose-400">
                  Last session: {selectedStudent.lastSessionDate || 'N/A'} ({selectedStudent.daysSinceLastSession ?? 0} days ago) · Tutor(s): {selectedStudent.tutorNames.join(', ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {selectedStudent.tutors.map((t, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-700">
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Tutor: {t.tutorName}
                      </span>
                      <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                        ({t.completedHours}h done · {t.remainingHours}h remaining)
                      </span>
                    </div>
                    {t.dateOfRenewal && (
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Renewal: {t.dateOfRenewal}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5 max-h-52 overflow-y-auto">
                    {t.sessions.length === 0 ? (
                      <p className="text-xs italic text-slate-500">
                        No individual session rows recorded.
                      </p>
                    ) : (
                      t.sessions.map((sess) => (
                        <div
                          key={sess.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                            <span className="font-semibold text-slate-900 tabular-nums dark:text-white">
                              {sess.date}
                            </span>
                            {sess.tutorsFeedback && (
                              <span className="truncate text-slate-600 dark:text-slate-300">
                                · {sess.tutorsFeedback}
                              </span>
                            )}
                          </div>
                          <span className="font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
                            {sess.duration} hr
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end border-t border-slate-100 p-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
