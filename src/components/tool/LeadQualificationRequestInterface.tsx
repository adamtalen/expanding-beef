
'use client';

import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import type { Tool, UserProfile, OperationsArea } from '@/lib/types';
import { ALL_OPERATIONS_AREAS } from '@/lib/types';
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
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { Mail, Send, CheckCircle } from 'lucide-react';

interface ToolInterfaceProps {
  tool: Tool;
  userProfile: UserProfile;
}

const triggerOptions = [
    'Website Form', 
    'Email', 
    'Voice Call', 
    'SMS', 
    'WhatsApp Text', 
    'WhatsApp Voice', 
    'Data Updated in System'
];

export function LeadQualificationRequestInterface({ tool, userProfile }: ToolInterfaceProps) {
    const { toast } = useToast();
    const Icon = getIcon(tool.iconName);
    const [isSubmitted, setIsSubmitted] = useState(false);

    const form = useForm({
        defaultValues: {
            operations_area: userProfile.operations_area[0] || '',
            trigger: '',
            process_flow: '',
            email: userProfile.email || '',
        }
    });

    useEffect(() => {
        form.reset({
             operations_area: userProfile.operations_area[0] || '',
            trigger: '',
            process_flow: '',
            email: userProfile.email || '',
        });
    }, [userProfile, form]);

    const onSubmit = (data: any) => {
        console.log('Form data submitted:', data);
        // Here you would typically call a Genkit flow to send an email
        toast({
            title: 'Request Sent!',
            description: "The AI Automations Team will be in touch shortly. A copy of your request has been sent to your email.",
        });
        setIsSubmitted(true);
    };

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
                                                <TooltipContent><p className="capitalize">{area}</p></TooltipContent>
                                            </Tooltip>
                                        );
                                    })}
                                </TooltipProvider>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">{tool.longDescription}</p>
                    </CardContent>
                </Card>
            </div>
            <div className="md:col-span-2 space-y-8">
                <Card>
                    <CardHeader>
                        <CardTitle className="font-headline">Request a Custom Automation</CardTitle>
                        <CardDescription>Fill out the form below with your requirements.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {isSubmitted ? (
                            <Alert variant="default" className="border-green-500 text-green-700">
                                <CheckCircle className="h-4 w-4 !text-green-500" />
                                <AlertTitle className="text-green-800">Request Sent Successfully</AlertTitle>
                                <AlertDescription>
                                    The AI Automations Team will review your submission and be in touch shortly.
                                    You've also been sent a copy of your request for your records.
                                </AlertDescription>
                            </Alert>
                        ) : (
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                <FormField
                                    control={form.control}
                                    name="operations_area"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Operational Area</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                    <SelectTrigger><SelectValue placeholder="Select an area..." /></SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {userProfile.operations_area.map(area => (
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
                                    name="trigger"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Trigger Input</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                    <SelectTrigger><SelectValue placeholder="Select a trigger..." /></SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {triggerOptions.map(opt => <SelectItem key={opt} value={opt}>{opt}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="process_flow"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Process Flow and Outcome</FormLabel>
                                            <FormControl>
                                                <Textarea placeholder="Describe the process flow you want to automate and the outcome you want to achieve." className="min-h-[120px]" {...field} />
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
                                            <FormLabel>Your Email</FormLabel>
                                            <div className="relative">
                                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                                <FormControl>
                                                    <Input type="email" className="pl-10" {...field} />
                                                </FormControl>
                                            </div>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <Button type="submit" size="lg">
                                    <Send className="mr-2 h-4 w-4" /> Send Request
                                </Button>
                            </form>
                        </Form>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
