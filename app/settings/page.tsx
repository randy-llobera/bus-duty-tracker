'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

const DAYS = [
  { n: 1, l: 'Monday' },
  { n: 2, l: 'Tuesday' },
  { n: 3, l: 'Wednesday' },
  { n: 4, l: 'Thursday' },
  { n: 5, l: 'Friday' },
];
type Person = { id: string; name: string; type: 'main' | 'substitute' };
type Mode = 'fixed' | 'alternating';
type Rule = {
  id: string;
  weekday: number;
  mode: Mode;
  fixed_person_id: string | null;
  first_person_id: string | null;
  second_person_id: string | null;
  anchor_date: string | null;
  anchor_person_id: string | null;
};
type Draft = {
  mode: 'none' | Mode;
  fixed: string;
  first: string;
  second: string;
  anchor: string;
  anchorPerson: string;
};
const blank = (): Draft => ({
  mode: 'none',
  fixed: '',
  first: '',
  second: '',
  anchor: '',
  anchorPerson: '',
});
const validDate = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));
const d = (s: string) => new Date(s + 'T00:00:00Z');
const ds = (x: Date) => x.toISOString().slice(0, 10);
function SelectChevron() {
  return (
    <svg aria-hidden='true' className='pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600' viewBox='0 0 16 16' fill='none' stroke='currentColor' strokeLinecap='round' strokeLinejoin='round' strokeWidth='1.5'>
      <path d='m4 6 4 4 4-4' />
    </svg>
  );
}
function yearRange(y: string) {
  const m = /^(\d{4})-(\d{4})$/.exec(y);
  return m && Number(m[2]) === Number(m[1]) + 1
    ? { start: m[1] + '-09-01', end: m[2] + '-08-31' }
    : null;
}
function defaultYear() {
  const x = new Date();
  const y = x.getMonth() >= 8 ? x.getFullYear() : x.getFullYear() - 1;
  return String(y) + '-' + String(y + 1);
}
function openDay(x: Date, closed: Set<string>) {
  const day = x.getUTCDay(),
    month = x.getUTCMonth();
  return (
    day >= 1 && day <= 5 && month !== 6 && month !== 7 && !closed.has(ds(x))
  );
}
function draftsFor(rules: Rule[]) {
  const out = new Map<number, Draft>();
  DAYS.forEach(({ n }) => out.set(n, blank()));
  rules.forEach((r) =>
    out.set(r.weekday, {
      mode: r.mode,
      fixed: r.fixed_person_id ?? '',
      first: r.first_person_id ?? '',
      second: r.second_person_id ?? '',
      anchor: r.anchor_date ?? '',
      anchorPerson: r.anchor_person_id ?? '',
    }),
  );
  return out;
}

