'use client';

import { Wrench } from 'lucide-react';
import { Logo } from '@/components/Logo';

export default function MaintenancePage() {
  return (
    <div className="flex flex-col min-h-screen items-center justify-center bg-background text-foreground text-center p-4">
      <div className="space-y-6 max-w-md">
        <div className="flex justify-center">
            <Logo />
        </div>
        <div className="flex flex-col items-center justify-center text-muted-foreground pt-4 border-t">
          <Wrench className="h-12 w-12 text-primary mb-4 mt-6" />
          <h1 className="text-2xl font-headline font-bold text-foreground">Under Maintenance</h1>
          <p className="mt-2">Our site is currently undergoing scheduled maintenance. We should be back online shortly.</p>
          <p className="mt-1">Thank you for your patience.</p>
        </div>
      </div>
    </div>
  );
}
