
'use client';

import { useState, useMemo } from 'react';
import type { Tool, UserProfile, OperationsArea } from '@/lib/types';
import { useUser, useFirestore } from '@/firebase';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { logTransaction } from '@/services/transactions';
import { chatWithGpt } from '@/ai/flows/chat-with-gpt-flow';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Sparkles, Bot, Send, Mail, FileText, Loader2, Coins } from 'lucide-react';
import { getIcon } from '@/lib/get-icon';
import { getOperationIcon } from '@/lib/get-operation-icon';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '../ui/tooltip';
import { Badge } from '@/components/ui/badge';

interface ToolInterfaceProps {
  tool: Tool;
  userProfile: UserProfile;
}

interface ChatMessage {
    sender: 'user' | 'bot';
    text: string;
}

const gptModels = [
    'gpt-4o',
    'gpt-4-turbo',
    'gpt-3.5-turbo',
];

export function ChatWithGptInterface({ tool, userProfile }: ToolInterfaceProps) {
    const firestore = useFirestore();
    const { toast } = useToast();
    const Icon = getIcon(tool.iconName);

    const [selectedArea, setSelectedArea] = useState<OperationsArea>(userProfile.operations_area[0] || '');
    const [selectedModel, setSelectedModel] = useState<string>(gptModels[0]);
    
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
    const [currentMessage, setCurrentMessage] = useState('');
    const [conversationId, setConversationId] = useState<string | undefined>(undefined);
    const [isLoading, setIsLoading] = useState(false);
    
    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentMessage.trim() || isLoading || !userProfile.uid || !userProfile.email) return;

        const userMessage: ChatMessage = { sender: 'user', text: currentMessage };
        setChatHistory(prev => [...prev, userMessage]);
        const promptText = currentMessage;
        setCurrentMessage('');
        setIsLoading(true);

        let runId;
        try {
            // Log initial transaction (without output) and get coins
            runId = await logTransaction(firestore, userProfile, tool, { prompt: promptText }, {});

            // Call the AI flow
            const result = await chatWithGpt({
                userId: userProfile.uid,
                userEmail: userProfile.email,
                prompt: promptText,
                model: selectedModel,
                operations_area: selectedArea,
                conversationId,
            });

            const botResponse: ChatMessage = { sender: 'bot', text: result.response };
            setChatHistory(prev => [...prev, botResponse]);

            // Update conversation ID for subsequent messages
            if (result.conversationId) {
                setConversationId(result.conversationId);
            }
            
            // Update transaction with the output from the AI
            if (runId) {
                await logTransaction(firestore, userProfile, tool, { prompt: promptText }, { response: result.response }, runId);
            }

            toast({
                title: 'Response Received',
                description: `You earned ${tool.coin_cost} coins for this interaction.`,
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

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Left Column: Configuration */}
            <div className="lg:col-span-1 space-y-6 sticky top-24">
                 <Card>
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
                    <CardContent className="space-y-4">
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
                <Card>
                    <CardHeader>
                        <CardTitle>Configuration</CardTitle>
                        <CardDescription>Set the context for your chat session.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="op-area">Operational Area</Label>
                            <Select onValueChange={(value: OperationsArea) => setSelectedArea(value)} value={selectedArea}>
                                <SelectTrigger id="op-area">
                                    <SelectValue placeholder="Select an area..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {userProfile.operations_area.map(area => (
                                        <SelectItem key={area} value={area} className="capitalize">{area}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="gpt-model">ChatGPT Model</Label>
                            <Select onValueChange={setSelectedModel} value={selectedModel}>
                                <SelectTrigger id="gpt-model">
                                    <SelectValue placeholder="Select a model..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {gptModels.map(model => (
                                        <SelectItem key={model} value={model}>{model}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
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
                                    Ask questions and get responses from ChatGPT.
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
                        <div className={cn("border rounded-lg overflow-hidden")}>
                            <ScrollArea className="h-96 w-full p-4">
                                <div className="space-y-6">
                                    {chatHistory.length === 0 && (
                                        <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground p-8">
                                            <Bot className="h-12 w-12 mb-4" />
                                            <h3 className="text-lg font-semibold text-foreground">Chat with ChatGPT</h3>
                                            <p>Your conversation will be logged for observability. Ask a question to get started.</p>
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
                                                    <AvatarImage src={userProfile.photoURL || undefined} />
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
                                        placeholder="Ask a question..."
                                        value={currentMessage}
                                        onChange={(e) => setCurrentMessage(e.target.value)}
                                        disabled={isLoading}
                                    />
                                    <Button type="submit" disabled={isLoading || !currentMessage.trim()}>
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

    