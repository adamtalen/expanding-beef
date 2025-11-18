
'use client';

import { useState, useEffect } from 'react';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { Mail, Send, CheckCircle, ChevronsUpDown, Check } from 'lucide-react';

interface ToolInterfaceProps {
  tool: Tool;
  userProfile: UserProfile;
}

const recipientSources = [ 'Recruitment Data', 'Candidate Applied', 'LinkedIn Prospecting List', 'Custom Prospecting or Industry List' ];
const recipientTypes = ['Warm', 'Cold', 'Both'];

export function TalentOutreachRequestInterface({ tool, userProfile }: ToolInterfaceProps) {
    const { toast } = useToast();
    const Icon = getIcon(tool.iconName);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [sourcesOpen, setSourcesOpen] = useState(false);

    const form = useForm({
        defaultValues: {
            recipient_sources: [] as string[],
            recipient_type: '',
            project_description: '',
            email: userProfile.email || '',
        }
    });

    useEffect(() => {
        form.reset({
            recipient_sources: [],
            recipient_type: '',
            project_description: '',
            email: userProfile.email || '',
        });
    }, [userProfile, form]);
    
    const onSubmit = (data: any) => {
        console.log('Form data submitted:', data);
        toast({
            title: 'Request Sent!',
            description: "The AI Automations Team will be in touch shortly. A copy of your request has been sent to your email.",
        });
        setIsSubmitted(true);
    };

    const selectedSources = form.watch('recipient_sources') || [];

    return (
        <div className="grid gap-8 md:grid-cols-3">
            <div className="md:col-span-1">
                <Card className="sticky top-24">
                    <CardHeader className="flex flex-row items-start gap-4">
                        <div className="bg-primary/10 p-3 rounded-lg">{Icon && <Icon className="h-8 w-8 text-primary" />}</div>
                        <div className="flex-1">
                            <CardTitle className="text-2xl font-headline">{tool.name}</CardTitle>
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                                <TooltipProvider>
                                    {tool.operations_area.map(area => {
                                        const OpIcon = getOperationIcon(area);
                                        return (
                                            <Tooltip key={area}>
                                                <TooltipTrigger><Badge variant="outline" className="flex items-center gap-1.5 capitalize"><OpIcon className="h-3.5 w-3.5" /><span>{area}</span></Badge></TooltipTrigger>
                                                <TooltipContent><p className="capitalize">{area}</p></TooltipContent>
                                            </Tooltip>
                                        );
                                    })}
                                </TooltipProvider>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent><p className="text-muted-foreground">{tool.longDescription}</p></CardContent>
                </Card>
            </div>
            <div className="md:col-span-2 space-y-8">
                <Card>
                    <CardHeader>
                        <CardTitle className="font-headline">Request a Custom Automation Build</CardTitle>
                        <CardDescription>Fill out the form below with your project requirements.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {isSubmitted ? (
                             <Alert variant="default" className="border-green-500 text-green-700">
                                <CheckCircle className="h-4 w-4 !text-green-500" />
                                <AlertTitle className="text-green-800">Request Sent Successfully</AlertTitle>
                                <AlertDescription>The AI Automations Team will review your submission and be in touch shortly. You've also been sent a copy of your request.</AlertDescription>
                            </Alert>
                        ) : (
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                <FormField control={form.control} name="recipient_sources" render={({ field }) => (
                                    <FormItem className="flex flex-col">
                                        <FormLabel>Recipient Sources</FormLabel>
                                        <Popover open={sourcesOpen} onOpenChange={setSourcesOpen}>
                                            <PopoverTrigger asChild><Button variant="outline" role="combobox" className="w-full justify-between h-auto"><div className="flex gap-1 flex-wrap">{selectedSources.length > 0 ? selectedSources.map(s => <Badge variant="secondary" key={s}>{s}</Badge>) : "Select sources..."}</div><ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" /></Button></PopoverTrigger>
                                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0"><Command><CommandInput placeholder="Search..." /><CommandList><CommandEmpty>No source found.</CommandEmpty><CommandGroup>{recipientSources.map(s => <CommandItem key={s} onSelect={() => { const newValues = selectedSources.includes(s) ? selectedSources.filter(v => v !== s) : [...selectedSources, s]; form.setValue('recipient_sources', newValues); }}><Check className={cn("mr-2 h-4 w-4", selectedSources.includes(s) ? "opacity-100" : "opacity-0")} />{s}</CommandItem>)}</CommandGroup></CommandList></Command></PopoverContent>
                                        </Popover>
                                        <FormMessage />
                                    </FormItem>
                                )}/>
                                <FormField control={form.control} name="recipient_type" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Are these warm or cold recipients?</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl><SelectTrigger><SelectValue placeholder="Select recipient type..." /></SelectTrigger></FormControl>
                                            <SelectContent>{recipientTypes.map(t => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}/>
                                <FormField control={form.control} name="project_description" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Project Description</FormLabel>
                                        <FormControl><Textarea placeholder="Describe the project, what content you want to deliver, and the general outcome." className="min-h-[120px]" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}/>
                                <FormField control={form.control} name="email" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Your Email</FormLabel>
                                        <div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><FormControl><Input type="email" className="pl-10" {...field} /></FormControl></div>
                                        <FormMessage />
                                    </FormItem>
                                )}/>
                                <Button type="submit" size="lg"><Send className="mr-2 h-4 w-4" /> Send Request</Button>
                            </form>
                        </Form>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
