import type { Metadata } from 'next';
import Link from 'next/link';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = { title: 'Bus Duty Tracker', description: 'Internal tracker for school bus duty supervision' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang='en'><body className={`${geistSans.variable} ${geistMono.variable} min-h-screen font-sans text-slate-900 antialiased`}><div className='mx-auto min-h-screen w-full max-w-[36rem] px-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-4 sm:pt-6'><header className='mb-4 px-1'><span className='text-base font-semibold tracking-tight'>Bus Duty Tracker</span></header><main>{children}</main></div><nav aria-label='Main navigation' className='fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur'><div className='mx-auto grid h-16 w-full max-w-[36rem] grid-cols-3 px-3'><Link className='grid min-h-11 place-items-center text-sm font-semibold text-slate-600 transition hover:text-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500' href='/'>Calendar</Link><Link className='grid min-h-11 place-items-center text-sm font-semibold text-slate-600 transition hover:text-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500' href='/stats'>Stats</Link><Link className='grid min-h-11 place-items-center text-sm font-semibold text-slate-600 transition hover:text-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500' href='/settings'>Settings</Link></div></nav></body></html>;
}
