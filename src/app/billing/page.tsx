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
import Link from 'next/link';

export default function BillingPage() {
  const { user, isLoading: isUserLoading } = useUser();
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(user ? `users/${user.uid}` : null);
  const router = useRouter();

  const isLoading = isUserLoading || isProfileLoading;
  const stripePaymentLink = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK;


  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  if (isLoading || !userProfile || !user) {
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

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <Card className="lg:col-span-1">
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
          
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Purchase Credits</CardTitle>
               <CardDescription>
                Add more credits to your account.
              </CardDescription>
            </CardHeader>
            <CardContent>
                 <div className="flex justify-between items-center p-4 border rounded-lg bg-background">
                   <div>
                       <p className="font-semibold">1,000 Credits</p>
                       <p className="text-sm text-muted-foreground">$20.00 one-time</p>
                   </div>
                   {stripePaymentLink && (
                    <Button asChild>
                        <Link href={`${stripePaymentLink}?client_reference_id=${user.uid}`}>
                            <CreditCard className="mr-2 h-4 w-4"/> Purchase
                        </Link>
                    </Button>
                   )}
               </div>
            </CardContent>
          </Card>

          <Card className="bg-secondary/40 lg:col-span-1">
            <CardHeader>
              <CardTitle>Manage Subscription</CardTitle>
              <CardDescription>
                You are currently on the free plan.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
               <div className="flex justify-between items-center p-4 border rounded-lg bg-background">
                   <div>
                       <p className="font-semibold">Pro Plan</p>
                       <p className="text-sm text-muted-foreground">$20.00 / month</p>
                   </div>
                   <Button variant="outline" asChild>
                        <Link href="/pricing">Change Plan</Link>
                   </Button>
               </div>
               <p className="text-xs text-center text-muted-foreground">
                   Manage your subscription through Stripe.
               </p>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
