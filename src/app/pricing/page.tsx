'use client';

import { Check, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useUser } from '@/firebase';
import Link from 'next/link';

export default function PricingPage() {
  const { user, isLoading } = useUser();
  const stripePaymentLink = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK;

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow bg-background">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold font-headline text-foreground">
              Choose Your Plan
            </h1>
            <p className="text-muted-foreground text-lg mt-4">
              Start with a simple, affordable plan to access all AI tools on our marketplace.
            </p>
          </div>

          <div className="flex justify-center">
            <Card className="w-full max-w-md shadow-lg border-2 border-primary">
              <CardHeader className="text-center pb-4">
                <CardTitle className="text-2xl font-headline">One-Time Purchase</CardTitle>
                <CardDescription>Get 1,000 credits to start building.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center mb-6">
                  <span className="text-5xl font-bold">$20</span>
                  <span className="text-muted-foreground">/ one-time</span>
                </div>
                <ul className="space-y-3">
                  <li className="flex items-center">
                    <Check className="h-5 w-5 text-green-500 mr-3" />
                    <span><span className="font-semibold">1,000</span> credits</span>
                  </li>
                  <li className="flex items-center">
                    <Check className="h-5 w-5 text-green-500 mr-3" />
                    <span>Access to all AI tools</span>
                  </li>
                  <li className="flex items-center">
                    <Check className="h-5 w-5 text-green-500 mr-3" />
                    <span>Credits never expire</span>
                  </li>
                  <li className="flex items-center">
                    <Check className="h-5 w-5 text-green-500 mr-3" />
                    <span>Standard API access</span>
                  </li>
                </ul>
              </CardContent>
              <CardFooter>
                {isLoading ? (
                    <Button className="w-full" size="lg" disabled>Loading...</Button>
                ) : user ? (
                    stripePaymentLink && (
                        <Button className="w-full" size="lg" asChild>
                            <Link href={`${stripePaymentLink}?client_reference_id=${user.uid}`}>
                                <CreditCard className="mr-2 h-4 w-4"/> Purchase Credits
                            </Link>
                        </Button>
                    )
                ) : (
                    <Button className="w-full" size="lg" asChild>
                        <Link href="/login">
                            Log In to Purchase
                        </Link>
                    </Button>
                )}
              </CardFooter>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
