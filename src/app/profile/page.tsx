
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useUser, useDoc, useFirestore, useMemoFirebase, useStorage, useCollection } from '@/firebase';
import type { UserProfile, OperationsArea, Tool } from '@/lib/types';
import { ALL_OPERATIONS_AREAS } from '@/lib/types';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { doc, updateDoc, collection, query, where } from 'firebase/firestore';
import { updateProfile, User } from 'firebase/auth';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, Coins, Upload, Link as LinkIcon, Briefcase, UserCheck, ShieldQuestion, ChevronsUpDown, Check, LineChart, ChevronRight, UserCog } from 'lucide-react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';


export default function ProfilePage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const storage = useStorage();
  const router = useRouter();
  const { toast } = useToast();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);
  
  // Fetch personal tools
  const personalToolsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'personal-tools'), where('ownerId', '==', user.uid));
  }, [firestore, user]);
  const { data: personalTools, isLoading: isLoadingPersonal } = useCollection<Tool>(personalToolsQuery);

  const [displayName, setDisplayName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoFile, setNewPhotoFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isPhotoDialogOpen, setIsPhotoDialogOpen] = useState(false);

  const [openAreaRequest, setOpenAreaRequest] = useState(false);
  const [selectedAreas, setSelectedAreas] = useState<OperationsArea[]>([]);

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

  const formatAccessLevel = (level: string) => {
    return level.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };
  
  const handleSave = async () => {
    if (!user || !firestore || !userProfile) return;
    if (displayName === userProfile.displayName) return;
    
    setIsSaving(true);
    try {
        if((user as User).displayName !== displayName) {
            await updateProfile((user as User), { displayName });
        }

        const userRef = doc(firestore, 'users', user.uid);
        await updateDoc(userRef, { displayName, updated_at: new Date().toISOString() });
        
        toast({
            title: 'Profile Updated',
            description: 'Your display name has been successfully updated.',
        });

    } catch (error: any) {
        if (error.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: doc(firestore, 'users', user.uid).path,
                operation: 'update',
                requestResourceData: { displayName },
            });
            errorEmitter.emit('permission-error', permissionError);
        } else {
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

  const handlePhotoUpdate = async () => {
    if (!user || !firestore || !storage) return;

    setIsUploading(true);
    let photoURL = newPhotoUrl;

    try {
        if (newPhotoFile) {
            // Upload file to Firebase Storage
            const filePath = `profile-images/${user.uid}/${newPhotoFile.name}`;
            const storageRef = ref(storage, filePath);
            await uploadBytes(storageRef, newPhotoFile);
            photoURL = await getDownloadURL(storageRef);
        }

        if (photoURL) {
            // Update Firebase Auth profile
            await updateProfile(user as User, { photoURL });
            // Update Firestore document
            const userRef = doc(firestore, 'users', user.uid);
            await updateDoc(userRef, { photoURL, updated_at: new Date().toISOString() });
            
            toast({
                title: 'Profile Picture Updated',
                description: 'Your new photo has been saved.',
            });
            setIsPhotoDialogOpen(false);
            setNewPhotoUrl('');
            setNewPhotoFile(null);
        }
    } catch (error: any) {
         if (error.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: doc(firestore, 'users', user.uid).path,
                operation: 'update',
                requestResourceData: { photoURL },
            });
            errorEmitter.emit('permission-error', permissionError);
        } else {
            toast({
                variant: 'destructive',
                title: 'Error updating photo',
                description: error.message,
            });
        }
    } finally {
        setIsUploading(false);
    }
  };

  const handleRequestPrivileges = () => {
    toast({
        title: 'Request Sent',
        description: 'Your request for higher data management privileges has been sent.',
    });
  };
    
  const handleRequestAreas = () => {
    if (selectedAreas.length === 0) {
        toast({
            variant: 'destructive',
            title: 'No Areas Selected',
            description: 'Please select at least one operational area.',
        });
        return;
    }
    toast({
        title: 'Request Sent',
        description: `Your request for the selected operational areas has been sent.`,
    });
    setSelectedAreas([]);
  };

  const canAccessReporting = userProfile && ['data-manager', 'data-admin', 'super-admin'].includes(userProfile.access_level);


  if (isLoading) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="flex items-center space-x-4 mb-8">
                    <Skeleton className="h-24 w-24 rounded-full" />
                    <div className="space-y-2">
                        <Skeleton className="h-8 w-48" />
                        <Skeleton className="h-5 w-64" />
                    </div>
                </div>
                <Skeleton className="h-64 w-full" />
                <Skeleton className="h-48 w-full" />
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
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
            <div className="relative group">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={userProfile.photoURL || ''} alt={userProfile.displayName || 'User'} />
                  <AvatarFallback className="text-3xl">{getInitials(userProfile.displayName)}</AvatarFallback>
                </Avatar>
                <Dialog open={isPhotoDialogOpen} onOpenChange={setIsPhotoDialogOpen}>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="icon" className="absolute bottom-0 right-0 rounded-full h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Upload className="h-4 w-4" />
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Update Profile Picture</DialogTitle>
                        </DialogHeader>
                         <Tabs defaultValue="url">
                            <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="url">From URL</TabsTrigger>
                                <TabsTrigger value="upload">Upload</TabsTrigger>
                            </TabsList>
                            <TabsContent value="url" className="pt-4">
                                <div className="space-y-2">
                                    <Label htmlFor="photoUrl">Image URL</Label>
                                    <div className="relative">
                                      <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                      <Input 
                                        id="photoUrl" 
                                        placeholder="https://example.com/image.png"
                                        value={newPhotoUrl}
                                        onChange={(e) => {
                                            setNewPhotoUrl(e.target.value);
                                            setNewPhotoFile(null);
                                        }}
                                        className="pl-10"
                                      />
                                    </div>
                                </div>
                            </TabsContent>
                            <TabsContent value="upload" className="pt-4">
                                 <div className="space-y-2">
                                    <Label htmlFor="photoFile">Upload File</Label>
                                    <Input 
                                      id="photoFile" 
                                      type="file"
                                      accept="image/png, image/jpeg, image/gif"
                                      onChange={(e) => {
                                        setNewPhotoFile(e.target.files ? e.target.files[0] : null);
                                        setNewPhotoUrl('');
                                      }}
                                    />
                                </div>
                            </TabsContent>
                        </Tabs>
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button variant="ghost">Cancel</Button>
                            </DialogClose>
                            <Button onClick={handlePhotoUpdate} disabled={isUploading || (!newPhotoUrl && !newPhotoFile)}>
                                {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                {isUploading ? 'Saving...' : 'Save Photo'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
            <div>
              <h1 className="text-3xl font-bold font-headline">{userProfile.displayName}</h1>
              <p className="text-muted-foreground">{userProfile.email}</p>
            </div>
          </div>
            <Card>
                <CardHeader>
                    <CardTitle>Your Role & Permissions</CardTitle>
                    <CardDescription>Your current system access and operational areas.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                     <div className="space-y-2">
                        <h3 className="font-semibold flex items-center gap-2"><UserCheck className="h-5 w-5 text-primary"/>Access Level</h3>
                        <Badge variant="secondary" className="text-base">{formatAccessLevel(userProfile.access_level)}</Badge>
                     </div>
                     <div className="space-y-2">
                        <h3 className="font-semibold flex items-center gap-2"><Briefcase className="h-5 w-5 text-primary"/>Operational Areas</h3>
                        <div className="flex flex-wrap gap-2">
                        {userProfile.operations_area.map(area => (
                            <Badge key={area} variant="secondary" className="capitalize text-base">{area}</Badge>
                        ))}
                        </div>
                    </div>
                </CardContent>
                 <CardFooter className="flex-wrap gap-4">
                    <Dialog>
                        <DialogTrigger asChild><Button variant="outline"><ShieldQuestion className="mr-2 h-4 w-4"/>Request Access Level Change</Button></DialogTrigger>
                        <DialogContent>
                             <DialogHeader>
                                <DialogTitle>Request Access Level Change</DialogTitle>
                                <p className="text-sm text-muted-foreground pt-2">This will send a notification to the system administrators for review. Please provide a justification for this change.</p>
                            </DialogHeader>
                            <Textarea placeholder="Justification..." />
                            <DialogFooter>
                                <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
                                <Button onClick={handleRequestPrivileges}>Submit Request</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                    
                    <Popover open={openAreaRequest} onOpenChange={setOpenAreaRequest}>
                        <PopoverTrigger asChild>
                            <Button variant="outline"><Briefcase className="mr-2 h-4 w-4"/>Request Area Access</Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <Command>
                                <CommandInput placeholder="Search areas..." />
                                <CommandList>
                                    <CommandEmpty>No area found.</CommandEmpty>
                                    <CommandGroup>
                                        {ALL_OPERATIONS_AREAS.filter(area => !userProfile.operations_area.includes(area)).map((area) => (
                                            <CommandItem
                                                key={area}
                                                onSelect={() => {
                                                    const newSelection = selectedAreas.includes(area)
                                                        ? selectedAreas.filter(a => a !== area)
                                                        : [...selectedAreas, area];
                                                    setSelectedAreas(newSelection);
                                                }}
                                            >
                                                <Check className={cn("mr-2 h-4 w-4", selectedAreas.includes(area) ? "opacity-100" : "opacity-0")} />
                                                <span className="capitalize">{area}</span>
                                            </CommandItem>
                                        ))}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                             <div className="p-2 border-t">
                                <Button className="w-full" onClick={handleRequestAreas} disabled={selectedAreas.length === 0}>Request Access to {selectedAreas.length} Area(s)</Button>
                            </div>
                        </PopoverContent>
                    </Popover>
                    {canAccessReporting && (
                        <Button asChild>
                            <Link href="/reports">
                                <LineChart className="mr-2 h-4 w-4" />
                                Access Reporting
                            </Link>
                        </Button>
                    )}
                </CardFooter>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><UserCog className="h-5 w-5 text-primary" /> My Personal Automations</CardTitle>
                    <CardDescription>Automations you have created or customized for your personal workflow.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoadingPersonal ? (
                         <div className="space-y-3">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    ) : personalTools && personalTools.length > 0 ? (
                        <div className="space-y-3">
                            {personalTools.map(tool => (
                                <Link key={tool.id} href={`/tool/${tool.id}?personal=true`} className="block group">
                                    <div className="border rounded-lg p-3 flex justify-between items-center transition-colors hover:bg-muted/50 hover:border-primary/50">
                                        <div>
                                            <p className="font-semibold">{tool.name}</p>
                                            <p className="text-sm text-muted-foreground">{tool.description}</p>
                                        </div>
                                        <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground text-center py-4 border-2 border-dashed rounded-lg">
                            You haven't created any personal automations yet.
                        </p>
                    )}
                </CardContent>
            </Card>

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
              <Button onClick={handleSave} disabled={isSaving || displayName === userProfile.displayName}>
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
