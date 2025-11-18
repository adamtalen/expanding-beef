
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { Tool, UserProfile } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { getIcon } from '@/lib/get-icon';
import { getOperationIcon } from '@/lib/get-operation-icon';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { Upload, FileUp, Sparkles, CheckCircle, Coins } from 'lucide-react';

interface ToolInterfaceProps {
  tool: Tool;
  userProfile: UserProfile;
}

export function SubmitWorkflowInterface({ tool, userProfile }: ToolInterfaceProps) {
    const { toast } = useToast();
    const Icon = getIcon(tool.iconName);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [fileName, setFileName] = useState('');
    const [isDragging, setIsDragging] = useState(false);

    const form = useForm({
        defaultValues: {
            workflowTitle: '',
            workflowDescription: '',
            endUserResultsOutcome: '',
        }
    });

    const processFile = (file: File | undefined | null) => {
        if (file) {
          if (file.type !== 'application/json') {
            toast({
              variant: 'destructive',
              title: 'Invalid File Type',
              description: 'Please select a JSON file.',
            });
            return;
          }
          setSelectedFile(file);
          setFileName(file.name);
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
        e.stopPropagation();
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        processFile(e.dataTransfer.files?.[0]);
    };
    
    const onSubmit = (data: any) => {
        if (!selectedFile) {
            toast({
                variant: 'destructive',
                title: 'No File Selected',
                description: 'Please upload your workflow JSON file.',
            });
            return;
        }
        console.log('Form data submitted:', data);
        console.log('File submitted:', selectedFile);
        
        toast({
            title: 'Workflow Submitted!',
            description: "Thank you for your submission. The AI Automations Team will review it shortly.",
        });
        setIsSubmitted(true);
        form.reset();
        setSelectedFile(null);
        setFileName('');
    };

    return (
        <div className="grid gap-8 md:grid-cols-3">
            <div className="md:col-span-1">
                <Card className="sticky top-24">
                    <CardHeader className="flex flex-row items-start gap-4">
                        <div className="bg-primary/10 p-3 rounded-lg">{Icon && <Icon className="h-8 w-8 text-primary" />}</div>
                        <div className="flex-1">
                            <CardTitle className="text-2xl font-headline">{tool.name}</CardTitle>
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                               <Badge variant="secondary">{tool.category.replace(/([A-Z])/g, ' $1').trim()}</Badge>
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
                        <CardTitle className="font-headline">Submit Your Workflow</CardTitle>
                        <CardDescription>Fill out the details below and upload your JSON workflow file.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {isSubmitted ? (
                             <Alert variant="default" className="border-green-500 text-green-700">
                                <CheckCircle className="h-4 w-4 !text-green-500" />
                                <AlertTitle className="text-green-800">Submission Received</AlertTitle>
                                <AlertDescription>Thank you! Your workflow has been submitted for review. The team will get back to you after evaluation.</AlertDescription>
                            </Alert>
                        ) : (
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                <FormField control={form.control} name="workflowTitle" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Workflow Title</FormLabel>
                                        <FormControl><Input placeholder="e.g., Automated Social Media Poster" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}/>

                                <FormField control={form.control} name="workflowDescription" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Workflow Description</FormLabel>
                                        <FormControl><Textarea placeholder="Describe what your workflow does, its inputs, and its purpose." className="min-h-[100px]" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}/>
                                
                                <FormField control={form.control} name="endUserResultsOutcome" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>End User Results Outcome</FormLabel>
                                        <FormControl><Textarea placeholder="Describe what the end user will see or receive as a result of running this workflow." className="min-h-[100px]" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}/>
                                
                                <FormItem>
                                    <FormLabel>Workflow File</FormLabel>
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
                                        <p className="font-semibold mb-2">Drag & drop your JSON here</p>
                                        <p className="text-muted-foreground text-sm mb-4">or</p>
                                        <Button asChild variant="outline">
                                            <label htmlFor="workflow-file" className="cursor-pointer">
                                                <FileUp className="mr-2 h-4 w-4" />
                                                Choose File
                                            </label>
                                        </Button>
                                        <Input id="workflow-file" type="file" className="hidden" accept="application/json" onChange={handleFileChange} />
                                        {fileName && <p className="text-sm text-muted-foreground mt-4 truncate">Selected: {fileName}</p>}
                                    </div>
                                </FormItem>

                                <Button type="submit" size="lg"><Sparkles className="mr-2 h-4 w-4" /> Submit for Review</Button>
                            </form>
                        </Form>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
