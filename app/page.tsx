"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase/client";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const PERIODS = ["morning", "afternoon"] as const;
const PERSON_STYLES = [
  {
    base: "border-rose-200 bg-rose-50 text-rose-800 focus-visible:ring-rose-300/70",
    text: "text-rose-800",
  },
  {
    base: "border-sky-200 bg-sky-50 text-sky-800 focus-visible:ring-sky-300/70",
    text: "text-sky-800",
  },
  {
    base: "border-amber-200 bg-amber-50 text-amber-800 focus-visible:ring-amber-300/70",
    text: "text-amber-800",
  },
  {
    base: "border-emerald-200 bg-emerald-50 text-emerald-800 focus-visible:ring-emerald-300/70",
    text: "text-emerald-800",
  },
  {
    base: "border-teal-200 bg-teal-50 text-teal-800 focus-visible:ring-teal-300/70",
    text: "text-teal-800",
  },
  {
    base: "border-lime-200 bg-lime-50 text-lime-800 focus-visible:ring-lime-300/70",
    text: "text-lime-800",
  },
];
const DEFAULT_STYLE = {
  base: "border-slate-200 bg-white text-slate-700 focus-visible:ring-slate-300/70",
  text: "text-slate-700",
};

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

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) {
    return "";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Home() {
  const today = useMemo(() => new Date(), []);
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentWeekIndex, setCurrentWeekIndex] = useState(0);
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
  const personStyles = useMemo(() => {
    const map = new Map<string, typeof PERSON_STYLES[number]>();
    people.forEach((person, index) => {
      map.set(
        person.id,
        PERSON_STYLES[index % PERSON_STYLES.length]
      );
    });
    return map;
  }, [people]);
  const peopleById = useMemo(() => {
    const map = new Map<string, Person>();
    people.forEach((person) => {
      map.set(person.id, person);
    });
    return map;
  }, [people]);
  const weeks = useMemo(() => {
    const result: Array<Array<number | null>> = [];
    for (let i = 0; i < cells.length; i += 7) {
      result.push(cells.slice(i, i + 7));
    }
    return result;
  }, [cells]);

  useEffect(() => {
    let nextIndex = 0;
    const isCurrentMonth =
      currentYear === today.getFullYear() &&
      currentMonth === today.getMonth();
    if (isCurrentMonth) {
      const dayIndex = cells.findIndex((value) => value === today.getDate());
      if (dayIndex >= 0) {
        nextIndex = Math.floor(dayIndex / 7);
      }
    }
    setCurrentWeekIndex(Math.min(nextIndex, Math.max(weeks.length - 1, 0)));
  }, [cells, currentMonth, currentYear, today, weeks.length]);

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

  function goToPreviousWeek() {
    setCurrentWeekIndex((prev) => Math.max(prev - 1, 0));
  }

  function goToNextWeek() {
    setCurrentWeekIndex((prev) => Math.min(prev + 1, weeks.length - 1));
  }

  function renderDayCell(day: number | null, index: number, keyPrefix: string) {
    const date = day ? formatDate(currentYear, currentMonth, day) : "";
    const isClosed = day
      ? isWeekend(currentYear, currentMonth, day) ||
        isSummerBreak(currentMonth, day) ||
        closureDays.has(date)
      : false;
    return (
      <div
        key={`${keyPrefix}-${day ?? "empty"}-${index}`}
        className={`min-h-[9rem] min-w-0 overflow-hidden rounded-2xl border p-3 text-sm sm:min-h-[10rem] lg:min-h-[11rem] ${
          isClosed
            ? "border-slate-200/80 bg-slate-100 text-slate-400"
            : "border-slate-200/70 bg-white text-slate-700 shadow-sm"
        }`}
      >
        {day && (
          <>
            <div className="flex items-center justify-between">
              <span
                className={`text-base font-semibold ${
                  isClosed ? "text-slate-400" : "text-slate-800"
                }`}
              >
                {day}
              </span>
            </div>
            {!isClosed && (
              <div className="mt-3 flex flex-col gap-3 text-[11px] text-slate-500">
                {PERIODS.map((period) => {
                  const key = `${date}-${period}`;
                  const trip = tripMap.get(key);
                  const selectedPerson = trip?.person_id
                    ? peopleById.get(trip.person_id) ?? null
                    : null;
                  const style = trip?.person_id
                    ? personStyles.get(trip.person_id) ?? DEFAULT_STYLE
                    : DEFAULT_STYLE;
                  const initials = selectedPerson
                    ? getInitials(selectedPerson.name)
                    : "--";
                  return (
                    <label
                      key={period}
                      className="flex min-w-0 flex-col gap-1"
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        {period}
                      </span>
                      <div className="relative">
                        <select
                          className={`w-full max-w-full cursor-pointer truncate rounded-full border px-3 py-2 text-xs font-medium shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none sm:text-sm text-transparent sm:text-current ${style.base}`}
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
                        <span
                          className={`pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-semibold ${style.text} sm:hidden`}
                        >
                          {initials}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white/90 p-6 shadow-sm backdrop-blur sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
            Calendar
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900 sm:text-4xl">
            {monthLabel}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
            type="button"
            onClick={goToPreviousMonth}
          >
            Prev
          </button>
          <button
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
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
            className="w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
            type="text"
            placeholder="Add substitute"
            value={substituteName}
            onChange={(event) => setSubstituteName(event.target.value)}
          />
          <button
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-50"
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

      <div className="mt-6 sm:mt-8 sm:overflow-x-auto">
        <div className="sm:hidden">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
            <span>Week {currentWeekIndex + 1}</span>
            <span>of {weeks.length}</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button
              className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-50"
              type="button"
              onClick={goToPreviousWeek}
              disabled={currentWeekIndex === 0}
            >
              Prev week
            </button>
            <button
              className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-50"
              type="button"
              onClick={goToNextWeek}
              disabled={currentWeekIndex >= weeks.length - 1}
            >
              Next week
            </button>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-3 text-[11px] font-semibold uppercase tracking-[0.25em] text-slate-500">
            {WEEKDAYS.map((day) => (
              <div key={day} className="text-center">
                {day}
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-7 gap-3">
            {(weeks[currentWeekIndex] ?? []).map((day, index) =>
              renderDayCell(day, index, "week")
            )}
          </div>
        </div>

        <div className="hidden min-w-[560px] sm:block">
          <div className="grid grid-cols-7 gap-3 text-[11px] font-semibold uppercase tracking-[0.25em] text-slate-500">
            {WEEKDAYS.map((day) => (
              <div key={day} className="text-center">
                {day}
              </div>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-7 gap-3 sm:mt-4 sm:gap-4">
            {cells.map((day, index) => renderDayCell(day, index, "month"))}
          </div>
        </div>
      </div>
    </section>
  );
}
