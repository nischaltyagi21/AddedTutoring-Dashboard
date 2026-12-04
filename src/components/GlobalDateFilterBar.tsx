/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Calendar, RotateCcw } from 'lucide-react';
import { useTutoring } from '../context/TutoringContext';
import { DateFilterPreset } from '../types/tutoring';
import {
  formatReadableDateLabel,
  formatReadableMonthLabel,
  getMonthDateRange,
} from '../utils/dateUtils';

const PRESET_OPTIONS: { id: DateFilterPreset; label: string }[] = [
  { id: 'all', label: 'All Dates' },
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'month', label: 'Pick Month' },
  { id: 'last_7', label: 'Last 7 Days' },
  { id: 'last_30', label: 'Last 30 Days' },
  { id: 'today', label: 'Today' },
  { id: 'exact_date', label: 'Single Date' },
];

export const GlobalDateFilterBar: React.FC = () => {
  const {
    data,
    dateFilter,
    isDateFilterActive,
    totalMatchingSessions,
    applyDatePreset,
    setCustomDateRange,
    clearDateFilter,
  } = useTutoring();

  const isExactDateMode = dateFilter.preset === 'exact_date';
  const isMonthMode = dateFilter.preset === 'month';

  const currentMonthValue = dateFilter.startDate
    ? dateFilter.startDate.slice(0, 7)
    : `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

  const getActiveSummaryText = () => {
    if (!isDateFilterActive) {
      return `All dates · ${totalMatchingSessions} sessions · ${data.totalHoursCompleted} hrs · ${data.tutorStudentPairs.length} student-tutor records`;
    }

    if (
      dateFilter.preset === 'month' ||
      dateFilter.preset === 'this_month' ||
      dateFilter.preset === 'last_month'
    ) {
      const monthLabel = formatReadableMonthLabel(currentMonthValue);
      return `${monthLabel} · ${totalMatchingSessions} session${
        totalMatchingSessions === 1 ? '' : 's'
      } completed · ${data.totalHoursCompleted} hrs across ${data.totalTutorsCount} tutor${
        data.totalTutorsCount === 1 ? '' : 's'
      }`;
    }

    const fromText = dateFilter.startDate
      ? formatReadableDateLabel(dateFilter.startDate)
      : 'Earliest';
    const toText = dateFilter.endDate
      ? formatReadableDateLabel(dateFilter.endDate)
      : 'Latest';

    const rangeLabel =
      dateFilter.startDate && dateFilter.startDate === dateFilter.endDate
        ? fromText
        : `${fromText} – ${toText}`;

    return `${rangeLabel} · ${totalMatchingSessions} session${
      totalMatchingSessions === 1 ? '' : 's'
    } completed · ${data.totalHoursCompleted} hrs`;
  };

  return (
    <section
      aria-label="Global date-wise and monthly filter"
      className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 transition-colors dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Title & Live Unboxed Summary */}
        <div className="flex items-start gap-2.5 sm:items-center">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
            <Calendar className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Monthly &amp; Date-Wise Filter
              </h2>
              {isDateFilterActive && (
                <button
                  type="button"
                  onClick={clearDateFilter}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {getActiveSummaryText()}
            </p>
          </div>
        </div>

        {/* Date Controls: Presets + Month / Exact Date / From-To Pickers */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
          {/* Quick Presets */}
          <div
            role="group"
            aria-label="Date and month presets"
            className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-800/60"
          >
            {PRESET_OPTIONS.map((opt) => {
              const active = dateFilter.preset === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => applyDatePreset(opt.id)}
                  className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:min-h-[30px] ${
                    active
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Month Picker, Exact Date Picker, or From / To Range */}
          {isMonthMode ? (
            <div className="flex items-center gap-2">
              <label className="flex flex-1 items-center gap-2 sm:flex-initial">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  Month
                </span>
                <input
                  type="month"
                  aria-label="Select month"
                  value={currentMonthValue}
                  onChange={(e) => {
                    const { startDate, endDate } = getMonthDateRange(e.target.value);
                    setCustomDateRange(startDate, endDate, 'month');
                  }}
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-900 tabular-nums focus:border-indigo-500 focus:bg-white focus:outline-none sm:min-h-[36px] sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
                />
              </label>
            </div>
          ) : isExactDateMode ? (
            <div className="flex items-center gap-2">
              <label className="flex flex-1 items-center gap-2 sm:flex-initial">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  Date
                </span>
                <input
                  type="date"
                  aria-label="Exact session date"
                  value={dateFilter.startDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCustomDateRange(val, val, 'exact_date');
                  }}
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-900 tabular-nums focus:border-indigo-500 focus:bg-white focus:outline-none sm:min-h-[36px] sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <label className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 sm:text-xs dark:text-slate-400">
                  From
                </span>
                <input
                  type="date"
                  aria-label="Filter start date"
                  value={dateFilter.startDate}
                  onChange={(e) =>
                    setCustomDateRange(e.target.value, dateFilter.endDate, 'custom')
                  }
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 tabular-nums focus:border-indigo-500 focus:bg-white focus:outline-none sm:min-h-[36px] sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
                />
              </label>

              <label className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 sm:text-xs dark:text-slate-400">
                  To
                </span>
                <input
                  type="date"
                  aria-label="Filter end date"
                  value={dateFilter.endDate}
                  onChange={(e) =>
                    setCustomDateRange(dateFilter.startDate, e.target.value, 'custom')
                  }
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 tabular-nums focus:border-indigo-500 focus:bg-white focus:outline-none sm:min-h-[36px] sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
