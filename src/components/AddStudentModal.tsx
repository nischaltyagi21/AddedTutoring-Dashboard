/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  UserPlus,
  Copy,
  Check,
  AlertCircle,
  TableProperties,
} from 'lucide-react';
import { useTutoring } from '../context/TutoringContext';
import { formatTodayDDMMYY } from '../utils/dateUtils';

interface AddStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddStudentModal: React.FC<AddStudentModalProps> = ({ isOpen, onClose }) => {
  const { data, allTutorNames, addStudentRecord } = useTutoring();

  const existingTutors = allTutorNames;
  const [selectedTutorOption, setSelectedTutorOption] = useState<string>(
    existingTutors[0] || '__custom__'
  );
  const [customTutorName, setCustomTutorName] = useState('');
  const [studentName, setStudentName] = useState('');
  const [renewalHours, setRenewalHours] = useState<string>('10');
  const [dateOfRenewal, setDateOfRenewal] = useState<string>(formatTodayDDMMYY());
  const [firstSessionDate, setFirstSessionDate] = useState<string>('');
  const [firstSessionDuration, setFirstSessionDuration] = useState<string>('1');
  const [firstSessionFeedback, setFirstSessionFeedback] = useState<string>('');
  const [isRedLined, setIsRedLined] = useState(false);

  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [copiedTemplate, setCopiedTemplate] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (existingTutors.length > 0 && !existingTutors.includes(selectedTutorOption) && selectedTutorOption !== '__custom__') {
        setSelectedTutorOption(existingTutors[0]);
      }
      setStatusMessage(null);
    }
  }, [isOpen, existingTutors.length]);

  if (!isOpen) return null;

  const resolvedTutorName =
    selectedTutorOption === '__custom__' ? customTutorName.trim() : selectedTutorOption;

  const numericRenewal = Math.max(0, Number(renewalHours) || 0);
  const numericCompleted =
    firstSessionDate.trim() && Number(firstSessionDuration) > 0
      ? Number(firstSessionDuration)
      : 0;
  const numericRemaining = Math.max(0, numericRenewal - numericCompleted);

  // Check if student already exists with another tutor (multi-tutor support)
  const existingOtherTutors = studentName.trim()
    ? data.aggregatedStudents.find(
        (s) => s.studentName.toLowerCase() === studentName.trim().toLowerCase()
      )?.tutorNames || []
    : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    const res = await addStudentRecord({
      tutorName: resolvedTutorName,
      studentName,
      renewalHours: numericRenewal,
      dateOfRenewal,
      isRedLined,
      firstSessionDate: firstSessionDate.trim() || undefined,
      firstSessionDuration: numericCompleted || undefined,
      firstSessionFeedback: firstSessionFeedback.trim() || undefined,
    });

    if (!res.ok) {
      setStatusMessage({ type: 'error', text: res.message });
      return;
    }

    setStatusMessage({ type: 'success', text: res.message });
    setStudentName('');
    setFirstSessionDate('');
    setFirstSessionFeedback('');
    setIsRedLined(false);

    setTimeout(() => {
      onClose();
    }, 900);
  };

  const handleCopySheetTemplate = async () => {
    const headerRow = [
      'Date (DD/MM/YY)',
      'Duration',
      "Tutor's Feedback",
      'Next Session Plan',
      'Homework',
      'Homework Status',
      'Test score',
      '',
      'Date of renewal',
      'Number Hours',
      'Data',
      'Hours',
    ].join('\t');

    const row2 = [
      firstSessionDate.trim() || '',
      firstSessionDate.trim() ? String(numericCompleted) : '',
      firstSessionFeedback.trim() || '',
      '',
      '',
      '',
      '',
      '',
      dateOfRenewal,
      String(numericRenewal),
      'Total hours completed =',
      String(numericCompleted),
    ].join('\t');

    const row3 = [
      '', '', '', '', '', '', '', '', '', '',
      'Total hours renew =',
      String(numericRenewal),
    ].join('\t');

    const row4 = [
      '', '', '', '', '', '', '', '', '', '',
      'Hours remaning =',
      String(numericRemaining),
    ].join('\t');

    const tsv = [headerRow, row2, row3, row4].join('\n');
    try {
      await navigator.clipboard.writeText(tsv);
      setCopiedTemplate(true);
      setTimeout(() => setCopiedTemplate(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:p-5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Add Student to Tutor Tracker
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select a tutor and create a student tab entry with standard tracker layout
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {statusMessage && (
            <div
              className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-medium ${
                statusMessage.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300'
                  : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300'
              }`}
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{statusMessage.text}</span>
            </div>
          )}

          {/* Tutor Dropdown + Student Name */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Select Tutor
              </label>
              <select
                value={selectedTutorOption}
                onChange={(e) => setSelectedTutorOption(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {existingTutors.map((tutor) => (
                  <option key={tutor} value={tutor}>
                    {tutor}
                  </option>
                ))}
                <option value="__custom__">+ Enter New Tutor Name...</option>
              </select>

              {selectedTutorOption === '__custom__' && (
                <input
                  type="text"
                  required
                  value={customTutorName}
                  onChange={(e) => setCustomTutorName(e.target.value)}
                  placeholder="e.g. Dr. Manisha Mehta"
                  className="mt-2 min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Student Tab Name
              </label>
              <input
                type="text"
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              {existingOtherTutors.length > 0 && (
                <p className="text-[11px] text-indigo-600 dark:text-indigo-400">
                  Already assigned to: {existingOtherTutors.join(', ')} (hours will aggregate automatically).
                </p>
              )}
            </div>
          </div>

          {/* Renewal Hours & Date */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Purchased / Renewal Hours
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                required
                value={renewalHours}
                onChange={(e) => setRenewalHours(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Date of Renewal (DD/MM/YY)
              </label>
              <input
                type="text"
                value={dateOfRenewal}
                onChange={(e) => setDateOfRenewal(e.target.value)}
                placeholder="15/11/26"
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Optional First Session */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              Optional First Session Entry
            </span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={firstSessionDate}
                onChange={(e) => setFirstSessionDate(e.target.value)}
                placeholder="Date (e.g. 15/11/26)"
                className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <input
                type="number"
                min="0"
                step="0.5"
                value={firstSessionDuration}
                onChange={(e) => setFirstSessionDuration(e.target.value)}
                placeholder="Duration (hrs)"
                className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={firstSessionFeedback}
                onChange={(e) => setFirstSessionFeedback(e.target.value)}
                placeholder="Tutor feedback"
                className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Standard Google Sheet Tab Format Preview */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <TableProperties className="h-4 w-4 text-indigo-500" />
                <span>
                  Sheet Tab Preview: &ldquo;{studentName.trim() || 'Student Name'}&rdquo; in{' '}
                  {resolvedTutorName || 'Tutor'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopySheetTemplate}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {copiedTemplate ? (
                  <Check className="h-3 w-3 text-emerald-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>{copiedTemplate ? 'Copied Tab Format' : 'Copy Tab Format'}</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white text-[11px] dark:border-slate-700 dark:bg-slate-900">
              <table className="w-full text-left whitespace-nowrap">
                <thead className="bg-blue-50/80 text-slate-700 font-semibold dark:bg-slate-800 dark:text-slate-300">
                  <tr>
                    <th className="px-2 py-1.5 border-r border-slate-200 dark:border-slate-700">Date (DD/MM/YY)</th>
                    <th className="px-2 py-1.5 border-r border-slate-200 dark:border-slate-700">Duration</th>
                    <th className="px-2 py-1.5 border-r border-slate-200 dark:border-slate-700">Tutor&apos;s Feedback</th>
                    <th className="px-2 py-1.5 border-r border-slate-200 dark:border-slate-700">Date of renewal</th>
                    <th className="px-2 py-1.5 border-r border-slate-200 dark:border-slate-700">Number Hours</th>
                    <th className="px-2 py-1.5 border-r border-slate-200 dark:border-slate-700">Data</th>
                    <th className="px-2 py-1.5">Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-slate-800">
                  <tr>
                    <td className="px-2 py-1 border-r border-slate-100 dark:border-slate-800">
                      {firstSessionDate || '—'}
                    </td>
                    <td className="px-2 py-1 border-r border-slate-100 dark:border-slate-800">
                      {firstSessionDate ? numericCompleted : '—'}
                    </td>
                    <td className="px-2 py-1 border-r border-slate-100 dark:border-slate-800">
                      {firstSessionFeedback || '—'}
                    </td>
                    <td className="px-2 py-1 border-r border-slate-100 dark:border-slate-800">
                      {dateOfRenewal || '—'}
                    </td>
                    <td className="px-2 py-1 border-r border-slate-100 dark:border-slate-800">
                      {numericRenewal}
                    </td>
                    <td className="px-2 py-1 border-r border-slate-100 font-medium dark:border-slate-800">
                      Total hours completed =
                    </td>
                    <td className="px-2 py-1 font-bold">{numericCompleted}</td>
                  </tr>
                  <tr>
                    <td colSpan={5} className="border-r border-slate-100 dark:border-slate-800" />
                    <td className="px-2 py-1 border-r border-slate-100 font-medium dark:border-slate-800">
                      Total hours renew =
                    </td>
                    <td className="px-2 py-1 font-bold">{numericRenewal}</td>
                  </tr>
                  <tr>
                    <td colSpan={5} className="border-r border-slate-100 dark:border-slate-800" />
                    <td className="px-2 py-1 border-r border-slate-100 font-medium dark:border-slate-800">
                      Hours remaning =
                    </td>
                    <td className="px-2 py-1 font-bold text-indigo-600 dark:text-indigo-400">
                      {numericRemaining}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              Google Sheets write access is currently disabled, so adding a student updates your live dashboard immediately and lets you copy the exact formatted template above to paste into the tutor&apos;s spreadsheet tab.
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isRedLined}
              onChange={(e) => setIsRedLined(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
            />
            <span>Mark as Red-Lined (Inactive)</span>
          </label>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:min-h-[38px] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700 sm:min-h-[38px]"
            >
              Add Student Live
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
