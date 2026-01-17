"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase/client";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const PERIODS = ["morning", "afternoon"] as const;

type Person = {
  id: string;
  name: string;
  type: "main" | "substitute";
};

type Trip = {
  id: string;
  date: string;
  period: (typeof PERIODS)[number];
  person_id: string | null;
};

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

function formatDate(year: number, month: number, day: number) {
  const mm = String(month + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

function getMonthRange(year: number, month: number) {
  const lastDay = new Date(year, month + 1, 0).getDate();
  return {
    start: formatDate(year, month, 1),
    end: formatDate(year, month, lastDay),
  };
}

function isWeekend(year: number, month: number, day: number) {
  const dayIndex = new Date(year, month, day).getDay();
  return dayIndex === 0 || dayIndex === 6;
}

function isSummerBreak(month: number, day: number) {
  const isJuly = month === 6;
  const isAugust = month === 7;
  if (isJuly) {
    return day >= 1;
  }
  if (isAugust) {
    return day <= 31;
  }
  return false;
}

export default function Home() {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [people, setPeople] = useState<Person[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [closureDays, setClosureDays] = useState<Set<string>>(new Set());
  const [isLoadingTrips, setIsLoadingTrips] = useState(false);
  const [isLoadingPeople, setIsLoadingPeople] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [substituteName, setSubstituteName] = useState("");
  const hasPeople = people.length > 0;

  const monthLabel = useMemo(
    () => getMonthLabel(currentYear, currentMonth),
    [currentYear, currentMonth]
  );
  const cells = useMemo(
    () => buildMonthCells(currentYear, currentMonth),
    [currentYear, currentMonth]
  );
  const tripMap = useMemo(() => {
    const map = new Map<string, Trip>();
    trips.forEach((trip) => {
      map.set(`${trip.date}-${trip.period}`, trip);
    });
    return map;
  }, [trips]);

  useEffect(() => {
    async function loadPeople() {
      setIsLoadingPeople(true);
      const { data, error } = await supabase
        .from("person")
        .select("id, name, type")
        .order("type", { ascending: true })
        .order("name", { ascending: true });
      if (error) {
        setError("Failed to load people.");
      } else {
        setPeople(data ?? []);
      }
      setIsLoadingPeople(false);
    }

    loadPeople();
  }, []);

  useEffect(() => {
    async function loadTrips() {
      setIsLoadingTrips(true);
      setError(null);
      const { start, end } = getMonthRange(currentYear, currentMonth);
      const { data, error } = await supabase
        .from("trip")
        .select("id, date, period, person_id")
        .gte("date", start)
        .lte("date", end);
      if (error) {
        setError("Failed to load trips.");
      } else {
        setTrips((data ?? []) as Trip[]);
      }
      setIsLoadingTrips(false);
    }

    loadTrips();
  }, [currentYear, currentMonth]);

  useEffect(() => {
    async function loadClosures() {
      setError(null);
      const { start, end } = getMonthRange(currentYear, currentMonth);
      const { data, error } = await supabase
        .from("closure_day")
        .select("date")
        .gte("date", start)
        .lte("date", end);
      if (error) {
        setError("Failed to load closed days.");
        return;
      }
      const dates = new Set((data ?? []).map((item) => item.date as string));
      setClosureDays(dates);
    }

    loadClosures();
  }, [currentYear, currentMonth]);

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

  async function handleAssign(
    date: string,
    period: Trip["period"],
    personId: string
  ) {
    setSavingKey(`${date}-${period}`);
    setError(null);
    const { data, error } = await supabase
      .from("trip")
      .upsert(
        {
          date,
          period,
          person_id: personId ? personId : null,
        },
        { onConflict: "date,period" }
      )
      .select("id, date, period, person_id")
      .single();
    if (error) {
      setError("Failed to save assignment.");
    } else if (data) {
      setTrips((prev) => {
        const filtered = prev.filter(
          (trip) => !(trip.date === date && trip.period === period)
        );
        return [...filtered, data as Trip];
      });
    }
    setSavingKey(null);
  }

  async function handleAddSubstitute(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = substituteName.trim();
    if (!name) {
      return;
    }
    setError(null);
    const { error } = await supabase
      .from("person")
      .insert({ name, type: "substitute" });
    if (error) {
      setError("Failed to add substitute.");
      return;
    }
    setSubstituteName("");
    const { data } = await supabase
      .from("person")
      .select("id, name, type")
      .order("type", { ascending: true })
      .order("name", { ascending: true });
    setPeople(data ?? []);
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

      <div className="mt-4 flex flex-col gap-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <form
          className="flex w-full max-w-sm items-center gap-2"
          onSubmit={handleAddSubstitute}
        >
          <input
            className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-800"
            type="text"
            placeholder="Add substitute"
            value={substituteName}
            onChange={(event) => setSubstituteName(event.target.value)}
          />
          <button
            className="rounded-md border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
            type="submit"
            disabled={!substituteName.trim()}
          >
            Add
          </button>
        </form>
        <div className="text-xs text-slate-500">
          {isLoadingPeople ? "Loading people..." : `${people.length} people`}
        </div>
      </div>
      {!hasPeople && !isLoadingPeople && (
        <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
          No people found yet. Add substitutes here or seed the main teachers.
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}
      {isLoadingTrips && (
        <div className="mt-4 text-sm text-slate-500">Loading trips...</div>
      )}

      <div className="mt-6 overflow-x-auto">
        <div className="min-w-[560px] sm:min-w-0">
          <div className="grid grid-cols-7 gap-2 text-xs font-semibold text-slate-500">
            {WEEKDAYS.map((day) => (
              <div key={day} className="text-center">
                {day}
              </div>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-7 gap-2">
            {cells.map((day, index) => (
              (() => {
                const date = day
                  ? formatDate(currentYear, currentMonth, day)
                  : "";
                const isClosed = day
                  ? isWeekend(currentYear, currentMonth, day) ||
                    isSummerBreak(currentMonth, day) ||
                    closureDays.has(date)
                  : false;
                return (
                  <div
                    key={`${day ?? "empty"}-${index}`}
                    className={`min-h-20 rounded-lg border p-2 text-sm sm:min-h-24 ${
                      isClosed
                        ? "border-slate-200 bg-slate-200 text-slate-400"
                        : "border-slate-200 bg-slate-50 text-slate-700"
                    }`}
                  >
                    {day && (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{day}</span>
                          {isClosed && (
                            <span className="text-[10px] font-semibold uppercase text-slate-400">
                              Closed
                            </span>
                          )}
                        </div>
                        <div className="mt-2 flex flex-col gap-2 text-[11px] text-slate-500">
                          {PERIODS.map((period) => {
                            const key = `${date}-${period}`;
                            const trip = tripMap.get(key);
                            return (
                              <label key={period} className="flex flex-col gap-1">
                                <span className="text-[10px] uppercase tracking-wide text-slate-400">
                                  {period}
                                </span>
                                <select
                                  className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 disabled:bg-slate-100 disabled:text-slate-400"
                                  value={trip?.person_id ?? ""}
                                  onChange={(event) =>
                                    handleAssign(date, period, event.target.value)
                                  }
                                  disabled={
                                    savingKey === key || isClosed || !hasPeople
                                  }
                                >
                                  <option value="">Unassigned</option>
                                  {people.map((person) => (
                                    <option key={person.id} value={person.id}>
                                      {person.name}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                );
              })()
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
