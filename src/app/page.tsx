
'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

export default function LandingPage() {
  const { user, isLoading } = useUser();
  const router = useRouter();

  // This effect will ONLY redirect if the user is ALREADY LOGGED IN.
  // Logged-out users will see the landing page content below.
  useEffect(() => {
    if (!isLoading && user) {
      router.push('/dashboard');
    }
  }, [user, isLoading, router]);

  // While checking auth state, show a loader.
  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
        <p className="ml-4 text-muted-foreground">Loading application...</p>
      </div>
    );
  }

  // If we are done loading and there is NO user, show the landing page.
  if (!isLoading && !user) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
           <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                  <Logo />
              </div>
              <CardTitle className="text-2xl font-headline">Welcome to CompanyAI</CardTitle>
              <CardDescription>Your hub for AI-powered tools and automations.</CardDescription>
            </CardHeader>
          <CardContent className="flex flex-col space-y-4">
            <Button asChild size="lg">
              <Link href="/login">Log In</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/signup">Sign Up</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // This will be shown briefly while the redirect for a logged-in user happens.
  return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
        <p className="ml-4 text-muted-foreground">Redirecting...</p>
      </div>
    );
}
