/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Users,
  Search,
  Download,
  AlertTriangle,
  CheckCircle2,
  CalendarClock,
} from 'lucide-react';
import { useTutoring } from '../context/TutoringContext';

export const RosterView: React.FC = () => {
  const { data } = useTutoring();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTutor, setSelectedTutor] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const pairs = data.tutorStudentPairs;
  const allTutors = Array.from(new Set(pairs.map((p) => p.tutorName))).sort();

  const filteredPairs = pairs.filter((p) => {
    const matchesSearch =
      p.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.tutorName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesTutor = selectedTutor === 'all' ? true : p.tutorName === selectedTutor;

    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'inactive'
        ? p.status === 'inactive' || p.isRedLined
        : statusFilter === 'over10'
        ? !!p.isOverTenDaysInactive
        : statusFilter === 'renewal_needed'
        ? p.status !== 'inactive' && p.remainingHours <= 1 && p.completedHours > 0
        : statusFilter === 'completed'
        ? p.status !== 'inactive' && p.remainingHours === 0
        : p.status !== 'inactive' && p.remainingHours > 0;

    return matchesSearch && matchesTutor && matchesStatus;
  });

  const handleExportCSV = () => {
    const headers = [
      'Student Name',
      'Tutor Name',
      'Last Session Date',
      'Days Since Session',
      'Sessions',
      'Completed Hours',
      'Purchased Hours',
      'Remaining Hours',
      'Renewal Date',
      'Status',
    ];
    const rows = filteredPairs.map((p) => [
      `"${p.studentName.replace(/"/g, '""')}"`,
      `"${p.tutorName.replace(/"/g, '""')}"`,
      `"${p.lastSessionDate || ''}"`,
      p.daysSinceLastSession ?? '',
      p.sessionCount,
      p.completedHours,
      p.renewalHours,
      p.remainingHours,
      `"${p.dateOfRenewal || ''}"`,
      `"${p.status}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `tutor_student_roster_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {/* Controls Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/60 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Who Works With Whom (Complete Roster)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Direct student-to-tutor assignment map and session balances
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student or tutor..."
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none sm:min-h-[36px] sm:w-48 sm:py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <select
                value={selectedTutor}
                onChange={(e) => setSelectedTutor(e.target.value)}
                className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 focus:outline-none sm:min-h-[36px] sm:py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="all">All Tutors ({allTutors.length})</option>
                {allTutors.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 focus:outline-none sm:min-h-[36px] sm:py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Hours</option>
                <option value="over10">10+ Days Gap</option>
                <option value="renewal_needed">Needs Renewal</option>
                <option value="inactive">Inactive / Red-Lined</option>
                <option value="completed">0h Left</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:min-h-[36px] sm:py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Mobile Cards (< md) */}
        <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
          {filteredPairs.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              No matching student-tutor assignments found.
            </p>
          ) : (
            filteredPairs.map((pair, idx) => {
              const isInactive = pair.status === 'inactive' || pair.isRedLined;
              return (
                <div
                  key={idx}
                  className={`p-4 space-y-2 ${
                    isInactive ? 'bg-rose-50/40 dark:bg-rose-950/20' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {pair.studentName}
                      </h4>
                      <p className="text-xs text-indigo-600 font-semibold dark:text-indigo-400">
                        Tutor: {pair.tutorName}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-bold tabular-nums ${
                        isInactive
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                          : pair.remainingHours === 0
                          ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                          : pair.remainingHours <= 1
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      }`}
                    >
                      {pair.remainingHours}h left
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="tabular-nums">
                      {pair.sessionCount} session{pair.sessionCount === 1 ? '' : 's'} · Done: {pair.completedHours}h / {pair.renewalHours}h · Last: {pair.lastSessionDate || '—'}
                    </span>
                    {pair.isOverTenDaysInactive && (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
                        <CalendarClock className="h-3 w-3" />
                        <span>{pair.daysSinceLastSession}d gap</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Tablet & Laptop Table (>= md) */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-700 font-semibold dark:bg-slate-800/60 dark:text-slate-300">
              <tr>
                <th className="py-2.5 px-4">Student</th>
                <th className="py-2.5 px-4">Works With Tutor</th>
                <th className="py-2.5 px-4 text-center">Last Session</th>
                <th className="py-2.5 px-4 text-center">Renewal Date</th>
                <th className="py-2.5 px-4 text-center">Sessions</th>
                <th className="py-2.5 px-4 text-right">Completed</th>
                <th className="py-2.5 px-4 text-right">Purchased</th>
                <th className="py-2.5 px-4 text-center">Remaining</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredPairs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No matching student-tutor assignments found.
                  </td>
                </tr>
              ) : (
                filteredPairs.map((pair, idx) => {
                  const isInactive = pair.status === 'inactive' || pair.isRedLined;
                  return (
                    <tr
                      key={idx}
                      className={`transition-colors ${
                        isInactive
                          ? 'bg-rose-50/40 hover:bg-rose-50/70 dark:bg-rose-950/20 dark:hover:bg-rose-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                        {pair.studentName}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                          {pair.tutorName}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center text-slate-600 tabular-nums dark:text-slate-300">
                        <span>{pair.lastSessionDate || '—'}</span>
                        {pair.isOverTenDaysInactive && (
                          <span className="ml-1.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                            ({pair.daysSinceLastSession}d)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center text-slate-500 tabular-nums dark:text-slate-400">
                        {pair.dateOfRenewal || '—'}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-blue-600 tabular-nums dark:text-blue-400">
                        {pair.sessionCount}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
                        {pair.completedHours}h
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-slate-700 tabular-nums dark:text-slate-300">
                        {pair.renewalHours}h
                      </td>
                      <td className="py-3 px-4 text-center font-bold tabular-nums">
                        <span
                          className={`rounded-lg px-2 py-0.5 ${
                            isInactive
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : pair.remainingHours === 0
                              ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                              : pair.remainingHours <= 1
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          }`}
                        >
                          {pair.remainingHours}h left
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {isInactive ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                            <span>Red-Lined (Inactive)</span>
                          </span>
                        ) : pair.remainingHours === 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                            <AlertTriangle className="h-3 w-3" />
                            <span>Hours Finished</span>
                          </span>
                        ) : pair.remainingHours <= 1 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                            <AlertTriangle className="h-3 w-3" />
                            <span>Renewal Needed</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Active</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
