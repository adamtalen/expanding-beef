'use client';

import { useRouter } from 'next/navigation';
import { useUser, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import type { UserProfile } from '@/lib/types';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Logo } from '@/components/Logo';
import { Coins, Sparkles, ShieldQuestion, Check } from 'lucide-react';

function WelcomePageSkeleton() {
    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow container mx-auto px-4 py-8 md:py-12 flex flex-col items-center justify-center">
                <Card className="w-full max-w-3xl">
                    <CardHeader className="text-center space-y-4">
                        <div className="flex justify-center mb-4"><Logo /></div>
                        <Skeleton className="h-8 w-3/4 mx-auto" />
                        <Skeleton className="h-5 w-1/2 mx-auto" />
                    </CardHeader>
                    <CardContent className="space-y-8">
                        <div className="space-y-4">
                            <Skeleton className="h-6 w-1/3" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-full" />
                        </div>
                        <div className="space-y-4">
                            <Skeleton className="h-6 w-1/4" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-3/4" />
                        </div>
                        <div className="space-y-4">
                             <Skeleton className="h-6 w-1/2" />
                            <div className="flex gap-4">
                                <Skeleton className="h-10 w-24" />
                                <Skeleton className="h-10 w-24" />
                            </div>
                        </div>
                        <div className="text-center pt-6 space-y-4">
                            <Skeleton className="h-12 w-full" />
                            <Skeleton className="h-10 w-24 mx-auto" />
                        </div>
                    </CardContent>
                </Card>
            </main>
            <Footer />
        </div>
    );
}


export default function WelcomePage() {
    const { user, isLoading: isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const { toast } = useToast();

    const userDocRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'users', user.uid);
    }, [firestore, user]);

    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

    const handleRequestPrivileges = () => {
        toast({
            title: 'Request Sent',
            description: 'Your request for higher data management privileges has been sent to the administration team.',
        });
    };

    const handleContinue = () => {
        router.push('/dashboard');
    };

    const isLoading = isUserLoading || isProfileLoading;
    
    if (isLoading) {
        return <WelcomePageSkeleton />;
    }

    if (!user || !userProfile) {
        // Redirect to login if user data can't be loaded
        router.push('/login');
        return <WelcomePageSkeleton />;
    }
    
    const formatAccessLevel = (level: string) => {
        return level.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    };

    return (
        <div className="flex flex-col min-h-screen bg-secondary/30">
            <main className="flex-grow container mx-auto px-4 py-8 md:py-12 flex flex-col items-center justify-center">
                <Card className="w-full max-w-3xl animate-fade-in-up shadow-2xl">
                    <CardHeader className="text-center space-y-4 pt-8">
                        <div className="flex justify-center mb-2">
                            <Logo />
                        </div>
                        <CardTitle className="text-3xl font-headline">Welcome to the Team, {userProfile.displayName}!</CardTitle>
                        <CardDescription className="text-lg text-muted-foreground">You're now part of our AI-powered future.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-8 px-8 pb-8">
                        
                        <div className="space-y-2 p-4 bg-background rounded-lg border">
                            <h3 className="font-semibold text-lg flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary"/>Features & Benefits</h3>
                            <p className="text-muted-foreground">
                                This portal is your central hub for discovering and using powerful AI tools and automations. 
                                Our goal is to help you automate repetitive tasks so you can focus on high-value work that requires your unique talents.
                            </p>
                        </div>
                        
                        <div className="space-y-2 p-4 bg-background rounded-lg border">
                            <h3 className="font-semibold text-lg flex items-center gap-2"><Coins className="h-5 w-5 text-amber-500" />The Coin Program</h3>
                            <p className="text-muted-foreground">
                                As you use AI tools and automations, you'll earn coins. This helps us track engagement and identify impactful use cases. The more coins you earn, the more you contribute to our innovation—and your leadership team will be deciding on benefits for top earners!
                            </p>
                        </div>

                         <div className="space-y-3 p-4 bg-background rounded-lg border">
                            <h3 className="font-semibold text-lg">Your Role</h3>
                            <div className="flex items-center gap-2">
                                <span className="font-medium">Access Level:</span> 
                                <Badge variant="secondary" className="text-base">{formatAccessLevel(userProfile.access_level)}</Badge>
                            </div>
                             <div className="flex flex-col gap-2">
                                <span className="font-medium">Operational Areas:</span>
                                <div className="flex flex-wrap gap-2">
                                {userProfile.operations_area.map(area => (
                                    <Badge key={area} variant="outline" className="capitalize text-base">{area}</Badge>
                                ))}
                                </div>
                            </div>
                        </div>

                        <div className="text-center pt-6 space-y-4">
                            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                                <h4 className="font-semibold text-blue-800 flex items-center justify-center gap-2">
                                    <ShieldQuestion className="h-5 w-5"/> Need Higher Access?
                                </h4>
                                <p className="text-sm text-blue-700 mt-1 mb-3">If you are in a leadership position requiring higher data management privileges, let us know.</p>
                                <Button variant="outline" onClick={handleRequestPrivileges}>Request Higher Privileges</Button>
                            </div>

                            <p className="text-sm text-muted-foreground px-6">
                                We look forward to your feedback and use so we can iterate and improve the platform around your needs.
                            </p>
                            
                            <Button size="lg" className="w-full" onClick={handleContinue}>
                                <Check className="mr-2 h-5 w-5" /> Let's Get Started!
                            </Button>
                        </div>

                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
