"use client";

import { useMemo, useState } from "react";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getMonthLabel(year: number, month: number) {
  return new Date(year, month, 1).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function buildMonthCells(year: number, month: number) {
  const firstOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const mondayIndex = (firstOfMonth.getDay() + 6) % 7;
  const leading = mondayIndex;
  const totalUsed = leading + daysInMonth;
  const trailing = (7 - (totalUsed % 7)) % 7;

  return [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ...Array.from({ length: trailing }, () => null),
  ];
}

export default function Home() {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());

  const monthLabel = useMemo(
    () => getMonthLabel(currentYear, currentMonth),
    [currentYear, currentMonth]
  );
  const cells = useMemo(
    () => buildMonthCells(currentYear, currentMonth),
    [currentYear, currentMonth]
  );

  function goToPreviousMonth() {
    const prev = new Date(currentYear, currentMonth - 1, 1);
    setCurrentYear(prev.getFullYear());
    setCurrentMonth(prev.getMonth());
  }

  function goToNextMonth() {
    const next = new Date(currentYear, currentMonth + 1, 1);
    setCurrentYear(next.getFullYear());
    setCurrentMonth(next.getMonth());
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Calendar</h1>
          <p className="mt-1 text-sm text-slate-600">{monthLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="rounded-md border border-slate-200 px-3 py-1 text-sm font-medium text-slate-700 hover:border-slate-300 hover:text-slate-900"
            type="button"
            onClick={goToPreviousMonth}
          >
            Prev
          </button>
          <button
            className="rounded-md border border-slate-200 px-3 py-1 text-sm font-medium text-slate-700 hover:border-slate-300 hover:text-slate-900"
            type="button"
            onClick={goToNextMonth}
          >
            Next
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-7 gap-2 text-xs font-semibold text-slate-500">
        {WEEKDAYS.map((day) => (
          <div key={day} className="text-center">
            {day}
          </div>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-7 gap-2">
        {cells.map((day, index) => (
          <div
            key={`${day ?? "empty"}-${index}`}
            className="min-h-24 rounded-lg border border-slate-200 bg-slate-50 p-2 text-sm text-slate-700"
          >
            {day && (
              <div className="flex h-full flex-col gap-2">
                <span className="text-sm font-medium">{day}</span>
                <div className="flex flex-col gap-1 text-[11px] text-slate-500">
                  <div className="rounded border border-slate-200 bg-white px-2 py-1">
                    Morning
                  </div>
                  <div className="rounded border border-slate-200 bg-white px-2 py-1">
                    Afternoon
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
