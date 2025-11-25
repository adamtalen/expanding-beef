
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';
import { Logo } from '@/components/Logo';

export default function HomePage() {
  const { user, isLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (user) {
        router.push('/dashboard');
      } else {
        router.push('/login');
      }
    }
  }, [user, isLoading, router]);

  return (
    <div className="flex flex-col min-h-screen items-center justify-center bg-background text-foreground text-center p-4">
      <div className="space-y-4">
        <Logo />
        <div className="flex items-center justify-center text-muted-foreground pt-4">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          <p>Loading your experience...</p>
        </div>
      </div>
    </div>
  );
}
