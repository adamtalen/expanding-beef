'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { Skeleton } from '@/components/ui/skeleton';
import { Logo } from '@/components/Logo';

export default function HomePage() {
  const { user, isLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (user) {
        router.replace('/dashboard');
      } else {
        router.replace('/login');
      }
    }
  }, [user, isLoading, router]);

  return (
    <div className="flex flex-col min-h-screen items-center justify-center bg-background text-foreground">
        <div className="flex items-center gap-4 text-2xl font-headline mb-8">
            <Logo />
        </div>
        <Skeleton className="h-6 w-64" />
    </div>
  );
}