import { Wrench } from 'lucide-react';

export default function MaintenancePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-8">
      <div className="flex flex-col items-center text-center">
        <div className="mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-primary/10">
          <Wrench className="h-12 w-12 text-primary" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl font-headline">
          Under Maintenance
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          We are currently performing scheduled maintenance to improve our services.
        </p>
        <p className="mt-2 text-lg text-muted-foreground">
          We will be back online shortly. Thank you for your patience.
        </p>
      </div>
    </main>
  );
}
