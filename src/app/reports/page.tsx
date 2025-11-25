'use client';

import { useRouter } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useUser, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import type { UserProfile } from '@/lib/types';
import { doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShieldAlert, LineChart } from 'lucide-react';
import UsageByAreaChart from '@/components/reports/UsageByAreaChart';
import UsageByCategoryChart from '@/components/reports/UsageByCategoryChart';

function ReportsPageSkeleton() {
    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
                <div className="space-y-4 mb-8">
                    <Skeleton className="h-10 w-1/3" />
                    <Skeleton className="h-6 w-1/2" />
                </div>
                <div className="grid md:grid-cols-2 gap-8">
                    <Skeleton className="h-96 w-full" />
                    <Skeleton className="h-96 w-full" />
                </div>
            </main>
            <Footer />
        </div>
    );
}

export default function ReportsPage() {
    const { user, isLoading: isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();

    const userDocRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'users', user.uid);
    }, [firestore, user]);

    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);
    
    const isLoading = isUserLoading || isProfileLoading;

    if (isLoading) {
        return <ReportsPageSkeleton />;
    }

    const canAccessReporting = userProfile && ['data-manager', 'data-admin', 'super-admin'].includes(userProfile.access_level);
    
    if (!canAccessReporting) {
         return (
            <div className="flex flex-col min-h-screen">
                <Header />
                <main className="flex-grow container mx-auto px-4 py-8 md:py-12 flex items-center justify-center">
                    <Alert variant="destructive" className="max-w-lg">
                        <ShieldAlert className="h-4 w-4" />
                        <AlertTitle>Access Denied</AlertTitle>
                        <AlertDescription>
                            You do not have the necessary permissions to view the reporting page. Please contact an administrator if you believe this is an error.
                        </AlertDescription>
                    </Alert>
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
                    <h1 className="text-3xl md:text-4xl font-bold font-headline text-foreground flex items-center gap-3">
                        <LineChart className="h-8 w-8" />
                        Reporting Dashboard
                    </h1>
                    <p className="text-muted-foreground text-lg">
                        Insights and analytics on AI tool usage across the organization.
                    </p>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <UsageByAreaChart />
                    <UsageByCategoryChart />
                </div>
            </main>
            <Footer />
        </div>
    );
}