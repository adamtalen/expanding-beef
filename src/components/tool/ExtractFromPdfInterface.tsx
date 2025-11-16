'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { Coins, Sparkles, Loader2, AlertTriangle, FileUp, Upload, Mail, CreditCard } from 'lucide-react';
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
import { useUser, useFirestore, useDoc } from '@/firebase';
import { Label } from '../ui/label';
import { logTransaction } from '@/services/transactions';

interface ToolInterfaceProps {
  tool: Tool;
}

type LoadingState = 'idle' | 'executing';

export function ExtractFromPdfInterface({ tool }: ToolInterfaceProps) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { data: userProfile } = useDoc<UserProfile>(user ? `users/${user.uid}` : null);
  const [loadingState, setLoadingState] = useState<LoadingState>('idle');
  const [output, setOutput] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [notificationEmail, setNotificationEmail] = useState('');
  const { toast } = useToast();
  const Icon = getIcon(tool.iconName);
  const { handleSubmit, setValue, formState: { errors } } = useForm();
  const stripePaymentLink = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK;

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
    if (!tool.webhookUrl || !firestore || !userProfile || !user) {
      toast({
        variant: 'destructive',
        title: 'Configuration Error',
        description: 'The tool is not configured correctly or user data is missing.',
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
    
    if ((userProfile.credits || 0) < tool.price) {
        toast({
            variant: "destructive",
            title: "Insufficient Credits",
            description: `You need ${tool.price} credits to use this tool, but you only have ${userProfile.credits || 0}.`,
        });
        return;
    }


    setLoadingState('executing');
    setOutput('');

    try {
      const pdfDataUri = await fileToDataUri(selectedFile);
      const emailToSend = notificationEmail || user?.email;
      const timestamp = new Date().toISOString();

      const inputs = {
          fileName: selectedFile.name,
          notificationEmail: emailToSend,
      };

      // Log the transaction and get the runId
      const runId = await logTransaction(firestore, userProfile, tool, inputs, {});
      
      const result = await extractFromPdf({
        pdfDataUri,
        webhookUrl: tool.webhookUrl,
        userEmail: emailToSend,
        runId,
        toolName: tool.name,
        timestamp,
      });

      setOutput(result);
      // Update the transaction with the output
      await logTransaction(firestore, userProfile, tool, inputs, result);


      toast({
        title: 'Extraction Successful',
        description: `${tool.price} credits have been deducted. The result will be sent to your email.`,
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

  const hasSufficientCredits = userProfile ? (userProfile.credits || 0) >= tool.price : false;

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
              <Badge variant="secondary" className="mt-1">{tool.category}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{tool.longDescription}</p>
            <div className="flex items-center gap-2 mt-4 text-lg font-semibold">
              <Coins className="h-5 w-5 text-amber-500" />
              <span>{tool.price} Credits per use</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="md:col-span-2 space-y-8">
        {!tool.webhookUrl ? (
           <Alert variant="destructive">
             <AlertTriangle className="h-4 w-4" />
             <AlertTitle>Configuration Error</AlertTitle>
             <AlertDescription>
               This tool is missing its connected URL. Please contact support or an administrator.
             </AlertDescription>
           </Alert>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Tool Interface</CardTitle>
              <CardDescription>Upload a PDF file to extract its contents.</CardDescription>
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
                        />
                         {fileName && <p className="text-sm text-muted-foreground mt-4 truncate">Selected: {fileName}</p>}
                         <p className="text-xs text-muted-foreground mt-2">Maximum 12Mb PDF file size</p>
                    </div>
                    {errors.pdfFile && <p className="text-sm font-medium text-destructive">{errors.pdfFile.message as string}</p>}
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
                            value={notificationEmail}
                            onChange={(e) => setNotificationEmail(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </div>


                <Button type="submit" size="lg" disabled={loadingState !== 'idle' || !selectedFile || !userProfile || !hasSufficientCredits}>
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
                   {!hasSufficientCredits && userProfile && user && stripePaymentLink && (
                        <Alert variant="destructive" className="mt-4">
                            <AlertTriangle className="h-4 w-4" />
                            <AlertTitle>Insufficient Credits</AlertTitle>
                            <AlertDescription>
                                You do not have enough credits to run this tool.
                                <Button asChild variant="link" className="p-0 h-auto ml-1">
                                    <Link href={`${stripePaymentLink}?client_reference_id=${user.uid}`}>
                                        Purchase more credits.
                                    </Link>
                                </Button>
                            </AlertDescription>
                        </Alert>
                    )}
              </form>
            </CardContent>
          </Card>
        )}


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
