'use client';

import { useUser, useDoc } from '@/firebase';
import type { UserProfile } from '@/lib/types';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Coins, CreditCard, Plus, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export default function BillingPage() {
  const { user, isLoading: isUserLoading } = useUser();
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(user ? `users/${user.uid}` : null);
  const router = useRouter();

  const isLoading = isUserLoading || isProfileLoading;

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  if (isLoading || !userProfile) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
            <div className="space-y-2 mb-8">
                <Skeleton className="h-10 w-64" />
                <Skeleton className="h-6 w-96" />
            </div>
            <div className="grid gap-8 md:grid-cols-2">
                <Skeleton className="h-60 w-full" />
                <Skeleton className="h-60 w-full" />
            </div>
        </main>
        <Footer />
      </div>
    );
  }


  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
        <div className="space-y-2 mb-8">
          <h1 className="text-3xl md:text-4xl font-bold font-headline text-foreground">
            Billing & Usage
          </h1>
          <p className="text-muted-foreground text-lg">
            Manage your subscription and credit balance.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="space-y-1.5">
                <CardTitle>Your Credits</CardTitle>
                <CardDescription>Available for use on all AI tools.</CardDescription>
              </div>
              <Coins className="h-8 w-8 text-amber-500" />
            </CardHeader>
            <CardContent>
              <p className="text-5xl font-bold tracking-tight">
                {userProfile.credits?.toLocaleString() || 0}
              </p>
               <p className="text-sm text-muted-foreground mt-2">Credits do not expire.</p>
            </CardContent>
          </Card>

          <Card className="bg-secondary/40">
            <CardHeader>
              <CardTitle>Manage Subscription</CardTitle>
              <CardDescription>
                Your plan renews next on {new Date(Date.now() + 25 * 86400000).toLocaleDateString()}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
               <div className="flex justify-between items-center p-4 border rounded-lg bg-background">
                   <div>
                       <p className="font-semibold">Pro Plan</p>
                       <p className="text-sm text-muted-foreground">$20.00 / month</p>
                   </div>
                   <Button variant="outline">Change Plan</Button>
               </div>
               <p className="text-xs text-center text-muted-foreground">
                   Stripe integration coming soon.
               </p>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
