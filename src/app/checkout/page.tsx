'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import { createStripeCheckoutSession } from '@/lib/stripe';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function CheckoutPage() {
  const { user, isLoading, error } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (isLoading) {
      return; // Wait for user status to be determined
    }

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: 'Could not verify your identity. Please log in again.',
      });
      router.push('/login');
      return;
    }
    
    if (!user) {
      // If user is not logged in, redirect to login page with a redirect query
      router.push('/login?redirect=/checkout');
      return;
    }

    // User is authenticated, create the checkout session.
    // This is an async server action, which will handle the redirect.
    createStripeCheckoutSession(user.uid).catch((err) => {
      console.error('Checkout failed:', err);
      toast({
        variant: 'destructive',
        title: 'Checkout Error',
        description: err.message || 'We could not create a payment session. Please try again later.',
      });
      router.push('/billing'); // Redirect to a safe page on error
    });

  }, [user, isLoading, error, router, toast]);

  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <h1 className="text-xl font-medium text-muted-foreground">
          Redirecting to payment...
        </h1>
      </div>
    </div>
  );
}
