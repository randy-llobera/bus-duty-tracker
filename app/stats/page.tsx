"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase/client";

type Person = {
  id: string;
  name: string;
  type: "main" | "substitute";
};

type Trip = {
  id: string;
  person_id: string | null;
};

function formatMonthValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function getMonthRange(monthValue: string) {
  const [year, month] = monthValue.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const end = `${year}-${String(month).padStart(2, "0")}-${String(
    lastDay
  ).padStart(2, "0")}`;
  return { start, end };
}

export default function StatsPage() {
  const [monthValue, setMonthValue] = useState(
    formatMonthValue(new Date())
  );
  const [people, setPeople] = useState<Person[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadPeople() {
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
    }

    loadPeople();
  }, []);

  useEffect(() => {
    async function loadTrips() {
      setIsLoading(true);
      setError(null);
      const { start, end } = getMonthRange(monthValue);
      const { data, error } = await supabase
        .from("trip")
        .select("id, person_id")
        .gte("date", start)
        .lte("date", end);
      if (error) {
        setError("Failed to load trips.");
      } else {
        setTrips((data ?? []) as Trip[]);
      }
      setIsLoading(false);
    }

    loadTrips();
  }, [monthValue]);

  const counts = useMemo(() => {
    const base = new Map<string, number>();
    people.forEach((person) => base.set(person.id, 0));
    trips.forEach((trip) => {
      if (trip.person_id) {
        base.set(trip.person_id, (base.get(trip.person_id) ?? 0) + 1);
      }
    });
    return base;
  }, [people, trips]);

  const teacherA = people.find((person) => person.name === "Teacher A");
  const teacherB = people.find((person) => person.name === "Teacher B");
  const diff =
    teacherA && teacherB
      ? (counts.get(teacherA.id) ?? 0) - (counts.get(teacherB.id) ?? 0)
      : null;

  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white/90 p-6 shadow-sm backdrop-blur sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
        Stats
      </p>
      <h1 className="mt-2 text-3xl font-semibold text-slate-900 sm:text-4xl">
        Monthly breakdown
      </h1>
      <p className="mt-3 text-sm text-slate-600">
        Monthly trip counts per person.
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
          Month
          <input
            className="w-full max-w-xs rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
            type="month"
            value={monthValue}
            onChange={(event) => setMonthValue(event.target.value)}
          />
        </label>
        <div className="text-sm text-slate-500">
          {isLoading ? "Loading trips..." : `${trips.length} trips`}
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      {!error && people.length === 0 && (
        <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
          No people found yet. Seed Teacher A/B to see stats.
        </div>
      )}

      {!error && people.length > 0 && trips.length === 0 && !isLoading && (
        <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
          No trips recorded for this month yet.
        </div>
      )}

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[360px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-[0.2em] text-slate-500">
              <th className="py-2 pr-2">Person</th>
              <th className="py-2 pr-2">Type</th>
              <th className="py-2 text-right">Trips</th>
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id} className="border-b border-slate-100">
                <td className="py-3 pr-2 text-slate-700">{person.name}</td>
                <td className="py-3 pr-2 text-slate-500">{person.type}</td>
                <td className="py-3 text-right text-slate-700">
                  {counts.get(person.id) ?? 0}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 text-sm text-slate-600">
        Difference (Teacher A vs Teacher B):{" "}
        <span className="font-semibold text-slate-800">
          {diff === null ? "N/A" : diff}
        </span>
      </div>
    </section>
  );
}
