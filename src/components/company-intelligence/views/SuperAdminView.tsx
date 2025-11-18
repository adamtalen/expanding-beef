
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { collection, doc, setDoc, query } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { createFilestore } from '@/ai/flows/create-filestore-flow';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Loader2, PlusCircle, Server, CheckCircle, AlertCircle, ChevronRight } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

import type { UserProfile, OperationsArea, CompanyIntelligenceStore, MetadataSchema } from "@/lib/types";
import { ALL_OPERATIONS_AREAS } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Skeleton } from '@/components/ui/skeleton';
import { CreateFilestoreOutput } from '@/ai/flows/create-filestore-types';

interface SuperAdminViewProps {
  userProfile: UserProfile;
}

const formSchema = z.object({
  name: z.string().min(3, { message: 'Filestore name must be at least 3 characters.' }),
  description: z.string().min(10, { message: 'Description must be at least 10 characters.' }),
  operations_area: z.enum(ALL_OPERATIONS_AREAS),
  schemaId: z.string().min(1, { message: "You must select a metadata schema." }),
});

function FilestoreList() {
    const firestore = useFirestore();
    const filestoresCollectionRef = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'company_intelligence');
    }, [firestore]);

    const { data: filestores, isLoading } = useCollection<CompanyIntelligenceStore>(filestoresCollectionRef);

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
                    Get started by creating a new filestore using the form above.
                </AlertDescription>
            </Alert>
        )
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
                            <div className="text-xs text-muted-foreground mt-4">
                                <p><strong>Operational Area:</strong> <span className="capitalize">{store.operations_area}</span></p>
                            </div>
                        </CardContent>
                    </Card>
                </Link>
            ))}
        </div>
    );
}


export default function SuperAdminView({ userProfile }: SuperAdminViewProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [responseOutput, setResponseOutput] = useState<{ type: 'success' | 'error'; data: CreateFilestoreOutput | null; message: string; } | null>(null);
  const { toast } = useToast();
  const firestore = useFirestore();
  
  const schemasQuery = useMemoFirebase(() => {
      if (!firestore) return null;
      return query(collection(firestore, 'metadata_schemas'));
  }, [firestore]);
  const { data: schemas, isLoading: isLoadingSchemas } = useCollection<MetadataSchema>(schemasQuery);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      description: '',
      schemaId: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setResponseOutput(null);
    if (!firestore) {
      toast({ variant: 'destructive', title: 'Error', description: "Firestore not available." });
      setIsSubmitting(false);
      return;
    }

    try {
      // 1. Call the webhook via Genkit flow
      const webhookResponse = await createFilestore({ displayName: values.name });
      
      if (!webhookResponse || !webhookResponse.fileSearchStoreId || !webhookResponse.fileSearchStoreName) {
        throw new Error('Invalid response from filestore creation service.');
      }
      
      // 2. Save the result to Firestore
      const filestoreRef = doc(collection(firestore, 'company_intelligence'));
      const now = new Date().toISOString();

      const newFilestore: CompanyIntelligenceStore = {
        id: filestoreRef.id,
        name: values.name,
        description: values.description,
        operations_area: values.operations_area,
        fileSearchStoreId: webhookResponse.fileSearchStoreId,
        fileSearchStoreName: webhookResponse.fileSearchStoreName,
        schemaId: values.schemaId,
        // guardrailOverrides can be added later by data managers
        creator_uid: userProfile.uid,
        created_at: now,
        updated_at: now,
      };

      await setDoc(filestoreRef, newFilestore).catch(serverError => {
        const permissionError = new FirestorePermissionError({
            path: filestoreRef.path,
            operation: 'create',
            requestResourceData: newFilestore,
        });
        errorEmitter.emit('permission-error', permissionError);
        throw permissionError;
      });

      setResponseOutput({
        type: 'success',
        data: webhookResponse,
        message: `Filestore "${values.name}" created successfully.`
      });
      toast({
        title: 'Filestore Created!',
        description: `"${values.name}" has been successfully created.`,
      });
      form.reset();

    } catch (error: any) {
      console.error("Filestore creation failed:", error);
      setResponseOutput({
        type: 'error',
        data: null,
        message: error.message || 'An unexpected error occurred during filestore creation.'
      });
      toast({
        variant: 'destructive',
        title: 'Creation Failed',
        description: error.message || 'An unexpected error occurred.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }


  return (
    <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Create New Filestore</CardTitle>
                    <CardDescription>
                        Define a new filestore for an operational area. This will create a new knowledge source.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Filestore Name</FormLabel>
                            <FormControl>
                                <Input placeholder="e.g., CRM Sales Data" {...field} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                        <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                                <Textarea
                                placeholder="Describe the purpose and contents of this filestore."
                                className="min-h-[100px]"
                                {...field}
                                />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                        <FormField
                          control={form.control}
                          name="operations_area"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Operational Area</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select an operational area" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {ALL_OPERATIONS_AREAS.map(area => (
                                    <SelectItem key={area} value={area} className="capitalize">{area}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="schemaId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Metadata Schema</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoadingSchemas}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder={isLoadingSchemas ? "Loading schemas..." : "Select a schema..."} />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {schemas?.map(schema => (
                                    <SelectItem key={schema.id} value={schema.id}>{schema.name}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button type="submit" size="lg" disabled={isSubmitting}>
                        {isSubmitting ? (
                            <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Creating...
                            </>
                        ) : (
                            <>
                            <PlusCircle className="mr-2 h-4 w-4" /> Create Filestore
                            </>
                        )}
                        </Button>
                    </form>
                    </Form>
                </CardContent>
            </Card>

            {responseOutput && (
                <Card>
                    <CardHeader>
                        <CardTitle className="font-headline flex items-center gap-2">
                        {responseOutput.type === 'success' ? <CheckCircle className="text-green-500" /> : <AlertCircle className="text-destructive" />}
                        Webhook Response
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Alert variant={responseOutput.type === 'success' ? 'default' : 'destructive'}>
                            <AlertTitle>{responseOutput.type === 'success' ? 'Success!' : 'Error'}</AlertTitle>
                            <AlertDescription>{responseOutput.message}</AlertDescription>
                        </Alert>
                        {responseOutput.type === 'success' && responseOutput.data && (
                            <div className="text-xs text-muted-foreground bg-secondary/50 p-3 rounded-md space-y-1">
                                <p><strong>Filestore ID:</strong> {responseOutput.data.fileSearchStoreId}</p>
                                <p><strong>Filestore Name:</strong> {responseOutput.data.fileSearchStoreName}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="font-headline">Existing Filestores</CardTitle>
                <CardDescription>
                    Manage filestores across the organization. Click a filestore to manage it.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <FilestoreList />
            </CardContent>
        </Card>
    </div>
  );
}
