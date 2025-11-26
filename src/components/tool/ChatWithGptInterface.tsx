
'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import type { Tool, UserProfile, OperationsArea, ChatGPTUsageLog } from '@/lib/types';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { logTransaction } from '@/services/transactions';
import { chatWithGpt } from '@/ai/flows/chat-with-gpt-flow';
import { collection, query, orderBy } from 'firebase/firestore';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Sparkles, Bot, Send, Loader2, Coins, Image as ImageIcon, X, Plus, PanelLeft, Info } from 'lucide-react';
import { getIcon } from '@/lib/get-icon';
import Image from 'next/image';
import { Alert, AlertTitle, AlertDescription } from '../ui/alert';

interface ToolInterfaceProps {
  tool: Tool;
  userProfile: UserProfile;
}

interface ChatMessage {
    sender: 'user' | 'bot';
    text: string;
    imageUri?: string | null;
}

const models = [
    { id: 'openai/gpt-4o-mini', name: 'GPT-4o mini (Lightweight, Fast)' },
    { id: 'google/gemini-2.5-flash-lite', name: 'Gemini 2.5 Flash-Lite (Lightweight & Highly Efficient)' },
    { id: 'google/gemini-2.5-pro', name: 'Gemini 2.5 Pro (Advanced Reasoning Model)' },
    { id: 'openai/gpt-4.1', name: 'GPT-4.1 (Strong General Model)' },
    { id: 'google/gemini-3', name: 'Gemini 3 (Current Flagship - Powerful & Intelligent Model)' },
    { id: 'openai/gpt-5.1', name: 'GPT-5.1 (Current Flagship General Model)' },
];


