
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, updateProfile } from 'firebase/auth';
import { useAuth, useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { doc, setDoc } from 'firebase/firestore';

import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import type { UserProfile, OperationsArea } from '@/lib/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Check, ChevronsUpDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '../ui/command';
import { cn } from '@/lib/utils';
import { Badge } from '../ui/badge';
import { ALL_OPERATIONS_AREAS } from '@/lib/types';

const formSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email.' }),
  password: z.string().min(8, { message: 'Password must be at least 8 characters.' }),
  name: z.string().min(1, { message: 'Name is required.' }),
  operations_area: z.array(z.string()).min(1, { message: 'Please select at least one operational area.' }),
});

export function SignupForm() {
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [open, setOpen] = useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
      name: '',
      operations_area: [],
    },
  });

  const createUserProfileDocument = (user: { uid: string; email: string | null; displayName: string | null; photoURL: string | null; }, data: { operations_area: OperationsArea[] }) => {
    if (!firestore) return;
    const userRef = doc(firestore, 'users', user.uid);
    
    const now = new Date().toISOString();
    const userDoc: UserProfile = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      coins: 2000, 
      access_level: 'data-user',
      operations_area: data.operations_area,
      created_at: now,
      updated_at: now,
    };

    setDoc(userRef, userDoc, { merge: true }).catch(async (serverError) => {
      const permissionError = new FirestorePermissionError({
        path: userRef.path,
        operation: 'create',
        requestResourceData: userDoc
      });
      errorEmitter.emit('permission-error', permissionError);
    });
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      await updateProfile(userCredential.user, { displayName: values.name });
      
      const userForProfile = {
        uid: userCredential.user.uid,
        email: userCredential.user.email,
        displayName: values.name,
        photoURL: userCredential.user.photoURL
      };

      createUserProfileDocument(userForProfile, { operations_area: values.operations_area as OperationsArea[] });
      
      router.push('/dashboard');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Sign-up Error',
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  }
  
  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      // For Google Sign in, we can't ask for operational areas upfront,
      // so we assign all as a default. They can change it in their profile later.
      createUserProfileDocument(result.user, { operations_area: ALL_OPERATIONS_AREAS });
      router.push('/dashboard');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Google Sign-In Error',
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  }

  const selectedAreas = form.watch('operations_area');

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                    <Input placeholder="John Doe" {...field} />
                </FormControl>
                <FormMessage />
                </FormItem>
            )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder="name@example.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input type="password" placeholder="••••••••" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="operations_area"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Operational Areas</FormLabel>
                 <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                        <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        className="w-full justify-between h-auto"
                        >
                        <div className="flex gap-1 flex-wrap">
                            {selectedAreas.length > 0 ? selectedAreas.map(area => (
                                <Badge variant="secondary" key={area}>{area}</Badge>
                            )) : "Select areas..."}
                        </div>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                        <Command>
                            <CommandInput placeholder="Search areas..." />
                            <CommandList>
                                <CommandEmpty>No area found.</CommandEmpty>
                                <CommandGroup>
                                    {['All', ...ALL_OPERATIONS_AREAS].map((area) => (
                                        <CommandItem
                                            key={area}
                                            onSelect={() => {
                                                if (area === 'All') {
                                                    const allSelected = selectedAreas.length === ALL_OPERATIONS_AREAS.length;
                                                    form.setValue('operations_area', allSelected ? [] : ALL_OPERATIONS_AREAS);
                                                } else {
                                                    const currentAreas = form.getValues('operations_area');
                                                    const newAreas = currentAreas.includes(area)
                                                        ? currentAreas.filter(a => a !== area)
                                                        : [...currentAreas, area];
                                                    form.setValue('operations_area', newAreas);
                                                }
                                            }}
                                        >
                                            <Check
                                                className={cn(
                                                "mr-2 h-4 w-4",
                                                (area === 'All' && selectedAreas.length === ALL_OPERATIONS_AREAS.length) || selectedAreas.includes(area)
                                                    ? "opacity-100"
                                                    : "opacity-0"
                                                )}
                                            />
                                            {area}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </PopoverContent>
                </Popover>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? 'Creating Account...' : 'Create Account'}
        </Button>
      </form>
      <div className="relative my-6">
        <Separator />
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t"></span>
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
        </div>
      </div>
      <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={isLoading}>
         {/* Simple SVG for Google Icon */}
         <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512"><path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 126 23.4 172.9 61.9l-72.2 72.2C297.1 114.5 273.5 104 248 104c-73.8 0-134.3 60.5-134.3 135s60.5 135 134.3 135c84.3 0 115.7-64.2 120.7-98.6H248v-85.3h236.1c2.3 12.7 3.9 26.9 3.9 41.4z"></path></svg>
        Google
      </Button>
    </Form>
  );
}
