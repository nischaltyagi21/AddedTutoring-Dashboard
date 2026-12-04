/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Users,
  GraduationCap,
  Clock,
  Hourglass,
  AlertTriangle,
  CheckCircle2,
  CalendarClock,
  ArrowUpRight,
} from 'lucide-react';
import { useTutoring } from '../context/TutoringContext';

interface KpiCardsProps {
  onOpenOverTenDays?: () => void;
  isOverTenDaysActive?: boolean;
}

export const KpiCards: React.FC<KpiCardsProps> = ({
  onOpenOverTenDays,
  isOverTenDaysActive = false,
}) => {
  const { data, isDateFilterActive, totalMatchingSessions } = useTutoring();

  const completionRate =
    data.totalHoursPurchased > 0
      ? Math.round((data.totalHoursCompleted / data.totalHoursPurchased) * 100)
      : 0;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-7">
      {/* 1. Active Students */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 transition-colors dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
            Active Students
          </span>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <Users className="h-3.5 w-3.5" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {data.totalActiveStudents}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">students</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
          {data.totalInactiveStudents > 0 ? (
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              {data.totalInactiveStudents} red-lined inactive
            </span>
          ) : (
            'Enrolled in sessions'
          )}
        </p>
      </div>

      {/* 2. Total Tutors */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 transition-colors dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
            Tutors
          </span>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <GraduationCap className="h-3.5 w-3.5" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {data.totalTutorsCount}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">sheets</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
          Teaching roster
        </p>
      </div>

      {/* 3. Hours Completed */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 transition-colors dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
            Completed
          </span>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1">
          <span className="text-2xl font-bold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400">
            {data.totalHoursCompleted}
          </span>
          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">hrs</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
          {isDateFilterActive
            ? `${totalMatchingSessions} session${totalMatchingSessions === 1 ? '' : 's'} in period`
            : `${completionRate}% of purchased`}
        </p>
      </div>

      {/* 4. Hours Remaining */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 transition-colors dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
            Remaining
          </span>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <Hourglass className="h-3.5 w-3.5" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1">
          <span className="text-2xl font-bold tracking-tight text-indigo-600 tabular-nums dark:text-indigo-400">
            {data.totalHoursRemaining}
          </span>
          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">hrs</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
          Sessions backlog
        </p>
      </div>

      {/* 5. Total Hours Purchased */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 transition-colors dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
            Purchased
          </span>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
            <Clock className="h-3.5 w-3.5" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1">
          <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {data.totalHoursPurchased}
          </span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">hrs</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
          Renewed hours
        </p>
      </div>

      {/* 6. Needs Renewal */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3.5 sm:p-4 transition-colors dark:border-amber-900/60 dark:bg-amber-950/20">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wide text-amber-800 dark:text-amber-300">
            Needs Renewal
          </span>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1">
          <span className="text-2xl font-bold tracking-tight text-amber-700 tabular-nums dark:text-amber-300">
            {data.renewalNeededCount}
          </span>
          <span className="text-xs text-amber-700 dark:text-amber-300">students</span>
        </div>
        <p className="mt-1 text-[11px] font-medium text-amber-700 dark:text-amber-400 truncate">
          ≤ 1 hr remaining
        </p>
      </div>

      {/* 7. NEW BOX: 10+ Days Without Session (Clickable to jump to Follow-Up List) */}
      <button
        type="button"
        onClick={onOpenOverTenDays}
        className={`group col-span-2 sm:col-span-1 text-left rounded-2xl border p-3.5 sm:p-4 transition-all cursor-pointer ${
          isOverTenDaysActive
            ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-500/20 dark:border-rose-500 dark:bg-rose-950/40'
            : 'border-rose-200 bg-rose-50/50 hover:border-rose-300 hover:bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/20 dark:hover:border-rose-700'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wide text-rose-800 dark:text-rose-300">
            10+ Days Gap
          </span>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300">
            <CalendarClock className="h-3.5 w-3.5" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tracking-tight text-rose-700 tabular-nums dark:text-rose-300">
            {data.overTenDaysInactiveCount}
          </span>
          <span className="text-xs text-rose-700 dark:text-rose-300">students</span>
        </div>
        <p className="mt-1 flex items-center justify-between text-[11px] font-medium text-rose-600 dark:text-rose-400">
          <span className="truncate">&gt;10d since last session</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </p>
      </button>
    </div>
  );
};