export function ChatWithGptInterface({ tool, userProfile }: ToolInterfaceProps) {
    const firestore = useFirestore();
    const { toast } = useToast();
    const Icon = getIcon(tool.iconName);
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

    const [selectedArea, setSelectedArea] = useState<OperationsArea>(userProfile.operations_area[0] || '');
    const [selectedModel, setSelectedModel] = useState<string>(models[0].id);
    
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
    const [currentMessage, setCurrentMessage] = useState('');
    const [conversationId, setConversationId] = useState<string | undefined>(undefined);
    const [isLoading, setIsLoading] = useState(false);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [imageFile, setImageFile] = useState<File | null>(null);

    const [isSidebarOpen, setIsSidebarOpen] = useState(true);

    const conversationsQuery = useMemoFirebase(() => {
        if (!firestore || !userProfile.uid || isDemoMode) return null; // Don't fetch in demo mode
        return query(
            collection(firestore, `users/${userProfile.uid}/chatgpt_logs`),
            orderBy('timestamp', 'desc')
        );
    }, [firestore, userProfile.uid, isDemoMode]);
    const { data: rawLogs, isLoading: isLoadingLogs } = useCollection<ChatGPTUsageLog>(conversationsQuery);
    
    const conversations = useMemo(() => {
        if (!rawLogs) return [];
        const convosMap = new Map<string, { prompt: string; timestamp: string }>();
        // Iterate backwards to get the first prompt of each conversation correctly
        for (let i = rawLogs.length - 1; i >= 0; i--) {
            const log = rawLogs[i];
            if (log.conversationId && !convosMap.has(log.conversationId)) {
                convosMap.set(log.conversationId, {
                    prompt: log.prompt,
                    timestamp: log.timestamp,
                });
            }
        }
        // Create an array and sort it by the most recent timestamp
        return Array.from(convosMap.entries())
            .map(([id, data]) => ({ id, ...data }))
            .sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [rawLogs]);


    const handleNewChat = () => {
        setConversationId(undefined);
        setChatHistory([]);
        setCurrentMessage('');
        setImageFile(null);
        setImagePreview(null);
    };

    const loadConversation = (convoId: string) => {
        const convoLogs = rawLogs?.filter(log => log.conversationId === convoId).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()) || [];
        const history: ChatMessage[] = [];
        convoLogs.forEach(log => {
            // This is a simplified view; in a real scenario, you'd need to store/retrieve image URIs if they were part of the prompt.
            history.push({ sender: 'user', text: log.prompt }); 
            if (log.response) {
                history.push({ sender: 'bot', text: log.response });
            }
        });
        setChatHistory(history);
        setConversationId(convoId);
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            if (file.size > 4 * 1024 * 1024) { // 4MB limit
                toast({ variant: "destructive", title: "Image too large", description: "Please upload an image smaller than 4MB."});
                return;
            }
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };
    
    const fileToDataUri = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    };
    
    useEffect(() => {
        // Scroll to the bottom of the chat history when it updates
        if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTo({
                top: scrollAreaRef.current.scrollHeight,
                behavior: 'smooth'
            });
        }
    }, [chatHistory, isLoading]);


    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if ((!currentMessage.trim() && !imageFile) || isLoading || !userProfile.uid || !userProfile.email) return;

        const imageUri = imageFile ? await fileToDataUri(imageFile) : null;
        const userMessage: ChatMessage = { sender: 'user', text: currentMessage, imageUri };
        setChatHistory(prev => [...prev, userMessage]);
        
        const promptText = currentMessage;
        setCurrentMessage('');
        setImageFile(null);
        setImagePreview(null);
        setIsLoading(true);

        let runId;
        try {
            const inputData = { prompt: promptText, image: !!imageUri, model: selectedModel };
            runId = await logTransaction(firestore, userProfile, tool, inputData, {});

            const result = await chatWithGpt({
                userId: userProfile.uid,
                userEmail: userProfile.email,
                prompt: promptText,
                imageUri: imageUri || undefined,
                model: selectedModel,
                operations_area: selectedArea,
                conversationId,
            });

            const botResponse: ChatMessage = { sender: 'bot', text: result.response };
            setChatHistory(prev => [...prev, botResponse]);

            if (result.conversationId && !conversationId) {
                setConversationId(result.conversationId);
            }
            
            if (runId) {
                await logTransaction(firestore, userProfile, tool, inputData, { response: result.response }, runId);
            }

            toast({
                title: 'Response Received',
                description: `You earned ${tool.coin_cost} coins.`,
            });
        } catch (error: any) {
            console.error("Chat Error:", error);
            const errorMessage: ChatMessage = { sender: 'bot', text: `Sorry, an error occurred: ${error.message}`};
            setChatHistory(prev => [...prev, errorMessage]);
            toast({ variant: "destructive", title: 'An Error Occurred', description: error.message || "Failed to get a response." });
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
        <div className="flex gap-4 h-[calc(100vh-10rem)]">
            {!isDemoMode && (
              <div className={cn("bg-background border-r transition-all duration-300 ease-in-out", isSidebarOpen ? "w-64" : "w-0 overflow-hidden")}>
                  <div className="flex flex-col h-full">
                      <div className="p-4 flex justify-between items-center border-b">
                          <h2 className="text-lg font-semibold">History</h2>
                          <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(false)}>
                              <PanelLeft className="h-5 w-5"/>
                          </Button>
                      </div>
                      <div className="p-2">
                          <Button variant="outline" className="w-full" onClick={handleNewChat}>
                              <Plus className="mr-2 h-4 w-4"/>
                              New Chat
                          </Button>
                      </div>
                      <ScrollArea className="flex-1">
                          <div className="p-2 space-y-1">
                              {isLoadingLogs ? (
                                  <p className="text-sm text-muted-foreground p-2">Loading history...</p>
                              ) : (
                                  conversations.map(convo => (
                                      <Button
                                          key={convo.id}
                                          variant={convo.id === conversationId ? "secondary" : "ghost"}
                                          className="w-full justify-start h-auto py-2 px-3 text-left"
                                          onClick={() => loadConversation(convo.id)}
                                      >
                                          <p className="text-sm truncate">{convo.prompt || "Chat"}</p>
                                      </Button>
                                  ))
                              )}
                          </div>
                      </ScrollArea>
                  </div>
              </div>
            )}

            <div className="flex-1 flex flex-col">
                {!isSidebarOpen && !isDemoMode && (
                    <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(true)} className="absolute top-20 left-4 z-10">
                        <PanelLeft className="h-5 w-5"/>
                    </Button>
                )}
                <Card className="flex-1 flex flex-col">
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <div className='space-y-1'>
                                <CardTitle className="font-headline text-2xl flex items-center gap-2">
                                    {Icon ? <Icon className="h-6 w-6 text-primary" /> : null}
                                    {tool.name}
                                </CardTitle>
                                <CardDescription>
                                    Ask questions and get responses from your chosen AI model. Your interactions are logged.
                                </CardDescription>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="space-y-1">
                                    <Label htmlFor="op-area" className="text-xs">Operational Area</Label>
                                    <Select onValueChange={(value: OperationsArea) => setSelectedArea(value)} value={selectedArea}>
                                        <SelectTrigger id="op-area" className="h-8 w-[150px]"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            {userProfile.operations_area.map(area => (
                                                <SelectItem key={area} value={area} className="capitalize">{area}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                 <div className="space-y-1">
                                    <Label htmlFor="gpt-model" className="text-xs">Model</Label>
                                    <Select onValueChange={setSelectedModel} value={selectedModel}>
                                        <SelectTrigger id="gpt-model" className="h-8 w-[250px]"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            {models.map(model => (
                                                <SelectItem key={model.id} value={model.id}>{model.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="flex items-center gap-2 bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-sm font-medium">
                                    <Coins className="h-4 w-4 text-amber-500" />
                                    <span>{tool.coin_cost} / query</span>
                                </div>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col overflow-hidden">
                        <div className="border rounded-lg overflow-hidden flex-1 flex flex-col">
                            <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
                                <div className="space-y-6">
                                    {chatHistory.length === 0 && (
                                        <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground p-8">
                                            <Bot className="h-12 w-12 mb-4" />
                                            <h3 className="text-lg font-semibold text-foreground">Chat with AI</h3>
                                            <p>Your conversation will be logged for observability. Ask a question or upload an image to get started.</p>
                                        </div>
                                    )}
                                    {chatHistory.map((message, index) => (
                                        <div key={index} className={cn("flex items-start gap-3", message.sender === 'user' ? 'justify-end' : '')}>
                                            {message.sender === 'bot' && (
                                                <Avatar className="h-8 w-8 bg-primary text-primary-foreground"><AvatarFallback><Bot className="h-5 w-5"/></AvatarFallback></Avatar>
                                            )}
                                            <div className={cn("max-w-xl rounded-xl px-4 py-3 text-sm", message.sender === 'user' ? 'bg-primary text-primary-foreground rounded-br-none' : 'bg-secondary rounded-bl-none')}>
                                                {message.imageUri && (
                                                    <div className="mb-2"><Image src={message.imageUri} alt="User upload" width={200} height={200} className="rounded-md" /></div>
                                                )}
                                                <p className="whitespace-pre-wrap">{message.text}</p>
                                            </div>
                                            {message.sender === 'user' && (
                                                <Avatar className="h-8 w-8"><AvatarImage src={userProfile.photoURL || undefined} /><AvatarFallback>{getInitials(userProfile.displayName)}</AvatarFallback></Avatar>
                                            )}
                                        </div>
                                    ))}
                                    {isLoading && (
                                        <div className="flex items-start gap-3">
                                            <Avatar className="h-8 w-8 bg-primary text-primary-foreground"><AvatarFallback><Bot className="h-5 w-5"/></AvatarFallback></Avatar>
                                            <div className="bg-secondary rounded-xl px-4 py-3 rounded-bl-none flex items-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
                                        </div>
                                    )}
                                </div>
                            </ScrollArea>
                            <div className="p-4 border-t bg-background">
                                <form onSubmit={handleSendMessage} className="relative">
                                    {imagePreview && (
                                        <div className="absolute bottom-full left-0 mb-2 p-2 bg-secondary border rounded-lg">
                                            <Image src={imagePreview} alt="Preview" width={80} height={80} className="rounded-md"/>
                                            <Button variant="ghost" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/80" onClick={() => { setImageFile(null); setImagePreview(null); }}>
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    )}
                                    <div className="flex items-center gap-2">
                                        <Button asChild variant="ghost" size="icon" className="shrink-0">
                                            <label htmlFor="image-upload" className="cursor-pointer">
                                                <ImageIcon className="h-5 w-5 text-muted-foreground" />
                                            </label>
                                        </Button>
                                        <Input id="image-upload" type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                                        <Input placeholder="Ask a question, optionally, include a file/image in your query" value={currentMessage} onChange={(e) => setCurrentMessage(e.target.value)} disabled={isLoading || isDemoMode} />
                                        <Button type="submit" disabled={isLoading || isDemoMode || (!currentMessage.trim() && !imageFile)}>
                                            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                                            <span className="sr-only">Send</span>
                                        </Button>
                                    </div>
                                     {isDemoMode && (
                                        <Alert className="mt-2">
                                            <Info className="h-4 w-4" />
                                            <AlertTitle>Demo Mode</AlertTitle>
                                            <AlertDescription>Tool execution is disabled.</AlertDescription>
                                        </Alert>
                                    )}
                                </form>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
