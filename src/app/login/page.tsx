import Link from 'next/link';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoginForm } from '@/components/auth/LoginForm';
import { Logo } from '@/components/Logo';

export default function LoginPage() {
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
            <CardTitle className="text-2xl font-headline">
              {isDemoMode ? 'Demo Access' : 'Welcome Back'}
            </CardTitle>
            <CardDescription>
              {isDemoMode 
                ? 'Use one of the provided demo accounts to sign in.' 
                : 'Enter your credentials to access your account.'
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
            {!isDemoMode && (
              <div className="mt-4 text-center text-sm">
                Don&apos;t have an account?{' '}
                <Link href="/signup" className="underline hover:text-primary">
                  Sign up
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
