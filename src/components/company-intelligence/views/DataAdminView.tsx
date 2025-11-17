
'use client';

import Link from 'next/link';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { UserProfile, CompanyIntelligenceStore } from "@/lib/types";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronRight, Server } from 'lucide-react';

interface DataAdminViewProps {
  userProfile: UserProfile;
}

function FilestoreList({ userProfile }: DataAdminViewProps) {
    const firestore = useFirestore();

    const filestoresQuery = useMemoFirebase(() => {
        if (!firestore || !userProfile.operations_area || userProfile.operations_area.length === 0) return null;
        // Query for filestores where the 'operations_area' is in the user's list of areas.
        return query(
            collection(firestore, 'company_intelligence'),
            where('operations_area', 'in', userProfile.operations_area)
        );
    }, [firestore, userProfile.operations_area]);

    const { data: filestores, isLoading } = useCollection<CompanyIntelligenceStore>(filestoresQuery);

    if (isLoading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
            </div>
        );
    }
    
    if (!filestores || filestores.length === 0) {
        return (
            <Alert>
                <Server className="h-4 w-4" />
                <AlertTitle>No Filestores Found</AlertTitle>
                <AlertDescription>
                    There are no filestores assigned to your operational areas: {userProfile.operations_area.join(', ')}. A Super Admin can create new filestores.
                </AlertDescription>
            </Alert>
        );
    }

    return (
        <div className="space-y-4">
            {filestores.map((store) => (
                <Link key={store.id} href={`/company-intelligence/${store.id}`} className="block group">
                    <Card className="transition-all hover:border-primary/50 hover:shadow-md">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-lg font-medium">{store.name}</CardTitle>
                            <ChevronRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground line-clamp-2">{store.description}</p>
                            <div className="text-xs text-muted-foreground mt-4 flex justify-between">
                                <p><strong>Operational Area:</strong> <span className="capitalize">{store.operations_area}</span></p>
                                <p className="text-primary group-hover:underline">Manage Schema &raquo;</p>
                            </div>
                        </CardContent>
                    </Card>
                </Link>
            ))}
        </div>
    );
}

export default function DataAdminView({ userProfile }: DataAdminViewProps) {
  return (
    <div className="space-y-8">
        <Card>
            <CardHeader>
                <CardTitle>Data Admin Dashboard</CardTitle>
                <CardDescription>
                    Manage metadata schemas and guardrails for filestores in your operational areas. 
                    Your areas: <span className="font-semibold capitalize">{userProfile.operations_area.join(', ')}</span>
                </CardDescription>
            </CardHeader>
        </Card>
        <Card>
             <CardHeader>
                <CardTitle>Manage Filestore Schemas</CardTitle>
                <CardDescription>
                   Select a filestore to define its upload schema and data quality rules.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <FilestoreList userProfile={userProfile} />
            </CardContent>
        </Card>
    </div>
  );
}
