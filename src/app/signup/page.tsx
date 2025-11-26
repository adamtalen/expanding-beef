
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SignupForm } from '@/components/auth/SignupForm';
import { Logo } from '@/components/Logo';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Info } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function SignupPage() {
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
            <div className="flex justify-center">
                <Logo />
            </div>
        </div>
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-headline">Create an Account</CardTitle>
            {isDemoMode ? (
              <CardDescription>
                Account creation is disabled in demo mode.
              </CardDescription>
            ) : (
              <CardDescription>
                Join CompanyAI to start exploring the marketplace.
              </CardDescription>
            )}
          </CardHeader>
          <CardContent>
            {isDemoMode ? (
              <div className="space-y-4">
                  <Alert>
                      <Info className="h-4 w-4" />
                      <AlertTitle>Demo Mode</AlertTitle>
                      <AlertDescription>
                          Public account creation is disabled. Please return to the login page to use a provided demo account.
                      </AlertDescription>
                  </Alert>
                  <Button asChild className="w-full">
                      <Link href="/login">Back to Login</Link>
                  </Button>
              </div>
            ) : (
              <>
                <SignupForm />
                <div className="mt-4 text-center text-sm">
                  Already have an account?{' '}
                  <Link href="/login" className="underline hover:text-primary">
                    Log in
                  </Link>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
