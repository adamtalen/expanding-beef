
'use client';

import { useState, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { UserProfile, OperationsArea, CompanyIntelligenceStore, Tool } from "@/lib/types";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Sparkles, Bot, Send, Mail, FileText, Wand2, Loader2, Server, ChevronsUpDown, Check, Coins } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { logTransaction } from '@/services/transactions';


interface TabProps {
  userProfile: UserProfile;
}

interface ChatMessage {
    sender: 'user' | 'bot';
    text: string;
}

export default function QueryDatastoresTab({ userProfile }: TabProps) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [selectedAreas, setSelectedAreas] = useState<OperationsArea[]>([]);
  const [selectedFilestoreId, setSelectedFilestoreId] = useState<string | 'all'>('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  // Define the "Company Intelligence" tool object for logging
  const companyIntelligenceTool: Tool = {
    id: 'company-intelligence',
    name: 'Company Intelligence',
    description: 'Ask questions and get insights from your company data.',
    longDescription: 'Connect to your internal knowledge bases and get answers from an AI agent that understands your business.',
    category: 'DataQuery',
    operations_area: ['finance', 'sales', 'marketing', 'engineering', 'delivery', 'human resources'],
    coin_cost: 0,
    rating: 5.0,
    iconName: 'BrainCircuit',
    apiDetails: 'This tool uses a special interface and does not take simple text input.',
    placeholder: 'Navigate to the Intelligence Hub to use this tool.',
    creator: 'CompanyAI'
  };

  // --- Data Fetching ---
  const filestoresQuery = useMemoFirebase(() => {
    if (!firestore || selectedAreas.length === 0) return null;
    return query(
        collection(firestore, 'company_intelligence'),
        where('operations_area', 'in', selectedAreas)
    );
  }, [firestore, selectedAreas]);
  const { data: filestores, isLoading: isLoadingFilestores } = useCollection<CompanyIntelligenceStore>(filestoresQuery);

  const uniqueFilestores = useMemo(() => {
    if (!filestores) return [];
    const filestoreMap = new Map<string, CompanyIntelligenceStore>();
    filestores.forEach(store => {
      filestoreMap.set(store.id, store);
    });
    return Array.from(filestoreMap.values());
  }, [filestores]);


  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMessage.trim() || isLoading || !firestore) return;

    const userMessage: ChatMessage = { sender: 'user', text: currentMessage };
    setChatHistory(prev => [...prev, userMessage]);
    const promptText = currentMessage;
    setCurrentMessage('');
    setIsLoading(true);

    const inputData = {
        prompt: promptText,
        datastores: selectedFilestoreId,
        areas: selectedAreas,
    };
    
    let runId;
    try {
        // Log the initial transaction and get coins
        runId = await logTransaction(firestore, userProfile, companyIntelligenceTool, inputData, {});

        // Mock AI response
        await new Promise(resolve => setTimeout(resolve, 1500));
        const botResponseText = `This is a simulated AI response regarding "${promptText}" for the selected datastore(s). The actual AI logic is not yet implemented.`;
        const botResponse: ChatMessage = { sender: 'bot', text: botResponseText };
        setChatHistory(prev => [...prev, botResponse]);

        // Update transaction with the output
        if (runId) {
            await logTransaction(firestore, userProfile, companyIntelligenceTool, inputData, { response: botResponseText }, runId);
        }
        
        toast({
            title: 'Response Received',
            description: `You earned ${companyIntelligenceTool.coin_cost} coins for this query.`,
        });

    } catch (error: any) {
        console.error("Chat Error:", error);
        const errorMessage: ChatMessage = { sender: 'bot', text: `Sorry, an error occurred: ${error.message}`};
        setChatHistory(prev => [...prev, errorMessage]);
        toast({
            variant: 'destructive',
            title: 'An Error Occurred',
            description: error.message || "Failed to get a response from the AI.",
        });
    } finally {
        setIsLoading(false);
    }
  };
  
  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    const names = name.split(' ');
    return names.map(n => n[0]).join('').slice(0, 2).toUpperCase();
  };

  const isQueryingDisabled = !selectedFilestoreId;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column: Selection */}
        <div className="lg:col-span-1 space-y-6 sticky top-24">
            <Card>
                <CardHeader>
                    <CardTitle>1. Select Datastores</CardTitle>
                    <CardDescription>
                        Choose the data sources for the AI to query.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Operational Areas</label>
                        <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                            <PopoverTrigger asChild>
                                <Button
                                variant="outline"
                                role="combobox"
                                aria-expanded={isPopoverOpen}
                                className="w-full justify-between h-auto"
                                >
                                <div className="flex gap-1 flex-wrap">
                                    {selectedAreas.length > 0 ? selectedAreas.map(area => (
                                        <Badge variant="secondary" key={area} className="capitalize">{area}</Badge>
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
                                            {userProfile.operations_area.map((area) => (
                                                <CommandItem
                                                    key={area}
                                                    onSelect={() => {
                                                        const newAreas = selectedAreas.includes(area)
                                                            ? selectedAreas.filter(a => a !== area)
                                                            : [...selectedAreas, area];
                                                        setSelectedAreas(newAreas);
                                                        setSelectedFilestoreId(''); // Reset datastore selection
                                                    }}
                                                >
                                                    <Check
                                                        className={cn(
                                                        "mr-2 h-4 w-4",
                                                        selectedAreas.includes(area)
                                                            ? "opacity-100"
                                                            : "opacity-0"
                                                        )}
                                                    />
                                                    <span className="capitalize">{area}</span>
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Datastore</label>
                        {isLoadingFilestores && <Skeleton className="h-10 w-full" />}
                        {!isLoadingFilestores && (
                            <Select onValueChange={(value: string) => setSelectedFilestoreId(value)} value={selectedFilestoreId} disabled={selectedAreas.length === 0}>
                                <SelectTrigger>
                                    <SelectValue placeholder={selectedAreas.length > 0 ? "Select datastore..." : "First, select an area..."} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        <div className="flex items-center gap-2 font-semibold">
                                            <Wand2 className="h-4 w-4" />
                                            <span>I Feel Lucky (Query All)</span>
                                        </div>
                                    </SelectItem>
                                    <Separator className="my-1" />
                                    {uniqueFilestores.map(store => (
                                        <SelectItem key={store.id} value={store.id}>{store.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    </div>
                     <div className="mt-4 pt-4 border-t">
                        <div className="flex items-center justify-between text-lg font-semibold">
                            <span>Query Cost</span>
                            <div className="flex items-center gap-2">
                                <Coins className="h-5 w-5 text-amber-500" />
                                <span>{companyIntelligenceTool.coin_cost} Coins</span>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>

        {/* Right Column: Chat Interface */}
        <div className="lg:col-span-2 space-y-6">
             <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div className='space-y-1'>
                            <CardTitle className="font-headline text-2xl flex items-center gap-2">
                                <Sparkles className="h-6 w-6 text-primary" />
                                Chat Agent
                            </CardTitle>
                            <CardDescription>
                                Ask questions to get insights from the selected datastore.
                            </CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" disabled>
                                <Mail className="mr-2 h-4 w-4" />
                                Email Conversation
                            </Button>
                            <Button variant="outline" size="sm" disabled>
                                <FileText className="mr-2 h-4 w-4" />
                                Email Summary
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className={cn("border rounded-lg overflow-hidden", isQueryingDisabled && "bg-muted/40")}>
                        <ScrollArea className="h-96 w-full p-4">
                            <div className="space-y-6">
                                {chatHistory.length === 0 && (
                                    <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground p-8">
                                    {isQueryingDisabled ? (
                                        <>
                                            <Server className="h-12 w-12 mb-4" />
                                            <h3 className="text-lg font-semibold text-foreground">Select a Datastore</h3>
                                            <p>Choose one or more operational areas and a datastore on the left to begin your conversation.</p>
                                        </>
                                    ) : (
                                        <>
                                            <Bot className="h-12 w-12 mb-4" />
                                            <h3 className="text-lg font-semibold text-foreground">Welcome to the Intelligence Agent</h3>
                                            <p>Ask a question about the data in the selected store(s) to get started.</p>
                                        </>
                                    )}
                                    </div>
                                )}
                                {chatHistory.map((message, index) => (
                                    <div key={index} className={cn("flex items-start gap-3", message.sender === 'user' ? 'justify-end' : '')}>
                                        {message.sender === 'bot' && (
                                            <Avatar className="h-8 w-8 bg-primary text-primary-foreground">
                                                <AvatarFallback><Bot className="h-5 w-5"/></AvatarFallback>
                                            </Avatar>
                                        )}
                                        <div className={cn(
                                            "max-w-md rounded-xl px-4 py-3 text-sm",
                                            message.sender === 'user' ? 'bg-primary text-primary-foreground rounded-br-none' : 'bg-secondary rounded-bl-none'
                                        )}>
                                            <p className="whitespace-pre-wrap">{message.text}</p>
                                        </div>
                                        {message.sender === 'user' && (
                                            <Avatar className="h-8 w-8">
                                                <AvatarFallback>{getInitials(userProfile.displayName)}</AvatarFallback>
                                            </Avatar>
                                        )}
                                    </div>
                                ))}
                                {isLoading && (
                                    <div className="flex items-start gap-3">
                                        <Avatar className="h-8 w-8 bg-primary text-primary-foreground">
                                            <AvatarFallback><Bot className="h-5 w-5"/></AvatarFallback>
                                        </Avatar>
                                        <div className="bg-secondary rounded-xl px-4 py-3 rounded-bl-none flex items-center">
                                            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </ScrollArea>
                        <div className="p-4 border-t bg-background">
                            <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                                <Input 
                                    placeholder={isQueryingDisabled ? "Select datastores to enable chat..." : "Ask the AI a question..."}
                                    value={currentMessage}
                                    onChange={(e) => setCurrentMessage(e.target.value)}
                                    disabled={isLoading || isQueryingDisabled}
                                />
                                <Button type="submit" disabled={isLoading || isQueryingDisabled || !currentMessage.trim()}>
                                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                                    <span className="sr-only">Send</span>
                                </Button>
                            </form>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}

    