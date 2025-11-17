
'use client';

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CompanyIntelligenceRouter from "@/components/company-intelligence/CompanyIntelligenceRouter";
import { useUser, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
import { doc } from 'firebase/firestore';
import { Skeleton } from "@/components/ui/skeleton";
import type { UserProfile } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

export default function CompanyIntelligencePage() {
  const { user, isLoading: isUserLoading } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
        <div className="space-y-4 mb-8">
          <h1 className="text-3xl md:text-4xl font-bold font-headline text-foreground">
            Company Intelligence Hub
          </h1>
          <div className="flex items-center gap-4">
             <p className="text-muted-foreground text-lg">
                Manage data, configure filestores, and chat with your company's knowledge graph.
            </p>
            {isUserLoading || isProfileLoading ? (
                <Skeleton className="h-6 w-24 rounded-full" />
            ) : userProfile ? (
                 <Badge variant="outline" className="text-sm">
                    Access Level: <span className="font-semibold ml-1 capitalize">{userProfile.access_level.replace('-', ' ')}</span>
                </Badge>
            ) : null}
          </div>
        </div>
        <CompanyIntelligenceRouter />
      </main>
      <Footer />
    </div>
  );
}
