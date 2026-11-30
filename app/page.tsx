'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const PERIODS = ['morning', 'afternoon'] as const;
const PERSON_STYLES = ['border-rose-200 bg-rose-100 text-rose-800', 'border-sky-200 bg-sky-100 text-sky-800', 'border-amber-200 bg-amber-100 text-amber-800', 'border-emerald-200 bg-emerald-100 text-emerald-800', 'border-violet-200 bg-violet-100 text-violet-800', 'border-teal-200 bg-teal-100 text-teal-800'];

type Person = { id: string; name: string; type: 'main' | 'substitute' };
type Period = (typeof PERIODS)[number];
type Trip = { id: string; date: string; period: Period; person_id: string | null };

function formatDate(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function monthRange(year: number, month: number) {
  return { start: formatDate(year, month, 1), end: formatDate(year, month, new Date(year, month + 1, 0).getDate()) };
}

function monthCells(year: number, month: number) {
  const leading = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const used = leading + days;
  return [...Array.from({ length: leading }, () => null), ...Array.from({ length: days }, (_, index) => index + 1), ...Array.from({ length: (7 - (used % 7)) % 7 }, () => null)];
}

function isWeekend(year: number, month: number, day: number) {
  const weekday = new Date(year, month, day).getDay();
  return weekday === 0 || weekday === 6;
}

function dateLabel(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

function firstInitial(name: string) { return name.trim().charAt(0).toUpperCase(); }

export default function Home() {
  const today = useMemo(() => new Date(), []);
  const todayValue = formatDate(today.getFullYear(), today.getMonth(), today.getDate());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(todayValue);
  const [activePeriod, setActivePeriod] = useState<Period | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [closureDays, setClosureDays] = useState<Set<string>>(new Set());
  const [isLoadingPeople, setIsLoadingPeople] = useState(true);
  const [isLoadingTrips, setIsLoadingTrips] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const label = useMemo(() => new Date(currentYear, currentMonth, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), [currentYear, currentMonth]);
  const cells = useMemo(() => monthCells(currentYear, currentMonth), [currentYear, currentMonth]);
  const tripsBySlot = useMemo(() => new Map(trips.map((trip) => [`${trip.date}-${trip.period}`, trip])), [trips]);
  const peopleById = useMemo(() => new Map(people.map((person) => [person.id, person])), [people]);
  const stylesById = useMemo(() => new Map(people.map((person, index) => [person.id, PERSON_STYLES[index % PERSON_STYLES.length]])), [people]);
  const mainTeachers = people.filter((person) => person.type === 'main');
  const substitutes = people.filter((person) => person.type === 'substitute');

  function isClosedDate(date: string) {
    const [year, month, day] = date.split('-').map(Number);
    return isWeekend(year, month - 1, day) || month === 7 || month === 8 || closureDays.has(date);
  }

  const selectedIsClosed = selectedDate ? isClosedDate(selectedDate) : true;

  useEffect(() => {
    async function loadPeople() {
      const { data, error: loadError } = await supabase.from('person').select('id, name, type').order('type').order('name');
      if (loadError) setError('Failed to load people.');
      else setPeople((data ?? []) as Person[]);
      setIsLoadingPeople(false);
    }
    loadPeople();
  }, []);

  useEffect(() => {
    async function loadMonth() {
      setIsLoadingTrips(true);
      setError(null);
      const { start, end } = monthRange(currentYear, currentMonth);
      const [tripsResult, closuresResult] = await Promise.all([
        supabase.from('trip').select('id, date, period, person_id').gte('date', start).lte('date', end),
        supabase.from('closure_day').select('date').gte('date', start).lte('date', end),
      ]);
      if (tripsResult.error) setError('Failed to load assignments.');
      else setTrips((tripsResult.data ?? []) as Trip[]);
      if (closuresResult.error) setError('Failed to load closed days.');
      else setClosureDays(new Set((closuresResult.data ?? []).map((item) => item.date as string)));
      setIsLoadingTrips(false);
    }
    loadMonth();
  }, [currentYear, currentMonth]);

  function changeMonth(offset: number) {
    const next = new Date(currentYear, currentMonth + offset, 1);
    setCurrentYear(next.getFullYear());
    setCurrentMonth(next.getMonth());
    setSelectedDate(null);
    setActivePeriod(null);
  }

  function goToToday() {
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
    setSelectedDate(todayValue);
    setActivePeriod(null);
  }

  async function assign(period: Period, personId: string) {
    if (!selectedDate || selectedIsClosed) return;
    const key = `${selectedDate}-${period}`;
    setSavingKey(key);
    setError(null);
    const { data, error: saveError } = await supabase.from('trip').upsert({ date: selectedDate, period, person_id: personId || null }, { onConflict: 'date,period' }).select('id, date, period, person_id').single();
    if (saveError) setError('Failed to save assignment.');
    else if (data) setTrips((previous) => [...previous.filter((trip) => !(trip.date === selectedDate && trip.period === period)), data as Trip]);
    setSavingKey(null);
    setActivePeriod(null);
  }

  function renderBadge(date: string, period: Period) {
    const personId = tripsBySlot.get(`${date}-${period}`)?.person_id;
    const person = personId ? peopleById.get(personId) : null;
    return <span aria-label={`${period}: ${person?.name ?? 'Unassigned'}`} className={`flex h-4 w-7 items-center justify-center rounded-md text-[10px] font-bold leading-none ${person ? stylesById.get(person.id) : 'border border-dashed border-slate-300 bg-slate-50 text-slate-300'}`}>{person ? firstInitial(person.name) : '·'}</span>;
  }

  return <section className='rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5'>
    <div className='flex items-center justify-between gap-2'>
      <button aria-label='Previous month' className='grid h-11 w-11 shrink-0 place-items-center rounded-full border border-slate-200 text-xl text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500' type='button' onClick={() => changeMonth(-1)}>‹</button>
      <h1 className='min-w-0 flex-1 text-center text-lg font-semibold text-slate-900'>{label}</h1>
      <button aria-label='Next month' className='grid h-11 w-11 shrink-0 place-items-center rounded-full border border-slate-200 text-xl text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500' type='button' onClick={() => changeMonth(1)}>›</button>
    </div>
    <button className='mt-2 min-h-11 w-full rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500' type='button' onClick={goToToday}>Today</button>
    {error && <p role='alert' className='mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700'>{error}</p>}
    <div aria-live='polite' className='mt-3 min-h-5 text-center text-xs text-slate-500'>{isLoadingTrips ? 'Loading assignments…' : isLoadingPeople ? 'Loading people…' : ''}</div>
    <div className='mt-2 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wide text-slate-500'>{WEEKDAYS.map((day) => <div key={day}>{day}</div>)}</div>
    <div className='mt-1 grid grid-cols-7 gap-1'>
      {cells.map((day, index) => {
        if (!day) return <div aria-hidden='true' key={`empty-${index}`} className='h-16' />;
        const date = formatDate(currentYear, currentMonth, day);
        const closed = isClosedDate(date);
        const selected = selectedDate === date;
        const current = todayValue === date;
        return <button key={date} aria-label={`${dateLabel(date)}${closed ? ', closed' : ''}`} aria-pressed={selected} disabled={closed} type='button' onClick={() => { setSelectedDate(date); setActivePeriod(null); }} className={`flex h-16 min-w-0 flex-col items-start rounded-lg p-1 text-left transition focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${closed ? 'cursor-not-allowed bg-slate-50 text-slate-400' : selected ? 'bg-transparent ring-2 ring-sky-500' : 'bg-white hover:bg-slate-50'} ${current && !selected ? 'ring-1 ring-sky-400' : ''}`}><span className={`grid h-4 w-4 place-items-center rounded-full text-[10px] font-semibold ${current ? 'bg-sky-600 text-white' : ''}`}>{day}</span>{!closed && <span className='mt-0.5 flex w-full flex-col items-center gap-0.5'>{renderBadge(date, 'morning')}{renderBadge(date, 'afternoon')}</span>}</button>;
      })}
    </div>
    <div className='mt-4 min-h-28'>
      {selectedDate && !selectedIsClosed ? <section aria-labelledby='selected-day-title' className='rounded-xl border border-slate-200 bg-slate-50 p-3'><h2 id='selected-day-title' className='text-sm font-semibold text-slate-900'>{dateLabel(selectedDate)}</h2><div className='mt-3 grid gap-2'>{PERIODS.map((period) => {
        const trip = tripsBySlot.get(`${selectedDate}-${period}`);
        const person = trip?.person_id ? peopleById.get(trip.person_id) : null;
        const key = `${selectedDate}-${period}`;
        return <div key={period}><button aria-expanded={activePeriod === period} className='flex min-h-12 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 text-left text-sm transition hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-60' type='button' disabled={savingKey === key || isLoadingPeople} onClick={() => setActivePeriod(activePeriod === period ? null : period)}><span className='font-semibold text-slate-800'>{period === 'morning' ? 'Morning' : 'Afternoon'}</span><span className={person ? `rounded-full px-2 py-1 text-xs font-semibold ${stylesById.get(person.id)}` : 'text-slate-500'}>{savingKey === key ? 'Saving…' : person?.name ?? 'Unassigned'}</span></button>
          {activePeriod === period && <div role='group' aria-label={`Choose ${period} assignment`} className='mt-2 rounded-xl border border-slate-200 bg-white p-2'><button className='min-h-11 w-full rounded-lg px-3 text-left text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500' type='button' onClick={() => assign(period, '')}>Unassigned</button>{mainTeachers.length > 0 && <p className='px-3 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-500'>Main teachers</p>}{mainTeachers.map((candidate) => <button key={candidate.id} className='min-h-11 w-full rounded-lg px-3 text-left text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500' type='button' onClick={() => assign(period, candidate.id)}>{candidate.name}</button>)}{substitutes.length > 0 && <p className='px-3 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-500'>Substitutes</p>}{substitutes.map((candidate) => <button key={candidate.id} className='min-h-11 w-full rounded-lg px-3 text-left text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500' type='button' onClick={() => assign(period, candidate.id)}>{candidate.name}</button>)}</div>}</div>;
      })}</div></section> : <p className='rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-sm text-slate-500'>{selectedDate ? 'Closed days cannot be edited.' : 'Choose an open weekday to edit its assignments.'}</p>}
    </div>
  </section>;
}
