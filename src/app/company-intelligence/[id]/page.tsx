
'use client';

import { useState } from 'react';
import { notFound, useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, deleteDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { ChevronLeft, Server, Trash2, AlertTriangle, Loader2 } from 'lucide-react';

import type { CompanyIntelligenceStore } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function ManageFilestorePage() {
    const params = useParams();
    const router = useRouter();
    const { toast } = useToast();
    const firestore = useFirestore();
    const id = Array.isArray(params.id) ? params.id[0] : params.id;
    const [isDeleting, setIsDeleting] = useState(false);

    const filestoreDocRef = useMemoFirebase(() => {
        if (!firestore || !id) return null;
        return doc(firestore, 'company_intelligence', id);
    }, [firestore, id]);

    const { data: filestore, isLoading } = useDoc<CompanyIntelligenceStore>(filestoreDocRef);

    const handleDelete = async () => {
        if (!filestoreDocRef) return;
        setIsDeleting(true);

        try {
            // TODO: In the future, this should also call a webhook to delete the underlying Google filestore.
            await deleteDoc(filestoreDocRef).catch(serverError => {
                const permissionError = new FirestorePermissionError({
                    path: filestoreDocRef.path,
                    operation: 'delete',
                });
                errorEmitter.emit('permission-error', permissionError);
                throw permissionError;
            });

            toast({
                title: 'Filestore Deleted',
                description: `"${filestore?.name}" has been permanently deleted.`,
            });
            router.push('/company-intelligence');

        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Error Deleting Filestore',
                description: error.message || 'An unexpected error occurred.',
            });
            setIsDeleting(false);
        }
    };


    if (isLoading) {
        return (
            <div className="flex flex-col min-h-screen">
                <Header />
                <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
                     <div className="mb-8">
                        <Skeleton className="h-6 w-48" />
                    </div>
                    <div className="max-w-4xl mx-auto space-y-8">
                        <Skeleton className="h-48 w-full" />
                        <Skeleton className="h-64 w-full" />
                    </div>
                </main>
                <Footer />
            </div>
        )
    }

    if (!filestore) {
        notFound();
    }

    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
                 <div className="mb-8">
                    <Link
                        href="/company-intelligence"
                        className="flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <ChevronLeft className="h-4 w-4 mr-1" />
                        Back to Intelligence Hub
                    </Link>
                </div>
                <div className="max-w-4xl mx-auto space-y-8">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-3xl font-headline flex items-center gap-3">
                                <Server className="h-8 w-8 text-primary" />
                                {filestore.name}
                            </CardTitle>
                            <CardDescription>
                                {filestore.description}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="text-sm text-muted-foreground grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
                                <div><strong>Filestore ID:</strong> {filestore.fileSearchStoreId}</div>
                                <div><strong>Document ID:</strong> {filestore.id}</div>
                                <div><strong>Creator UID:</strong> {filestore.creator_uid}</div>
                                <div><strong>Created At:</strong> {new Date(filestore.created_at).toLocaleString()}</div>
                                <div><strong>Operational Area:</strong> <Badge variant="secondary" className="capitalize">{filestore.operations_area}</Badge></div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Manage Schema</CardTitle>
                             <CardDescription>Define the metadata schema for data uploaded to this filestore. (Functionality coming soon)</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <Alert>
                                <AlertTriangle className="h-4 w-4" />
                                <AlertTitle>Under Development</AlertTitle>
                                <AlertDescription>
                                    The ability to define upload schemas will be available for Data Managers in a future update.
                                </AlertDescription>
                            </Alert>
                        </CardContent>
                    </Card>

                    <Card className="border-destructive/50">
                        <CardHeader>
                            <CardTitle className="text-destructive">Danger Zone</CardTitle>
                            <CardDescription>These actions are permanent and cannot be undone.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="destructive" disabled={isDeleting}>
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Delete Filestore
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This action is permanent and cannot be undone. This will delete the filestore record from the database. It will NOT delete the underlying filestore in Google's systems.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                                        <AlertDialogAction
                                            onClick={handleDelete}
                                            disabled={isDeleting}
                                            className="bg-destructive hover:bg-destructive/90"
                                        >
                                            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            {isDeleting ? 'Deleting...' : 'Yes, delete forever'}
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </CardContent>
                    </Card>

                </div>
            </main>
            <Footer />
        </div>
    );
}
