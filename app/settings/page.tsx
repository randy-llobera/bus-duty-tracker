'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export default function SettingsPage() {
  const [academicYear, setAcademicYear] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleImport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);

    if (!file || !academicYear.trim()) {
      setError('Academic year and file are required.');
      return;
    }

    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const invalidCount = lines.filter((line) => !isValidDate(line)).length;
    const uniqueDates = Array.from(new Set(lines.filter(isValidDate)));

    if (uniqueDates.length === 0) {
      setError('No valid dates found.');
      return;
    }

    setIsSubmitting(true);
    const { data: existing, error: existingError } = await supabase
      .from('closure_day')
      .select('date')
      .eq('academic_year', academicYear)
      .in('date', uniqueDates);

    if (existingError) {
      setError('Failed to check existing closed days.');
      setIsSubmitting(false);
      return;
    }

    const existingDates = new Set(
      (existing ?? []).map((item) => item.date as string),
    );
    const rows = uniqueDates
      .filter((date) => !existingDates.has(date))
      .map((date) => ({
        date,
        academic_year: academicYear.trim(),
      }));

    if (rows.length > 0) {
      const { error: insertError } = await supabase
        .from('closure_day')
        .insert(rows);
      if (insertError) {
        setError('Failed to import closed days.');
        setIsSubmitting(false);
        return;
      }
    }

    setMessage(
      `Imported ${rows.length} day(s).` +
        (invalidCount ? ` ${invalidCount} invalid line(s) skipped.` : ''),
    );
    setFile(null);
    setIsSubmitting(false);
  }

  return (
    <section className='rounded-2xl border border-slate-200/70 bg-white/90 p-6 shadow-sm backdrop-blur sm:p-8'>
      <p className='text-xs font-semibold uppercase tracking-[0.25em] text-slate-500'>
        Settings
      </p>
      <h1 className='mt-2 text-3xl font-semibold text-slate-900 sm:text-4xl'>
        Closed day imports
      </h1>
      <p className='mt-3 text-sm text-slate-600'>
        Import closed days for a given academic year.
      </p>

      <form className='mt-6 flex flex-col gap-4' onSubmit={handleImport}>
        <div className='flex flex-col gap-2'>
          <label className='text-sm font-medium text-slate-700'>
            Academic year
          </label>
          <input
            className='w-full max-w-xs rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white'
            type='text'
            placeholder='2026-2027'
            value={academicYear}
            onChange={(event) => setAcademicYear(event.target.value)}
          />
        </div>
        <div className='flex flex-col gap-2'>
          <label className='text-sm font-medium text-slate-700'>
            Closed days file
          </label>
          <input
            className='w-full max-w-sm rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-sm file:mr-3 file:rounded-full file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:text-sm file:font-semibold file:text-slate-700 hover:file:bg-slate-200'
            type='file'
            accept='.txt'
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
          <p className='text-xs text-slate-500'>
            One date per line in YYYY-MM-DD format.
          </p>
        </div>
        <div className='flex items-center gap-3'>
          <button
            className='rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-50'
            type='submit'
            disabled={isSubmitting || !academicYear.trim() || !file}
          >
            {isSubmitting ? 'Importing...' : 'Import'}
          </button>
          {!file && !isSubmitting && (
            <span className='text-xs text-slate-500'>
              Select a file to import.
            </span>
          )}
          {message && (
            <span className='text-sm text-emerald-600'>{message}</span>
          )}
          {error && <span className='text-sm text-rose-600'>{error}</span>}
        </div>
      </form>
    </section>
  );
}
