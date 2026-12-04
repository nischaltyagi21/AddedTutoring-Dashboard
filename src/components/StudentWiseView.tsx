/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Search,
  Layers,
  ChevronRight,
  BookOpen,
  Calendar,
  X,
  CalendarClock,
} from 'lucide-react';
import { useTutoring } from '../context/TutoringContext';
import { AggregatedStudent } from '../types/tutoring';

export const StudentWiseView: React.FC = () => {
  const { data } = useTutoring();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTutorFilter, setSelectedTutorFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'renewal_needed' | 'over10' | 'inactive'
  >('all');
  const [selectedStudent, setSelectedStudent] = useState<AggregatedStudent | null>(null);

  const allTutors = Array.from(
    new Set(data.aggregatedStudents.flatMap((s) => s.tutorNames))
  ).sort();

  const filteredStudents = data.aggregatedStudents.filter((student) => {
    const matchesSearch =
      student.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.tutorNames.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesTutor =
      selectedTutorFilter === 'all'
        ? true
        : student.tutorNames.includes(selectedTutorFilter);

    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'inactive'
        ? student.status === 'inactive' || student.isRedLined
        : statusFilter === 'over10'
        ? !!student.isOverTenDaysInactive
        : statusFilter === 'renewal_needed'
        ? student.status !== 'inactive' &&
          student.totalRemainingHours <= 1 &&
          student.totalCompletedHours > 0
        : student.status !== 'inactive' && student.totalRemainingHours > 0;

    return matchesSearch && matchesTutor && matchesStatus;
  });

  return (
    <div className="space-y-5">
      {/* Top Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student name or assigned tutor..."
            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none sm:min-h-[38px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Filter Controls */}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {/* Tutor Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Working with:
            </span>
            <select
              value={selectedTutorFilter}
              onChange={(e) => setSelectedTutorFilter(e.target.value)}
              className="min-h-[40px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none sm:min-h-[38px] sm:flex-initial dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">All Tutors ({allTutors.length})</option>
              {allTutors.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter Segmented Controls */}
          <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              All ({data.aggregatedStudents.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === 'active'
                  ? 'bg-white text-emerald-700 shadow-2xs dark:bg-slate-700 dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Active ({data.totalActiveStudents})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('over10')}
              className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === 'over10'
                  ? 'bg-white text-rose-700 shadow-2xs dark:bg-slate-700 dark:text-rose-300'
                  : 'text-rose-600 hover:text-rose-700 dark:text-rose-400'
              }`}
            >
              10+ Days ({data.overTenDaysInactiveCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('renewal_needed')}
              className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === 'renewal_needed'
                  ? 'bg-white text-amber-700 shadow-2xs dark:bg-slate-700 dark:text-amber-400'
                  : 'text-amber-600 hover:text-amber-700 dark:text-amber-400'
              }`}
            >
              Needs Renewal
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('inactive')}
              className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === 'inactive'
                  ? 'bg-white text-rose-700 shadow-2xs dark:bg-slate-700 dark:text-rose-400'
                  : 'text-rose-600 hover:text-rose-700 dark:text-rose-400'
              }`}
            >
              Inactive ({data.totalInactiveStudents})
            </button>
          </div>
        </div>
      </div>

      {/* Cross-Sheet Aggregation Indicator */}
      <div className="flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-2.5 text-xs text-indigo-900 sm:items-center dark:border-indigo-900/40 dark:bg-indigo-950/20 dark:text-indigo-300">
        <Layers className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5 sm:mt-0" />
        <span>
          <strong>Student Hours Aggregation:</strong> Students taking tutoring across multiple tutor sheets are automatically summed here while preserving each tutor breakdown.
        </span>
      </div>

      {/* Student Cards Grid (1 col mobile -> 2 col tablet -> 3 col laptop) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredStudents.map((student) => {
          const totalPlanned = Math.max(
            student.totalRenewalHours,
            student.totalCompletedHours + student.totalRemainingHours
          );
          const percentCompleted =
            totalPlanned > 0
              ? Math.min(100, Math.round((student.totalCompletedHours / totalPlanned) * 100))
              : 0;
          const isInactive = student.status === 'inactive' || student.isRedLined;
          const isRenewalNeeded =
            !isInactive && student.totalRemainingHours <= 1 && student.totalCompletedHours > 0;
          const isMultiTutor = student.tutorNames.length > 1;

          return (
            <div
              key={student.normalizedName}
              onClick={() => setSelectedStudent(student)}
              className={`group flex flex-col justify-between rounded-2xl border p-4 sm:p-5 transition-colors cursor-pointer ${
                isInactive
                  ? 'border-rose-300 bg-rose-50/30 dark:border-rose-900/60 dark:bg-rose-950/20'
                  : isRenewalNeeded
                  ? 'border-amber-200 bg-white hover:border-amber-300 dark:border-amber-900/50 dark:bg-slate-900'
                  : 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700'
              }`}
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white ${
                        isInactive ? 'bg-rose-600' : 'bg-indigo-600'
                      }`}
                    >
                      {student.studentName.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h4 className="truncate font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                        {student.studentName}
                      </h4>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {student.tutorNames.length === 1
                          ? '1 Tutor'
                          : `${student.tutorNames.length} Tutors`}
                        {student.lastSessionDate ? ` · Last: ${student.lastSessionDate}` : ''}
                      </p>
                    </div>
                  </div>

                  {isInactive ? (
                    <span className="shrink-0 text-[11px] font-bold text-rose-700 dark:text-rose-400">
                      Red-Lined Inactive
                    </span>
                  ) : isMultiTutor ? (
                    <span className="shrink-0 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                      Multi-Tutor
                    </span>
                  ) : null}
                </div>

                {/* Working With Tutors */}
                <div className="mt-3 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/50">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Working With Tutor{student.tutorNames.length > 1 ? 's' : ''}:
                  </span>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {student.tutorNames.join(' · ')}
                  </div>
                </div>

                {/* Hours Stats Row */}
                <div className="mt-3 grid grid-cols-3 gap-2 border-y border-slate-100 py-2.5 text-center dark:border-slate-800">
                  <div>
                    <span className="block text-[10px] font-semibold uppercase text-slate-400">
                      Purchased
                    </span>
                    <span className="text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                      {student.totalRenewalHours}h
                    </span>
                  </div>
                  <div className="border-x border-slate-100 dark:border-slate-800">
                    <span className="block text-[10px] font-semibold uppercase text-slate-400">
                      Completed
                    </span>
                    <span className="text-sm font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
                      {student.totalCompletedHours}h
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-semibold uppercase text-slate-400">
                      Remaining
                    </span>
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        isInactive
                          ? 'text-rose-600 dark:text-rose-400'
                          : student.totalRemainingHours === 0
                          ? 'text-red-600 dark:text-red-400'
                          : isRenewalNeeded
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {student.totalRemainingHours}h
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    <span>Session Progress</span>
                    <span className="font-semibold tabular-nums">{percentCompleted}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isInactive
                          ? 'bg-rose-400'
                          : isRenewalNeeded
                          ? 'bg-amber-500'
                          : 'bg-indigo-600 dark:bg-indigo-500'
                      }`}
                      style={{ width: `${percentCompleted}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Card Footer */}
              <div className="mt-4 flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-xs dark:border-slate-800">
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    isInactive
                      ? 'text-rose-600 dark:text-rose-400'
                      : student.isOverTenDaysInactive
                      ? 'text-rose-600 dark:text-rose-400'
                      : student.totalRemainingHours === 0
                      ? 'text-red-600 dark:text-red-400'
                      : isRenewalNeeded
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {isInactive ? (
                    <span>Red line on sheet · Inactive</span>
                  ) : student.isOverTenDaysInactive ? (
                    <>
                      <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                      <span>{student.daysSinceLastSession}d since last session</span>
                    </>
                  ) : student.totalRemainingHours === 0 ? (
                    <span>0 hours left · Renew now</span>
                  ) : isRenewalNeeded ? (
                    <span>1 hour left · Send renewal</span>
                  ) : (
                    <span>{student.totalRemainingHours} hours active</span>
                  )}
                </span>

                <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                  <span>Breakdown</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {filteredStudents.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 py-12 text-center dark:border-slate-700">
          <BookOpen className="h-10 w-10 text-slate-400" />
          <h4 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
            No students found matching your filters
          </h4>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Try clearing the search query or changing the tutor filter.
          </p>
        </div>
      )}

      {/* Student Detailed Breakdown Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:p-5 dark:border-slate-800">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
                  {selectedStudent.studentName.substring(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold text-slate-900 sm:text-lg dark:text-white">
                    {selectedStudent.studentName}
                  </h3>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    Assigned Tutors: <strong>{selectedStudent.tutorNames.join(', ')}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
              {/* Overall Aggregation Summary */}
              <div className="grid grid-cols-3 gap-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-center dark:border-indigo-900/40 dark:bg-indigo-950/20">
                <div>
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Purchased
                  </span>
                  <span className="text-lg sm:text-xl font-bold text-slate-900 tabular-nums dark:text-white">
                    {selectedStudent.totalRenewalHours}h
                  </span>
                </div>
                <div className="border-x border-indigo-200 dark:border-indigo-900">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Completed
                  </span>
                  <span className="text-lg sm:text-xl font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
                    {selectedStudent.totalCompletedHours}h
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Remaining
                  </span>
                  <span
                    className={`text-lg sm:text-xl font-bold tabular-nums ${
                      selectedStudent.totalRemainingHours === 0
                        ? 'text-red-600'
                        : selectedStudent.totalRemainingHours <= 1
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    {selectedStudent.totalRemainingHours}h
                  </span>
                </div>
              </div>

              {/* Per Tutor Sheets Breakdown */}
              <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="h-4 w-4 text-indigo-500" />
                  <span>Individual Tutor Sheets &amp; Session Logs</span>
                </h4>

                {selectedStudent.tutors.map((tutorRecord, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3 dark:border-slate-700/60">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                          Tutor Sheet: &ldquo;{tutorRecord.tutorName} - Session Tracker&rdquo;
                        </span>
                        <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                          Tutor: {tutorRecord.tutorName}
                        </h5>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Sub-Sheet Tab: &ldquo;{tutorRecord.studentTabName}&rdquo;
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs tabular-nums">
                        {tutorRecord.dateOfRenewal && (
                          <div className="rounded-lg bg-white px-2.5 py-1 border border-slate-200 dark:bg-slate-900 dark:border-slate-700">
                            <span className="text-slate-400">Renewal: </span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {tutorRecord.dateOfRenewal}
                            </span>
                          </div>
                        )}
                        <div className="rounded-lg bg-white px-2.5 py-1 border border-slate-200 dark:bg-slate-900 dark:border-slate-700">
                          <span className="text-slate-400">Left: </span>
                          <strong className="text-indigo-600 dark:text-indigo-400">
                            {tutorRecord.remainingHours}h
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Session Log Items */}
                    <div className="mt-3">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Recorded Sessions ({tutorRecord.sessions.length}):
                      </span>

                      {tutorRecord.sessions.length === 0 ? (
                        <p className="mt-1 text-xs italic text-slate-400">
                          Total hours completed: {tutorRecord.completedHours}h.
                        </p>
                      ) : (
                        <div className="mt-2 max-h-48 overflow-y-auto space-y-1.5 pr-1">
                          {tutorRecord.sessions.map((sess) => (
                            <div
                              key={sess.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-2.5 text-xs border border-slate-200/70 dark:bg-slate-900 dark:border-slate-700/60"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                                <span className="font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                                  {sess.date}
                                </span>
                                {sess.tutorsFeedback && (
                                  <span className="text-slate-600 dark:text-slate-300 truncate max-w-xs sm:max-w-sm">
                                    · {sess.tutorsFeedback}
                                  </span>
                                )}
                              </div>
                              <span className="font-bold text-slate-900 tabular-nums dark:text-slate-100">
                                {sess.duration} hr
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end border-t border-slate-100 p-4 dark:border-slate-800">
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
