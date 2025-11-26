
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Sparkles, Loader2, FileUp, Upload, Mail, Coins, ShieldAlert, Info } from 'lucide-react';
import type { Tool, UserProfile } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '../ui/badge';
import { getIcon } from '@/lib/get-icon';
import { extractFromPdf } from '@/ai/flows/extract-from-pdf-flow';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Input } from '../ui/input';
import { cn } from '@/lib/utils';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { Label } from '../ui/label';
import { logTransaction } from '@/services/transactions';
import { doc } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';
import { getOperationIcon } from '@/lib/get-operation-icon';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '../ui/tooltip';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';

interface ToolInterfaceProps {
  tool: Tool;
  userProfile: UserProfile;
}

type LoadingState = 'idle' | 'executing';
type ActionType = 'extract' | 'summarize' | 'both';

export function ExtractFromPdfInterface({ tool, userProfile }: ToolInterfaceProps) {
  const { user } = useUser();
  const firestore = useFirestore();
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  const [loadingState, setLoadingState] = useState<LoadingState>('idle');
  const [output, setOutput] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [notificationEmail, setNotificationEmail] = useState<string | null>(null);
  const [selectedAction, setSelectedAction] = useState<ActionType>('extract');
  const { toast } = useToast();
  const Icon = getIcon(tool.iconName);
  const { handleSubmit, setValue, formState: { errors } } = useForm();

  useEffect(() => {
    if (user?.email) {
        setNotificationEmail(user.email);
    }
  }, [user]);

  const processFile = (file: File | undefined | null) => {
    if (file) {
      if (file.type !== 'application/pdf') {
        toast({
          variant: 'destructive',
          title: 'Invalid File Type',
          description: 'Please select a PDF file.',
        });
        return;
      }
      setSelectedFile(file);
      setFileName(file.name);
      setValue('pdfFile', file);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    processFile(event.target.files?.[0]);
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation(); // Necessary to allow drop
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    processFile(e.dataTransfer.files?.[0]);
  };

  const fileToDataUri = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  async function onSubmit() {
    if (!firestore || !userProfile || !user) {
      toast({
        variant: 'destructive',
        title: 'User Error',
        description: 'User data is missing or not loaded.',
      });
      return;
    }
    if (!selectedFile) {
        toast({
            variant: 'destructive',
            title: 'No File Selected',
            description: 'Please upload a PDF file to continue.',
        });
        return;
    }

    setLoadingState('executing');
    setOutput('');
    
    let runId;
    try {
      const pdfDataUri = await fileToDataUri(selectedFile);
      const emailToSend = notificationEmail || user?.email || undefined;
      const timestamp = new Date().toISOString();

      const inputs = {
          fileName: selectedFile.name,
          notificationEmail: emailToSend,
          action: selectedAction,
      };

      // Log the transaction, get the runId, and add coins
      runId = await logTransaction(firestore, userProfile, tool, inputs, {});
      
      const result = await extractFromPdf({
        pdfDataUri,
        action: selectedAction,
        userEmail: emailToSend,
        runId,
        toolName: tool.name,
        timestamp,
        userId: user.uid,
      });

      setOutput(result);
      // Update the transaction with the output
      if (runId) {
        await logTransaction(firestore, userProfile, tool, inputs, result, runId);
      }

      toast({
        title: 'Extraction Successful',
        description: `You earned ${tool.coin_cost} coins! The result will also be sent to your email.`,
      });
    } catch (error: any) {
      console.error('An error occurred:', error);
      toast({
        variant: 'destructive',
        title: 'An Error Occurred',
        description: error.message || 'Something went wrong. Please check the console for details.',
      });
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
              <CardDescription>Upload a PDF file to extract its contents or generate a summary.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="pdf-upload" className="font-medium">
                        PDF File
                    </Label>
                    <div
                        onDragEnter={handleDragEnter}
                        onDragLeave={handleDragLeave}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        className={cn(
                            "border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center text-center transition-colors",
                            isDragging ? "border-primary bg-primary/10" : "border-input bg-background hover:border-primary/50"
                        )}
                    >
                        <Upload className={cn("h-12 w-12 mb-4", isDragging ? "text-primary" : "text-muted-foreground")} />
                        <p className="font-semibold mb-2">
                            Drag & drop your PDF here
                        </p>
                        <p className="text-muted-foreground text-sm mb-4">or</p>
                        <Button asChild variant="outline">
                            <label htmlFor="pdf-upload" className="cursor-pointer">
                                <FileUp className="mr-2 h-4 w-4" />
                                Choose File
                            </label>
                        </Button>
                        <Input
                            id="pdf-upload"
                            type="file"
                            className="hidden"
                            accept="application/pdf"
                            onChange={handleFileChange}
                            disabled={isDemoMode}
                        />
                         {fileName && <p className="text-sm text-muted-foreground mt-4 truncate">Selected: {fileName}</p>}
                         <p className="text-xs text-muted-foreground mt-2">Maximum 12Mb PDF file size</p>
                    </div>
                    {errors.pdfFile && <p className="text-sm font-medium text-destructive">{errors.pdfFile.message as string}</p>}
                </div>
                
                <div className="space-y-2">
                    <Label htmlFor="action-select">Action</Label>
                    <Select onValueChange={(value: ActionType) => setSelectedAction(value)} value={selectedAction} disabled={isDemoMode}>
                        <SelectTrigger id="action-select">
                            <SelectValue placeholder="Select an action..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="extract">Extract all text</SelectItem>
                            <SelectItem value="summarize">Generate a summary from the PDF text</SelectItem>
                            <SelectItem value="both">Please provide both</SelectItem>
                        </SelectContent>
                    </Select>
                </div>


                <div className="space-y-2">
                    <Label htmlFor="notification-email" className="font-medium">
                        Output will also be emailed: (your default email, or change email address)
                    </Label>
                    <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                            id="notification-email"
                            type="email"
                            placeholder="Defaults to your account email"
                            value={notificationEmail || ''}
                            onChange={(e) => setNotificationEmail(e.target.value)}
                            className="pl-10"
                            disabled={isDemoMode}
                        />
                    </div>
                </div>

                {isDemoMode ? (
                    <Alert>
                        <Info className="h-4 w-4" />
                        <AlertTitle>Demo Mode</AlertTitle>
                        <AlertDescription>Tool execution is disabled in demo mode.</AlertDescription>
                    </Alert>
                ) : (
                    <Button type="submit" size="lg" disabled={loadingState !== 'idle' || !selectedFile}>
                        {loadingState === 'executing' ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Extracting Text...
                        </>
                        ) : (
                        <>
                            <Sparkles className="mr-2 h-4 w-4" /> Run Extractor
                        </>
                        )}
                    </Button>
                )}
              </form>
            </CardContent>
          </Card>


        {(loadingState === 'executing' || output) && (
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Extraction Result</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingState === 'executing' && (
                <div className="flex items-center justify-center p-8 text-muted-foreground">
                  <Loader2 className="mr-3 h-6 w-6 animate-spin" />
                  <span>Sending file to AIServices, please wait...</span>
                </div>
              )}
              {output && (
                <div className="p-4 bg-secondary/50 rounded-md max-h-96 overflow-y-auto">
                    <div
                        className="prose prose-sm dark:prose-invert max-w-none"
                        dangerouslySetInnerHTML={{ __html: output }}
                    />
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
