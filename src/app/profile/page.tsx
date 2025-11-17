
'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import type { UserProfile } from '@/lib/types';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { doc, updateDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, Coins } from 'lucide-react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


export default function ProfilePage() {
  const { user, isLoading: isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);
  
  const [displayName, setDisplayName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const isLoading = isUserLoading || isProfileLoading;

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
    if (userProfile?.displayName) {
      setDisplayName(userProfile.displayName);
    }
  }, [user, userProfile, isUserLoading, router]);

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    const names = name.split(' ');
    if (names.length > 1) {
      return names[0][0] + names[names.length - 1][0];
    }
    return name[0];
  };
  
  const handleSave = async () => {
    if (!user || !displayName || !firestore) return;
    
    setIsSaving(true);
    try {
        // Update Firebase Auth profile
        if(user.displayName !== displayName) {
            await updateProfile(user, { displayName });
        }

        // Update Firestore document
        const userRef = doc(firestore, 'users', user.uid);
        updateDoc(userRef, { displayName })
            .catch(serverError => {
                if (serverError.code === 'permission-denied') {
                    const permissionError = new FirestorePermissionError({
                        path: userRef.path,
                        operation: 'update',
                        requestResourceData: { displayName },
                    });
                    errorEmitter.emit('permission-error', permissionError);
                }
                // Re-throw other errors to be caught by the outer catch
                throw serverError;
            });
        
        toast({
            title: 'Profile Updated',
            description: 'Your display name has been successfully updated.',
        });

    } catch (error: any) {
        if (error.name !== 'FirestorePermissionError') {
            toast({
                variant: 'destructive',
                title: 'Error updating profile',
                description: error.message,
            });
        }
    } finally {
        setIsSaving(false);
    }
  };


  if (isLoading) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
            <div className="max-w-2xl mx-auto">
                <div className="flex items-center space-x-4 mb-8">
                    <Skeleton className="h-24 w-24 rounded-full" />
                    <div className="space-y-2">
                        <Skeleton className="h-8 w-48" />
                        <Skeleton className="h-5 w-64" />
                    </div>
                </div>
                <Skeleton className="h-64 w-full" />
            </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!user || !userProfile) {
    return null; // Or a more specific loading/error state
  }


  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-2xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
            <Avatar className="h-24 w-24">
              <AvatarImage src={userProfile.photoURL || ''} alt={userProfile.displayName || 'User'} />
              <AvatarFallback className="text-3xl">{getInitials(userProfile.displayName)}</AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-3xl font-bold font-headline">{userProfile.displayName}</h1>
              <p className="text-muted-foreground">{userProfile.email}</p>
            </div>
          </div>
            <Card>
                <CardHeader>
                    <CardTitle>Your Balance</CardTitle>
                    <CardDescription>Your current coin balance for using tools.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center text-4xl font-bold">
                        <Coins className="mr-4 h-10 w-10 text-amber-500" />
                        <span>{userProfile.coins?.toLocaleString() || 0}</span>
                        <span className="ml-2 text-2xl text-muted-foreground">Coins</span>
                    </div>
                </CardContent>
            </Card>

          <Card>
            <CardHeader>
              <CardTitle>Edit Profile</CardTitle>
              <CardDescription>Update your public profile information.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="displayName">Display Name</Label>
                <Input 
                  id="displayName" 
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your display name"
                />
              </div>
               <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input 
                  id="email" 
                  value={userProfile.email || ''}
                  disabled
                />
              </div>
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
