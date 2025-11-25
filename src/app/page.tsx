
import { Wrench } from 'lucide-react';
import { Logo } from '@/components/Logo';

export default function MaintenancePage() {
  return (
    <div className="flex flex-col min-h-screen items-center justify-center bg-background text-foreground text-center p-4">
        <div className="mb-8">
            <Logo />
        </div>
        <div className="p-8 border rounded-lg bg-card max-w-lg">
            <Wrench className="h-12 w-12 text-primary mx-auto mb-4" />
            <h1 className="text-3xl font-headline font-bold mb-2">Site Under Maintenance</h1>
            <p className="text-muted-foreground">
                We are currently performing updates to improve your experience. The site will be back online shortly.
            </p>
        </div>
    </div>
  );
}
