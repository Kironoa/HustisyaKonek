'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function NewComplaintRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard/complainant');
  }, [router]);

  return (
    <div className="flex items-center justify-center p-12">
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center max-w-md">
        <div className="mb-4 text-4xl text-amber-500">&#9888;</div>
        <h2 className="mb-2 text-lg font-semibold text-slate-900">Online Filing Not Available</h2>
        <p className="text-sm text-slate-500">
          In accordance with the Katarungang Pambarangay Law (R.A. 7160), complaints must be filed in person at the Barangay Hall for proper jurisdiction assessment by the Barangay Secretary.
        </p>
        <p className="mt-3 text-sm text-slate-500">
          Please visit Barangay Napolan Hall, Pagadian City to file your complaint.
        </p>
        <button
          onClick={() => router.push('/dashboard')}
          className="mt-6 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-500"
        >
          Back to Dashboard
        </button>
      </div>
    </div>
  );
}
