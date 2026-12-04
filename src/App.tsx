/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  GraduationCap,
  Users,
  Layers,
  ShieldCheck,
  CalendarClock,
  UserPlus,
} from 'lucide-react';
import { TutoringProvider, useTutoring } from './context/TutoringContext';
import { Header } from './components/Header';
import { GlobalDateFilterBar } from './components/GlobalDateFilterBar';
import { KpiCards } from './components/KpiCards';
import { TutorWiseView } from './components/TutorWiseView';
import { StudentWiseView } from './components/StudentWiseView';
import { RosterView } from './components/RosterView';
import { InactiveTenDaysView } from './components/InactiveTenDaysView';
import { DriveConfigModal } from './components/DriveConfigModal';
import { AddStudentModal } from './components/AddStudentModal';

type DashboardTab = 'tutorwise' | 'studentwise' | 'roster' | 'overtendays';

function DashboardContent() {
  const { data } = useTutoring();
  const [activeTab, setActiveTab] = useState<DashboardTab>('tutorwise');
  const [isDriveModalOpen, setIsDriveModalOpen] = useState(false);
  const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100 flex flex-col justify-between">
      <div>
        {/* Main Header with AT Logo, Live Blinking Dot, Add Student, Theme Toggle & Drive Auth */}
        <Header
          onOpenDriveModal={() => setIsDriveModalOpen(true)}
          onOpenAddStudentModal={() => setIsAddStudentModalOpen(true)}
        />

        <main className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6 space-y-5 sm:space-y-6">
          {/* Global Date-Wise Filter for Whole Dashboard Data */}
          <GlobalDateFilterBar />

          {/* Executive Hours, Renewal & 10+ Days Gap KPIs */}
          <KpiCards
            onOpenOverTenDays={() => setActiveTab('overtendays')}
            isOverTenDaysActive={activeTab === 'overtendays'}
          />

          {/* Responsive Tab Navigation Bar */}
          <div className="flex flex-col gap-2 border-b border-slate-200 pb-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div className="flex items-center gap-2 overflow-x-auto py-0.5">
              {/* Tutor-wise filter button */}
              <button
                type="button"
                onClick={() => setActiveTab('tutorwise')}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:min-h-[38px] ${
                  activeTab === 'tutorwise'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <GraduationCap className="h-4 w-4 shrink-0" />
                <span>Tutor-Wise</span>
                <span className="tabular-nums opacity-80">({data.tutorProfiles.length})</span>
              </button>

              {/* Student-wise filter button */}
              <button
                type="button"
                onClick={() => setActiveTab('studentwise')}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:min-h-[38px] ${
                  activeTab === 'studentwise'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Users className="h-4 w-4 shrink-0" />
                <span>Student-Wise</span>
                <span className="tabular-nums opacity-80">({data.aggregatedStudents.length})</span>
              </button>

              {/* Who Works With Whom */}
              <button
                type="button"
                onClick={() => setActiveTab('roster')}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:min-h-[38px] ${
                  activeTab === 'roster'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Layers className="h-4 w-4 shrink-0" />
                <span>Who Works With Whom</span>
                <span className="tabular-nums opacity-80">({data.tutorStudentPairs.length})</span>
              </button>

              {/* 10+ Days Without Session Separate Follow-Up List */}
              <button
                type="button"
                onClick={() => setActiveTab('overtendays')}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:min-h-[38px] ${
                  activeTab === 'overtendays'
                    ? 'bg-rose-600 text-white shadow-2xs'
                    : 'bg-white text-rose-700 border border-rose-200 hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950/40'
                }`}
              >
                <CalendarClock className="h-4 w-4 shrink-0" />
                <span>10+ Days Follow-Up</span>
                <span className="tabular-nums font-bold">({data.overTenDaysInactiveCount})</span>
              </button>
            </div>

            {/* Quick Add Student action on tablet/laptop bar */}
            <button
              type="button"
              onClick={() => setIsAddStudentModalOpen(true)}
              className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 whitespace-nowrap shrink-0 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
            >
              <UserPlus className="h-3.5 w-3.5 shrink-0" />
              <span>Add Student</span>
            </button>
          </div>

          {/* Active Tab View */}
          {activeTab === 'tutorwise' && <TutorWiseView />}
          {activeTab === 'studentwise' && <StudentWiseView />}
          {activeTab === 'roster' && <RosterView />}
          {activeTab === 'overtendays' && <InactiveTenDaysView />}
        </main>
      </div>

      {/* Footer */}
      <footer className="mt-10 border-t border-slate-200 bg-white py-5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
            <span>
              AddedTutoring · Student &amp; Tutor Hours Tracker
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setIsAddStudentModalOpen(true)}
              className="font-medium hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              Add Student
            </button>
            <button
              type="button"
              onClick={() => setIsDriveModalOpen(true)}
              className="font-medium hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              Configure Drive Folder
            </button>
          </div>
        </div>
      </footer>

      {/* Drive Folder Modal */}
      <DriveConfigModal
        isOpen={isDriveModalOpen}
        onClose={() => setIsDriveModalOpen(false)}
      />

      {/* Add Student Modal */}
      <AddStudentModal
        isOpen={isAddStudentModalOpen}
        onClose={() => setIsAddStudentModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <TutoringProvider>
      <DashboardContent />
    </TutoringProvider>
  );
}