export default function SettingsPage() {
  const [year, setYear] = useState(defaultYear),
    [effective, setEffective] = useState(''),
    [people, setPeople] = useState<Person[]>([]),
    [rules, setRules] = useState<Rule[]>([]),
    [drafts, setDrafts] = useState<Map<number, Draft>>(() => draftsFor([])),
    [closed, setClosed] = useState<Set<string>>(new Set()),
    [file, setFile] = useState<File | null>(null),
    [message, setMessage] = useState(''),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(false),
    [saving, setSaving] = useState(false),
    [importing, setImporting] = useState(false);
  const [substituteName, setSubstituteName] = useState('');
  const [addingSubstitute, setAddingSubstitute] = useState(false);
  const range = useMemo(() => yearRange(year), [year]);
  const teachers = people.filter((p) => p.type === 'main');
  useEffect(() => {
    if (range) setEffective(range.start);
  }, [range]);
  useEffect(() => {
    let live = true;
    async function load() {
      if (!range) return;
      setLoading(true);
      setError('');
      const [p, r, c] = await Promise.all([
        supabase.from('person').select('id,name,type').order('name'),
        supabase
          .from('weekday_duty_rule')
          .select(
            'id,weekday,mode,fixed_person_id,first_person_id,second_person_id,anchor_date,anchor_person_id',
          )
          .eq('academic_year', year)
          .order('weekday'),
        supabase
          .from('closure_day')
          .select('date')
          .gte('date', range.start)
          .lte('date', range.end),
      ]);
      if (!live) return;
      if (p.error || r.error || c.error)
        setError(
          'Failed to load schedule. Run the weekday-duty migration in Supabase.',
        );
      else {
        const loaded = (r.data ?? []) as Rule[];
        setPeople((p.data ?? []) as Person[]);
        setRules(loaded);
        setDrafts(draftsFor(loaded));
        setClosed(new Set((c.data ?? []).map((x) => x.date as string)));
      }
      setLoading(false);
    }
    load();
    return () => {
      live = false;
    };
  }, [year, range]);
  function change(day: number, update: Partial<Draft>) {
    setDrafts((old) => {
      const next = new Map(old);
      next.set(day, { ...(next.get(day) ?? blank()), ...update });
      return next;
    });
  }
  function validate() {
    if (!range) return 'Use YYYY-YYYY for the academic year.';
    if (
      !validDate(effective) ||
      effective < range.start ||
      effective > range.end
    )
      return 'Choose an effective date within the academic year.';
    for (const { n, l } of DAYS) {
      const v = drafts.get(n) ?? blank();
      if (v.mode === 'fixed' && !v.fixed) return l + ' needs a teacher.';
      if (v.mode === 'alternating') {
        if (!v.first || !v.second || !v.anchor || !v.anchorPerson)
          return (
            l + ' needs both teachers, a start date, and the starting teacher.'
          );
        if (v.first === v.second) return l + ' needs two different teachers.';
        if (
          !validDate(v.anchor) ||
          v.anchor < range.start ||
          v.anchor > range.end
        )
          return l + ' start date is outside the academic year.';
        if (d(v.anchor).getUTCDay() !== n)
          return l + ' start date must be a ' + l.toLowerCase() + '.';
        if (!openDay(d(v.anchor), closed))
          return l + ' start date must be an open school day.';
        if (v.anchorPerson !== v.first && v.anchorPerson !== v.second)
          return l + ' starting teacher is invalid.';
      }
    }
    return '';
  }
  function trips() {
    if (!range)
      return [] as { date: string; period: string; person_id: string }[];
    const out: { date: string; period: string; person_id: string }[] = [];
    const end = d(range.end),
      from = d(effective);
    for (const { n } of DAYS) {
      const v = drafts.get(n) ?? blank();
      if (v.mode === 'none') continue;
      let person = v.mode === 'fixed' ? v.fixed : v.anchorPerson;
      let x = v.mode === 'fixed' ? d(range.start) : d(v.anchor);
      for (; x <= end; x = new Date(x.getTime() + 86400000)) {
        if (x.getUTCDay() !== n || !openDay(x, closed)) continue;
        if (x >= from) {
          const date = ds(x);
          out.push(
            { date, period: 'morning', person_id: person },
            { date, period: 'afternoon', person_id: person },
          );
        }
        if (v.mode === 'alternating')
          person = person === v.first ? v.second : v.first;
      }
    }
    return out;
  }
  async function confirm() {
    setMessage('');
    setError('');
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    if (!range) return;
    setSaving(true);
    const initial = rules.length === 0;
    const existingRuleDays = new Set(rules.map((r) => r.weekday));
    const active = DAYS.filter(
      ({ n }) => (drafts.get(n) ?? blank()).mode !== 'none',
    ).map(({ n }) => n);
    const removed = rules
      .map((r) => r.weekday)
      .filter((n) => !active.includes(n));
    if (removed.length) {
      const { error: e } = await supabase
        .from('weekday_duty_rule')
        .delete()
        .eq('academic_year', year)
        .in('weekday', removed);
      if (e) {
        setError('Failed to remove old rules.');
        setSaving(false);
        return;
      }
    }
    const rows = active.map((weekday) => {
      const v = drafts.get(weekday) ?? blank();
      return v.mode === 'fixed'
        ? {
            academic_year: year,
            weekday,
            mode: 'fixed',
            fixed_person_id: v.fixed,
            first_person_id: null,
            second_person_id: null,
            anchor_date: null,
            anchor_person_id: null,
          }
        : {
            academic_year: year,
            weekday,
            mode: 'alternating',
            fixed_person_id: null,
            first_person_id: v.first,
            second_person_id: v.second,
            anchor_date: v.anchor,
            anchor_person_id: v.anchorPerson,
          };
    });
    if (rows.length) {
      const { error: e } = await supabase
        .from('weekday_duty_rule')
        .upsert(rows, { onConflict: 'academic_year,weekday' });
      if (e) {
        setError('Failed to save rules. Only main teachers can be used.');
        setSaving(false);
        return;
      }
    }
    let entries = trips();
    if (entries.length) {
      const { data, error: e } = await supabase
        .from('trip')
        .select('date,period')
        .gte('date', range.start)
        .lte('date', range.end);
      if (e) {
        setError('Rules saved, but existing trips could not be checked.');
        setSaving(false);
        return;
      }
      const existing = new Set(
        (data ?? []).map((x) => x.date + '-' + x.period),
      );
      entries = entries.filter(
        (x) =>
          existingRuleDays.has(d(x.date).getUTCDay()) ||
          !existing.has(x.date + '-' + x.period),
      );
    }
    if (entries.length) {
      const { error: e } = await supabase
        .from('trip')
        .upsert(entries, { onConflict: 'date,period' });
      if (e) {
        setError('Rules saved, but trips could not be updated.');
        setSaving(false);
        return;
      }
    }
    const { data: refresh } = await supabase
      .from('weekday_duty_rule')
      .select(
        'id,weekday,mode,fixed_person_id,first_person_id,second_person_id,anchor_date,anchor_person_id',
      )
      .eq('academic_year', year)
      .order('weekday');
    const next = (refresh ?? []) as Rule[];
    setRules(next);
    setDrafts(draftsFor(next));
    setMessage(
      initial
        ? 'Confirmed schedule: ' + entries.length + ' empty trips added.'
        : 'Updated ' +
            entries.length +
            ' trip assignments from ' +
            effective +
            '.',
    );
    setSaving(false);
  }
  async function importDays(event: React.FormEvent) {
    event.preventDefault();
    setMessage('');
    setError('');
    if (!file) {
      setError('Select a closed-days file.');
      return;
    }
    const lines = (await file.text())
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean);
    const dates = [...new Set(lines.filter(validDate))];
    if (!dates.length) {
      setError('No valid dates found.');
      return;
    }
    setImporting(true);
    const { data, error: e } = await supabase
      .from('closure_day')
      .select('date')
      .eq('academic_year', year)
      .in('date', dates);
    if (e) {
      setError('Failed to check closed days.');
      setImporting(false);
      return;
    }
    const exists = new Set((data ?? []).map((x) => x.date as string));
    const rows = dates
      .filter((x) => !exists.has(x))
      .map((date) => ({ date, academic_year: year }));
    if (rows.length) {
      const { error: insert } = await supabase.from('closure_day').insert(rows);
      if (insert) {
        setError('Failed to import closed days.');
        setImporting(false);
        return;
      }
    }
    setClosed((x) => new Set([...x, ...dates]));
    setFile(null);
    setMessage('Imported ' + rows.length + ' day(s).');
    setImporting(false);
  }
  async function addSubstitute(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = substituteName.trim();
    if (!name) return;
    setError('');
    setMessage('');
    setAddingSubstitute(true);
    const { data, error: insertError } = await supabase
      .from('person')
      .insert({ name, type: 'substitute' })
      .select('id,name,type')
      .single();
    if (insertError) setError('Failed to add substitute.');
    else if (data) {
      setPeople((current) => [...current, data as Person].sort((a, b) => a.name.localeCompare(b.name)));
      setSubstituteName('');
      setMessage('Substitute added.');
    }
    setAddingSubstitute(false);
  }
  const select = (
    value: string,
    onChange: (v: string) => void,
    label: string,
  ) => (
    <span className='relative block'>
      <select
        aria-label={label}
        className='min-h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 pr-11 text-sm text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500'
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value=''>Choose teacher</option>
        {teachers.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <SelectChevron />
    </span>
  );
  return (
    <div className='flex flex-col gap-6'>
      <section className='rounded-2xl border border-slate-200/70 bg-white/90 p-4 shadow-sm backdrop-blur'>
        <p className='text-xs font-semibold uppercase tracking-[0.25em] text-slate-500'>
          Settings
        </p>
        <h1 className='mt-2 text-3xl font-semibold text-slate-900 sm:text-4xl'>
          Default weekday duties
        </h1>
        <p className='mt-3 text-sm text-slate-600'>
          Set recurring teachers and confirm to populate both trips on open
          school days.
        </p>
        <div className='mt-6 grid gap-4'>
          <label className='text-sm font-medium text-slate-700'>
            Academic year
            <input
              className='mt-2 w-full rounded-full border border-slate-200 px-4 py-2'
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder='2026-2027'
            />
          </label>
          <label className='text-sm font-medium text-slate-700'>
            Effective from
            <input
              className='mt-2 w-full rounded-full border border-slate-200 px-4 py-2'
              type='date'
              min={range?.start}
              max={range?.end}
              value={effective}
              onChange={(e) => setEffective(e.target.value)}
            />
          </label>
        </div>
        {loading ? (
          <p className='mt-6 text-sm text-slate-500'>Loading schedule...</p>
        ) : (
          <div className='mt-6 overflow-hidden rounded-xl border border-slate-200'>
              {DAYS.map(({ n, l }) => {
                const v = drafts.get(n) ?? blank();
                return (
                  <div
                    key={n}
                    className='grid gap-2 border-t border-slate-200 p-4 text-sm'
                  >
                    <strong>{l}</strong>
                    <span className='relative block'>
                      <select
                        className='min-h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 pr-11 text-sm text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500'
                        value={v.mode}
                        onChange={(e) =>
                          change(n, { mode: e.target.value as Draft['mode'] })
                        }
                      >
                        <option value='none'>No default</option>
                        <option value='fixed'>Fixed teacher</option>
                        <option value='alternating'>Alternate</option>
                      </select>
                      <SelectChevron />
                    </span>
                    <div>
                      {v.mode === 'fixed' &&
                        select(
                          v.fixed,
                          (x) => change(n, { fixed: x }),
                          l + ' teacher',
                        )}
                      {v.mode === 'alternating' && (
                        <div className='grid gap-2'>
                          {select(
                            v.first,
                            (x) => change(n, { first: x }),
                            l + ' first teacher',
                          )}
                          {select(
                            v.second,
                            (x) => change(n, { second: x }),
                            l + ' second teacher',
                          )}
                          <input
                            aria-label={l + ' start date'}
                            className='rounded-full border border-slate-200 px-3 py-2'
                            type='date'
                            min={range?.start}
                            max={range?.end}
                            value={v.anchor}
                            onChange={(e) =>
                              change(n, { anchor: e.target.value })
                            }
                          />
                          <span className='relative block'>
                            <select
                              aria-label={l + ' starting teacher'}
                              className='min-h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 pr-11 text-sm text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500'
                              value={v.anchorPerson}
                              onChange={(e) =>
                                change(n, { anchorPerson: e.target.value })
                              }
                            >
                              <option value=''>Starts with</option>
                              {[v.first, v.second].filter(Boolean).map((id) => (
                                <option key={id} value={id}>
                                  {teachers.find((p) => p.id === id)?.name}
                                </option>
                              ))}
                            </select>
                            <SelectChevron />
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
        <div className='mt-6 flex flex-wrap items-center gap-3'>
          <button
            className='rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50'
            type='button'
            onClick={confirm}
            disabled={saving || loading || !teachers.length}
          >
            {saving
              ? 'Confirming...'
              : rules.length
                ? 'Update schedule'
                : 'Confirm schedule'}
          </button>
          <span className='text-xs text-slate-500'>
            {rules.length
              ? 'Updates replace affected assignments from the effective date.'
              : 'First confirmation preserves existing assignments.'}
          </span>
        </div>
        {!teachers.length && !loading && (
          <p className='mt-3 text-sm text-rose-600'>
            Add main teachers in Supabase before creating a schedule.
          </p>
        )}
        {message && <p className='mt-4 text-sm text-emerald-600'>{message}</p>}
        {error && <p className='mt-4 text-sm text-rose-600'>{error}</p>}
      </section>
      <section className='rounded-2xl border border-slate-200/70 bg-white/90 p-4 shadow-sm backdrop-blur sm:p-6'>
        <h2 className='text-2xl font-semibold text-slate-900'>Substitutes</h2>
        <p className='mt-2 text-sm text-slate-600'>Add people who can cover an individual morning or afternoon assignment.</p>
        <form className='mt-4 grid gap-2' onSubmit={addSubstitute}>
          <label className='text-sm font-medium text-slate-700'>Name
            <input className='mt-2 min-h-11 w-full rounded-xl border border-slate-200 px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500' value={substituteName} onChange={(event) => setSubstituteName(event.target.value)} placeholder='Substitute name' />
          </label>
          <button className='min-h-11 w-full rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 disabled:opacity-50' type='submit' disabled={!substituteName.trim() || addingSubstitute}>{addingSubstitute ? 'Adding...' : 'Add substitute'}</button>
        </form>
      </section>
      <section className='rounded-2xl border border-slate-200/70 bg-white/90 p-4 shadow-sm backdrop-blur'>
        <h2 className='text-2xl font-semibold text-slate-900'>
          Closed day imports
        </h2>
        <p className='mt-3 text-sm text-slate-600'>
          Import closed days for the academic year above.
        </p>
        <form className='mt-6 flex flex-col gap-4' onSubmit={importDays}>
          <input
            className='w-full max-w-sm rounded-full border border-slate-200 px-4 py-2 text-sm'
            type='file'
            accept='.txt'
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <div>
            <button
              className='rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50'
              type='submit'
              disabled={!file || importing}
            >
              {importing ? 'Importing...' : 'Import'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
