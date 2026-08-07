'use client';

import Link from 'next/link';

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white/10 p-8 text-center backdrop-blur-lg">
        <div className="mb-4 text-5xl text-amber-400">&#9888;</div>
        <h1 className="mb-3 text-2xl font-bold text-white">Account Registration</h1>
        <p className="mb-2 text-sm text-blue-200">
          In accordance with the Katarungang Pambarangay Law (R.A. 7160), accounts are created by the Barangay Secretary upon in-person filing of complaints.
        </p>
        <p className="mb-6 text-sm text-blue-200">
          Parties receive their login credentials through the printed summons slip provided during the docketing process.
        </p>
        <div className="rounded-lg bg-white/5 p-4 mb-6">
          <p className="text-sm text-blue-300 font-medium mb-2">How to get your account:</p>
          <ol className="text-left text-xs text-blue-200/80 space-y-1.5 list-decimal list-inside">
            <li>Visit Barangay Napolan Hall, Pagadian City</li>
            <li>File your complaint in person with the Barangay Secretary</li>
            <li>The Secretary will docket your case and create your account</li>
            <li>Receive your login credentials on the printed summons slip</li>
            <li>Log in to track your case progress</li>
          </ol>
        </div>
        <Link
          href="/login"
          className="inline-block rounded-lg bg-blue-600 px-8 py-3 font-semibold text-white hover:bg-blue-500 transition"
        >
          Go to Login
        </Link>
      </div>
    </div>
  );
}
