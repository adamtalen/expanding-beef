
'use client';

import { useState, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { UserProfile, OperationsArea, CompanyIntelligenceStore } from "@/lib/types";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Sparkles, Bot, Send, Mail, FileText, Wand2, Loader2, Server } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';


interface TabProps {
  userProfile: UserProfile;
}

interface ChatMessage {
    sender: 'user' | 'bot';
    text: string;
}

export default function QueryDatastoresTab({ userProfile }: TabProps) {
  const firestore = useFirestore();
  const [selectedArea, setSelectedArea] = useState<OperationsArea | ''>('');
  const [selectedFilestoreId, setSelectedFilestoreId] = useState<string | 'all'>('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // --- Data Fetching ---
  const filestoresQuery = useMemoFirebase(() => {
    if (!firestore || !selectedArea) return null;
    return query(
        collection(firestore, 'company_intelligence'),
        where('operations_area', '==', selectedArea)
    );
  }, [firestore, selectedArea]);
  const { data: filestores, isLoading: isLoadingFilestores } = useCollection<CompanyIntelligenceStore>(filestoresQuery);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMessage.trim() || isLoading) return;

    const newUserMessage: ChatMessage = { sender: 'user', text: currentMessage };
    setChatHistory(prev => [...prev, newUserMessage]);
    setCurrentMessage('');
    setIsLoading(true);

    // Mock AI response
    setTimeout(() => {
      const botResponse: ChatMessage = {
        sender: 'bot',
        text: `This is a simulated AI response regarding "${currentMessage}" for the selected datastore. The actual AI logic is not yet implemented.`,
      };
      setChatHistory(prev => [...prev, botResponse]);
      setIsLoading(false);
    }, 1500);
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
                    <CardTitle>1. Select a Datastore</CardTitle>
                    <CardDescription>
                        Choose the data source for the AI to query.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Operational Area</label>
                        <Select onValueChange={(value: OperationsArea) => {
                            setSelectedArea(value);
                            setSelectedFilestoreId('');
                        }} value={selectedArea}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select area..." />
                            </SelectTrigger>
                            <SelectContent>
                                {userProfile.operations_area.map(area => (
                                    <SelectItem key={area} value={area} className="capitalize">{area}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Datastore</label>
                        {isLoadingFilestores && <Skeleton className="h-10 w-full" />}
                        {!isLoadingFilestores && (
                            <Select onValueChange={(value: string) => setSelectedFilestoreId(value)} value={selectedFilestoreId} disabled={!selectedArea}>
                                <SelectTrigger>
                                    <SelectValue placeholder={selectedArea ? "Select datastore..." : "First, select an area..."} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        <div className="flex items-center gap-2 font-semibold">
                                            <Wand2 className="h-4 w-4" />
                                            <span>I Feel Lucky (Query All)</span>
                                        </div>
                                    </SelectItem>
                                    <Separator className="my-1" />
                                    {filestores && filestores.map(store => (
                                        <SelectItem key={store.id} value={store.id}>{store.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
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
                                            <p>Choose an operational area and a datastore on the left to begin your conversation.</p>
                                        </>
                                    ) : (
                                        <>
                                            <Bot className="h-12 w-12 mb-4" />
                                            <h3 className="text-lg font-semibold text-foreground">Welcome to the Intelligence Agent</h3>
                                            <p>Ask a question about the data in the selected store to get started.</p>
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
                                            <p>{message.text}</p>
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
                                    placeholder={isQueryingDisabled ? "Select a datastore to enable chat..." : "Ask the AI a question..."}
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
