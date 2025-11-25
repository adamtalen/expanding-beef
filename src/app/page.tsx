import { ShieldCheck } from 'lucide-react';

export default function MaintenancePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-100 p-4 text-center">
      <div className="max-w-md">
        <ShieldCheck className="mx-auto h-16 w-16 text-primary" />
        <h1 className="mt-6 text-4xl font-bold tracking-tight text-gray-900 font-headline">
          Under Maintenance
        </h1>
        <p className="mt-4 text-lg text-gray-600">
          Our site is currently undergoing scheduled maintenance to improve your experience. We expect to be back online shortly.
        </p>
        <p className="mt-2 text-lg text-gray-600">
          Thank you for your patience.
        </p>
      </div>
    </main>
  );
}
