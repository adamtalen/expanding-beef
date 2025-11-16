
'use client';

import { useState } from 'react';
import { collection, doc, setDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import type { Tool, UserProfile, Transaction } from '@/lib/types';
import { Loader2, Database, Check, AlertTriangle, Users, Receipt } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const toolsToSeed: Omit<Tool, 'id' | 'is_featured'>[] = [
    {
        name: 'AI Content Generator',
        description: 'Create high-quality articles and marketing copy in seconds.',
        longDescription: 'Leverage advanced AI to produce engaging, relevant, and SEO-friendly content for your blog, website, or social media. Overcome writer\'s block and scale your content strategy effortlessly.',
        category: 'TextGeneration',
        price: 3,
        rating: 4.8,
        iconName: 'FileText',
        apiDetails: 'API requires a topic (string) and desired length (short, medium, long). Returns a JSON object with the generated text.',
        placeholder: 'e.g., "Write a short blog post about the benefits of AI in marketing."',
    },
    {
        name: 'Vision API',
        description: 'Analyze images to detect objects, faces, and text.',
        longDescription: 'Unlock powerful insights from your images. Our Vision API can identify objects, read printed and handwritten text, and even understand emotional sentiment from facial expressions. Perfect for content moderation, digital asset management, and more.',
        category: 'ImageAnalysis',
        price: 5,
        rating: 4.6,
        iconName: 'ScanEye',
        apiDetails: 'API requires an image URL. Returns a JSON object with detected labels, text, and object coordinates.',
        placeholder: 'Provide an image URL to analyze...',
    },
    {
        name: 'Code Assistant',
        description: 'Get AI-powered code suggestions and bug fixes.',
        longDescription: 'Supercharge your development workflow. The Code Assistant provides intelligent code completion, helps you debug complex issues, and can even translate code between different programming languages. Supports Python, JavaScript, Java, and more.',
        category: 'CodeHelper',
        price: 4,
        rating: 4.9,
        iconName: 'Code',
        apiDetails: 'API requires a code snippet (string) and the programming language. Specify the action (complete, debug, translate). Returns the modified code snippet.',
        placeholder: 'Enter your code snippet here and describe what you need help with...',
    },
    {
        name: 'Text Summarizer',
        description: 'Condense long articles and documents into key points.',
        longDescription: 'Save time and get the gist of any text in an instant. Our Text Summarizer uses natural language processing to extract the most important sentences and concepts, providing you with a concise and accurate summary.',
        category: 'ContentSummarization',
        price: 2,
        rating: 4.5,
        iconName: 'Bot',
        apiDetails: 'API requires a block of text (string). Returns a JSON object containing the summarized text.',
        placeholder: 'Paste your article, report, or any long text here to summarize it...',
    },
    {
        name: 'Sales Lead Qualifier',
        description: 'Automatically qualify leads from a LinkedIn profile.',
        longDescription: 'Provide a LinkedIn profile URL and your qualification criteria to get an AI-powered analysis of whether the lead is a good fit. Saves you time on manual research and helps you focus on the most promising prospects.',
        category: 'LeadGeneration',
        price: 5,
        rating: 4.7,
        iconName: 'UserSearch',
        apiDetails: 'API requires a LinkedIn profile URL (string) and qualification criteria (string).',
        placeholder: 'e.g., "Must be a decision-maker in a tech company with over 50 employees."',
        webhookUrl: 'https://n8nserver.wbcpartners.com/webhook-test/2541f12e-f167-4334-a718-065cf18ab461',
    },
    {
        name: 'Extract from PDF',
        description: 'Upload a PDF to extract its text content.',
        longDescription: 'Effortlessly pull text from any PDF document. This tool is perfect for digitizing scanned documents, extracting information from reports, or making content searchable.',
        category: 'DocumentProcessing',
        price: 5,
        rating: 4.5,
        iconName: 'FileScan',
        apiDetails: 'API requires a PDF file upload. Returns the extracted text.',
        placeholder: 'Upload your PDF file.',
        webhookUrl: 'https://n8nserver.wbcpartners.com/webhook-test/296e93e8-111a-41aa-b685-6a7406206147',
    }
];

// Function to add 'is_featured' to a random subset of tools
const getToolsWithFeatures = () => {
    const tools = [...toolsToSeed];
    const featuredIndices = new Set<number>();
    while (featuredIndices.size < 3 && featuredIndices.size < tools.length) {
        const randomIndex = Math.floor(Math.random() * tools.length);
        featuredIndices.add(randomIndex);
    }
    return tools.map((tool, index) => ({
        ...tool,
        id: tool.name.toLowerCase().replace(/\s+/g, '-'),
        is_featured: featuredIndices.has(index)
    }));
};

const usersToSeed: Omit<UserProfile, 'created_at' | 'updated_at'>[] = [
    {
        uid: 'user-tony-danza',
        displayName: 'Tony Danza',
        email: 'tony.danza@example.com',
        photoURL: 'https://picsum.photos/seed/tony/200/200',
        credits: 1500,
        stripe_customer_id: 'cus_sample_tony'
    },
    {
        uid: 'user-kurt-cobain',
        displayName: 'Kurt Cobain',
        email: 'kurt.cobain@example.com',
        photoURL: 'https://picsum.photos/seed/kurt/200/200',
        credits: 500,
        stripe_customer_id: 'cus_sample_kurt'
    },
    {
        uid: 'user-audrey-hepburn',
        displayName: 'Audrey Hepburn',
        email: 'audrey.hepburn@example.com',
        photoURL: 'https://picsum.photos/seed/audrey/200/200',
        credits: 10000,
        stripe_customer_id: 'cus_sample_audrey'
    }
];

// Define transactions with a reference to the tool's name. The ID will be looked up dynamically.
const transactionsToSeed: (Omit<Transaction, 'tool_run_id' | 'created_at' | 'updated_at' | 'tool_id'> & { tool_name: string })[] = [
  { user_id: 'user-tony-danza', tool_name: 'AI Content Generator', input_data: 'A blog post about Italian food', output_data: 'Mock output for Italian food blog post.' },
  { user_id: 'user-tony-danza', tool_name: 'Text Summarizer', input_data: 'A long article about acting.', output_data: 'Mock summary about acting.'},
  { user_id: 'user-kurt-cobain', tool_name: 'Vision API', input_data: 'image_url_of_guitar.jpg', output_data: '{ "labels": ["guitar", "music"] }' },
  { user_id: 'user-audrey-hepburn', tool_name: 'Code Assistant', input_data: 'print("hello world")', output_data: 'print("Hello, World!")' },
  { user_id: 'user-audrey-hepburn', tool_name: 'AI Content Generator', input_data: 'A script for a classic film', output_data: 'Mock script output.' },
];


export default function SeedDatabasePage() {
    const firestore = useFirestore();
    const { toast } = useToast();
    const [isToolLoading, setIsToolLoading] = useState(false);
    const [isToolSuccess, setIsToolSuccess] = useState(false);
    const [isUserLoading, setIsUserLoading] = useState(false);
    const [isUserSuccess, setIsUserSuccess] = useState(false);
    const [isTransactionLoading, setIsTransactionLoading] = useState(false);
    const [isTransactionSuccess, setIsTransactionSuccess] = useState(false);

    const handleSeedTools = async () => {
        setIsToolLoading(true);
        setIsToolSuccess(false);

        try {
            if (!firestore) {
                throw new Error("Firestore is not initialized.");
            }
            const toolsWithIds = getToolsWithFeatures();
            const promises = toolsWithIds.map((toolData) => {
                const docRef = doc(firestore, 'tools', toolData.id);
                return setDoc(docRef, toolData, { merge: true });
            });

            await Promise.all(promises);

            toast({
                title: 'Database Seeded!',
                description: `${toolsWithIds.length} tools have been added to the Firestore database.`,
            });
            setIsToolSuccess(true);
        } catch (error: any) {
            console.error("Error seeding tools:", error);
            toast({
                variant: 'destructive',
                title: 'Error Seeding Tools',
                description: error.message || 'An unexpected error occurred.',
            });
        } finally {
            setIsToolLoading(false);
        }
    };
    
    const handleSeedUsers = async () => {
        setIsUserLoading(true);
        setIsUserSuccess(false);

        try {
             if (!firestore) {
                throw new Error("Firestore is not initialized.");
            }
            const now = new Date().toISOString();
            const promises = usersToSeed.map((userData) => {
                const docRef = doc(firestore, 'users', userData.uid);
                const userWithTimestamps: UserProfile = { 
                    ...userData, 
                    created_at: now, 
                    updated_at: now 
                };
                 return setDoc(docRef, userWithTimestamps, { merge: true });
            });

            await Promise.all(promises);

            toast({
                title: 'Users Seeded!',
                description: `${usersToSeed.length} users have been added to the Firestore database.`,
            });
            setIsUserSuccess(true);
        } catch (error: any) {
            console.error("Error seeding users:", error);
            toast({
                variant: 'destructive',
                title: 'Error Seeding Users',
                description: error.message || 'An unexpected error occurred.',
            });
        } finally {
            setIsUserLoading(false);
        }
    };

    const handleSeedTransactions = async () => {
        setIsTransactionLoading(true);
        setIsTransactionSuccess(false);
        try {
             if (!firestore) {
                throw new Error("Firestore is not initialized.");
            }

            // Create a reliable map from tool name to tool ID.
            const toolIdMap = new Map(getToolsWithFeatures().map(t => [t.name, t.id]));

            const promises = transactionsToSeed.map((transData, index) => {
                const now = new Date();
                const transactionTime = new Date(now.getTime() - index * 1000 * 60 * 60).toISOString(); 
                
                const collectionRef = collection(firestore, `users/${transData.user_id}/transactions`);
                const docRef = doc(collectionRef);

                const toolId = toolIdMap.get(transData.tool_name);
                if (!toolId) {
                    console.warn(`Could not find tool ID for tool name: "${transData.tool_name}". Skipping transaction.`);
                    return Promise.resolve(); // Skip this transaction
                }

                // Destructure to remove the temporary 'tool_name' field before saving to Firestore.
                const { tool_name, ...restOfTransData } = transData;

                const transactionWithDetails: Transaction = {
                    ...restOfTransData,
                    tool_id: toolId,
                    tool_run_id: docRef.id,
                    created_at: transactionTime,
                    updated_at: transactionTime,
                };

                 return setDoc(docRef, transactionWithDetails);
            });

            await Promise.all(promises);

            toast({
                title: 'Transactions Seeded!',
                description: `${transactionsToSeed.length} transactions have been added.`,
            });
            setIsTransactionSuccess(true);
        } catch (error: any) {
            console.error("Error seeding transactions:", error);
            toast({
                variant: 'destructive',
                title: 'Error Seeding Transactions',
                description: error.message || 'An unexpected error occurred.',
            });
        } finally {
            setIsTransactionLoading(false);
        }
    };


    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow container mx-auto px-4 py-8 md:py-12 flex items-center justify-center">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-6xl">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 font-headline">
                                <Database className="h-6 w-6" />
                                Seed Tools Collection
                            </CardTitle>
                            <CardDescription>
                                Populate your 'tools' collection with initial data.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-col items-center justify-center space-y-6">
                            {isToolSuccess ? (
                               <div className="text-center p-6 bg-green-50 border border-green-200 rounded-lg">
                                    <Check className="h-12 w-12 text-green-500 mx-auto mb-2" />
                                    <h3 className="text-lg font-semibold text-green-800">Seeding Successful!</h3>
                               </div>
                            ) : (
                                <div className="text-center p-6 bg-amber-50 border border-amber-200 rounded-lg">
                                    <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-2" />
                                    <p className="text-amber-700">This will overwrite any existing tools with the same ID.</p>
                                </div>
                            )}
                        </CardContent>
                        <CardFooter>
                            <Button onClick={handleSeedTools} disabled={isToolLoading || isToolSuccess} size="lg" className="w-full">
                                {isToolLoading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Seeding Tools...
                                    </>
                                ) : isToolSuccess ? (
                                    <>
                                        <Check className="mr-2 h-4 w-4" />
                                        Tools Seeded
                                    </>
                                ) : (
                                    'Seed Tools Collection'
                                )}
                            </Button>
                        </CardFooter>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 font-headline">
                                <Users className="h-6 w-6" />
                                Seed Users Collection
                            </CardTitle>
                            <CardDescription>
                                Populate your 'users' collection with sample profiles.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-col items-center justify-center space-y-6">
                             {isUserSuccess ? (
                               <div className="text-center p-6 bg-green-50 border border-green-200 rounded-lg">
                                    <Check className="h-12 w-12 text-green-500 mx-auto mb-2" />
                                    <h3 className="text-lg font-semibold text-green-800">Seeding Successful!</h3>
                               </div>
                            ) : (
                                <div className="text-center p-6 bg-amber-50 border border-amber-200 rounded-lg">
                                    <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-2" />
                                    <p className="text-amber-700">This will overwrite any existing users with the same ID.</p>

                                </div>
                            )}
                        </CardContent>
                        <CardFooter>
                             <Button onClick={handleSeedUsers} disabled={isUserLoading || isUserSuccess} size="lg" className="w-full">
                                {isUserLoading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Seeding Users...
                                    </>
                                ) : isUserSuccess ? (
                                    <>
                                        <Check className="mr-2 h-4 w-4" />
                                        Users Seeded
                                    </>
                                ) : (
                                    'Seed Users Collection'
                                )}
                            </Button>
                        </CardFooter>
                    </Card>

                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 font-headline">
                                <Receipt className="h-6 w-6" />
                                Seed Transactions
                            </CardTitle>
                            <CardDescription>
                                Populate users with sample transaction histories.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-col items-center justify-center space-y-6">
                             {isTransactionSuccess ? (
                               <div className="text-center p-6 bg-green-50 border border-green-200 rounded-lg">
                                    <Check className="h-12 w-12 text-green-500 mx-auto mb-2" />
                                    <h3 className="text-lg font-semibold text-green-800">Seeding Successful!</h3>
                               </div>
                            ) : (
                                <div className="text-center p-6 bg-amber-50 border border-amber-200 rounded-lg">
                                    <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-2" />
                                    <p className="text-amber-700">This will add new transaction records for seeded users.</p>

                                </div>
                            )}
                        </CardContent>
                        <CardFooter>
                             <Button onClick={handleSeedTransactions} disabled={isTransactionLoading || isTransactionSuccess} size="lg" className="w-full">
                                {isTransactionLoading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Seeding Transactions...
                                    </>
                                ) : isTransactionSuccess ? (
                                    <>
                                        <Check className="mr-2 h-4 w-4" />
                                        Transactions Seeded
                                    </>
                                ) : (
                                    'Seed Transactions'
                                )}
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            </main>
            <Footer />
        </div>
    );
}

    
    