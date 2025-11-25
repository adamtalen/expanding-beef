
'use client';

import { useState, useEffect } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Coins, Sparkles, Loader2, PlusCircle, Trash2, FileUp, Upload, Mail } from 'lucide-react';
import type { Tool, UserProfile } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '../ui/badge';
import { getIcon } from '@/lib/get-icon';
import { qualifyLead } from '@/ai/flows/qualify-lead-flow';
import { useUser, useFirestore } from '@/firebase';
import { logTransaction } from '@/services/transactions';
import { getOperationIcon } from '@/lib/get-operation-icon';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '../ui/tooltip';
import { cn } from '@/lib/utils';
import { Alert, AlertTitle, AlertDescription } from '../ui/alert';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '../ui/skeleton';


interface ToolInterfaceProps {
  tool: Tool;
  userProfile: UserProfile | null;
}

const formSchema = z.object({
  linkedinUrls: z.array(z.object({ value: z.string().optional() })).optional(),
  criteria: z.string().min(10, {
    message: 'Qualification criteria must be at least 10 characters.',
  }),
});

type LoadingState = 'idle' | 'executing';

export function SalesLeadQualifierInterface({ tool, userProfile }: ToolInterfaceProps) {
  const { user } = useUser();
  const firestore = useFirestore();

  const [loadingState, setLoadingState] = useState<LoadingState>('idle');
  const [output, setOutput] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [emailResults, setEmailResults] = useState(false);
  const [notificationEmail, setNotificationEmail] = useState('');
  const { toast } = useToast();
  const Icon = getIcon(tool.iconName);
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      linkedinUrls: [{ value: '' }],
      criteria: '',
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "linkedinUrls",
  });
  
  useEffect(() => {
    if (userProfile?.email) {
        setNotificationEmail(userProfile.email);
    }
  }, [userProfile]);
  
  if (!userProfile) {
    return <Skeleton className="h-96 w-full" />;
  }

  const processFile = (file: File | undefined | null) => {
    if (file) {
      if (file.type !== 'text/csv') {
        toast({
          variant: 'destructive',
          title: 'Invalid File Type',
          description: 'Please select a CSV file.',
        });
        return;
      }
      setSelectedFile(file);
      setFileName(file.name);
      setEmailResults(true); // Automatically toggle on when a CSV is added
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    processFile(event.target.files?.[0]);
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); };
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    processFile(e.dataTransfer.files?.[0]);
  };

  const parseCsv = (file: File): Promise<string[]> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            const text = event.target?.result as string;
            const rows = text.split(/\r?\n/);
            const header = rows[0].split(',').map(h => h.trim());
            const profileIndex = header.indexOf('LinkinProfile');

            if (profileIndex === -1) {
                return reject(new Error('CSV must have a column named "LinkinProfile".'));
            }

            const urls = rows.slice(1)
                .map(row => row.split(',')[profileIndex]?.trim())
                .filter(url => url); // Filter out empty or undefined URLs
            resolve(urls);
        };
        reader.onerror = () => {
            reject(new Error('Failed to read the file.'));
        };
        reader.readAsText(file);
    });
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!firestore || !userProfile || !user) {
      toast({ variant: 'destructive', title: 'User Error', description: 'User data is missing.' });
      return;
    }

    let urls: string[] = values.linkedinUrls?.map(item => item.value).filter((value): value is string => !!value) || [];

    if (selectedFile) {
        try {
            const csvUrls = await parseCsv(selectedFile);
            urls = [...urls, ...csvUrls];
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'CSV Error', description: error.message });
            return;
        }
    }
    
    // Remove duplicates
    urls = [...new Set(urls)];

    if (urls.length === 0) {
      toast({ variant: 'destructive', title: 'No Input Provided', description: 'Please provide at least one LinkedIn URL or upload a CSV file.' });
      return;
    }

    setLoadingState('executing');
    setOutput('');

    let runId;
    const submissionData = { 
        linkedinUrls: urls, 
        criteria: values.criteria,
    };
    try {
      const timestamp = new Date().toISOString();
      runId = await logTransaction(firestore, userProfile, tool, submissionData, {});
      
      const result = await qualifyLead({
        ...submissionData,
        userId: user.uid,
        runId,
        toolName: tool.name,
        timestamp,
        notificationEmail: emailResults ? notificationEmail : undefined,
      });

      setOutput(result);
      if (runId) {
        await logTransaction(firestore, userProfile, tool, submissionData, result, runId);
      }

      toast({
        title: 'Execution Successful',
        description: `You earned ${tool.coin_cost} coins for qualifying ${urls.length} lead(s)!`,
      });
    } catch (error: any) {
      console.error('An error occurred:', error);
      toast({ variant: 'destructive', title: 'An Error Occurred', description: error.message || 'Something went wrong.' });
    } finally {
      setLoadingState('idle');
    }
  }

  return (
    <div className="grid gap-8 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card className="sticky top-24">
          <CardHeader className="flex flex-row items-start gap-4">
            <div className="bg-primary/10 p-3 rounded-lg">
              {Icon ? <Icon className="h-8 w-8 text-primary" /> : null}
            </div>
            <div className="flex-1">
              <CardTitle className="text-2xl font-headline">{tool.name}</CardTitle>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                    <TooltipProvider>
                    {tool.operations_area.map(area => {
                        const OpIcon = getOperationIcon(area);
                        return (
                        <Tooltip key={area}>
                            <TooltipTrigger>
                                <Badge variant="outline" className="flex items-center gap-1.5 capitalize">
                                    <OpIcon className="h-3.5 w-3.5" />
                                    <span>{area}</span>
                                </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p className="capitalize">{area}</p>
                            </TooltipContent>
                        </Tooltip>
                        );
                    })}
                    </TooltipProvider>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{tool.longDescription}</p>
            <div className="mt-4 pt-4 border-t">
                 <div className="flex items-center justify-between text-lg font-semibold">
                    <span>User Earns</span>
                    <div className="flex items-center gap-2">
                        <Coins className="h-5 w-5 text-amber-500" />
                        <span>{tool.coin_cost} Coins</span>
                    </div>
                 </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="md:col-span-2 space-y-8">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Tool Interface</CardTitle>
            <CardDescription>Provide lead details manually or via CSV to run the qualification.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                
                {/* Multiple URL Inputs */}
                <div className="space-y-4">
                  <FormLabel>LinkedIn Profile URLs</FormLabel>
                  {fields.map((field, index) => (
                    <FormField
                      key={field.id}
                      control={form.control}
                      name={`linkedinUrls.${index}.value`}
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center gap-2">
                            <FormControl>
                              <Input placeholder="https://www.linkedin.com/in/username" {...field} />
                            </FormControl>
                            <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} disabled={fields.length <= 1}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={() => append({ value: "" })}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add URL
                  </Button>
                </div>
                
                {/* CSV Upload */}
                <div className="space-y-2">
                    <Label htmlFor="csv-upload" className="font-medium">Or Upload CSV</Label>
                     <div
                        onDragEnter={handleDragEnter} onDragLeave={handleDragLeave}
                        onDragOver={handleDragOver} onDrop={handleDrop}
                        className={cn("border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center text-center transition-colors",
                            isDragging ? "border-primary bg-primary/10" : "border-input bg-background hover:border-primary/50")}>
                        <Upload className={cn("h-10 w-10 mb-3", isDragging ? "text-primary" : "text-muted-foreground")} />
                        <p className="font-semibold mb-2">Drag & drop your CSV here</p>
                        <p className="text-muted-foreground text-sm mb-3">or</p>
                        <Button asChild variant="outline" size="sm">
                            <label htmlFor="csv-upload" className="cursor-pointer">
                                <FileUp className="mr-2 h-4 w-4" />Choose File
                            </label>
                        </Button>
                        <Input id="csv-upload" type="file" className="hidden" accept=".csv" onChange={handleFileChange} />
                         {fileName && <p className="text-sm text-muted-foreground mt-3 truncate">Selected: {fileName}</p>}
                    </div>
                     <Alert variant="default" className="mt-2 text-sm">
                        <AlertTitle className="text-sm font-semibold">CSV Format</AlertTitle>
                        <AlertDescription>Your CSV must have one column with the exact header: <code className="font-semibold bg-muted px-1 py-0.5 rounded">LinkinProfile</code>.</AlertDescription>
                    </Alert>
                </div>

                {/* Criteria Input */}
                <FormField
                  control={form.control}
                  name="criteria"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Qualification Criteria</FormLabel>
                      <FormControl>
                        <Textarea placeholder={tool.placeholder} className="min-h-[100px]" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Email Results Toggle */}
                <div className="flex items-center space-x-2">
                    <Switch
                        id="email-results-toggle"
                        checked={emailResults}
                        onCheckedChange={setEmailResults}
                    />
                    <Label htmlFor="email-results-toggle" className="cursor-pointer">
                        Email results in CSV file
                    </Label>
                </div>
                
                {/* Conditional Email Input */}
                {emailResults && (
                    <div className="space-y-2 animate-in fade-in-0 slide-in-from-top-4 duration-300">
                        <Label htmlFor="notification-email" className="font-medium">
                            Output will also be emailed: (your default email, or change email address)
                        </Label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                            <Input
                                id="notification-email"
                                type="email"
                                placeholder="Defaults to your account email"
                                value={notificationEmail}
                                onChange={(e) => setNotificationEmail(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </div>
                )}
                
                <Button type="submit" size="lg" disabled={loadingState !== 'idle'}>
                  {loadingState === 'executing' ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Qualifying...</>
                  ) : (
                    <><Sparkles className="mr-2 h-4 w-4" /> Run Qualifier</>
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {(loadingState === 'executing' || output) && (
          <Card>
            <CardHeader><CardTitle className="font-headline">Qualification Result</CardTitle></CardHeader>
            <CardContent>
              {loadingState === 'executing' && (
                <div className="flex items-center justify-center p-8 text-muted-foreground">
                  <Loader2 className="mr-3 h-6 w-6 animate-spin" />
                  <span>Contacting AIServices, please wait...</span>
                </div>
              )}
              {output && (
                <div className="p-4 bg-secondary/50 rounded-md">
                  <pre className="whitespace-pre-wrap font-sans text-sm text-foreground">{output}</pre>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

    
