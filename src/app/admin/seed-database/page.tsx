'use client';

import { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import type { Tool } from '@/lib/types';
import { Loader2, Database, Check, AlertTriangle } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

const toolsToSeed: Omit<Tool, 'id'>[] = [
    {
        name: 'AI Content Generator',
        description: 'Create high-quality articles and marketing copy in seconds.',
        longDescription: 'Leverage advanced AI to produce engaging, relevant, and SEO-friendly content for your blog, website, or social media. Overcome writer\'s block and scale your content strategy effortlessly.',
        category: 'Text Generation',
        price: 50,
        rating: 4.8,
        iconName: 'FileText',
        apiDetails: 'API requires a topic (string) and desired length (short, medium, long). Returns a JSON object with the generated text.',
        placeholder: 'e.g., "Write a short blog post about the benefits of AI in marketing."'
    },
    {
        name: 'Vision API',
        description: 'Analyze images to detect objects, faces, and text.',
        longDescription: 'Unlock powerful insights from your images. Our Vision API can identify objects, read printed and handwritten text, and even understand emotional sentiment from facial expressions. Perfect for content moderation, digital asset management, and more.',
        category: 'Image Analysis',
        price: 75,
        rating: 4.6,
        iconName: 'ScanEye',
        apiDetails: 'API requires an image URL. Returns a JSON object with detected labels, text, and object coordinates.',
        placeholder: 'Provide an image URL to analyze...'
    },
    {
        name: 'Code Assistant',
        description: 'Get AI-powered code suggestions and bug fixes.',
        longDescription: 'Supercharge your development workflow. The Code Assistant provides intelligent code completion, helps you debug complex issues, and can even translate code between different programming languages. Supports Python, JavaScript, Java, and more.',
        category: 'Code Helper',
        price: 100,
        rating: 4.9,
        iconName: 'Code',
        apiDetails: 'API requires a code snippet (string) and the programming language. Specify the action (complete, debug, translate). Returns the modified code snippet.',
        placeholder: 'Enter your code snippet here and describe what you need help with...'
    },
    {
        name: 'Text Summarizer',
        description: 'Condense long articles and documents into key points.',
        longDescription: 'Save time and get the gist of any text in an instant. Our Text Summarizer uses natural language processing to extract the most important sentences and concepts, providing you with a concise and accurate summary.',
        category: 'Content Summarization',
        price: 40,
        rating: 4.5,
        iconName: 'Bot',
        apiDetails: 'API requires a block of text (string). Returns a JSON object containing the summarized text.',
        placeholder: 'Paste your article, report, or any long text here to summarize it...'
    },
];


export default function SeedDatabasePage() {
    const firestore = useFirestore();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const handleSeed = async () => {
        setIsLoading(true);
        setIsSuccess(false);

        try {
            const promises = toolsToSeed.map((tool) => {
                const toolId = tool.name.toLowerCase().replace(/\s+/g, '-');
                const docRef = doc(firestore, 'tools', toolId);
                const toolWithId: Tool = { ...tool, id: toolId };
                return setDoc(docRef, toolWithId)
                  .catch(serverError => {
                    // This is the important part. We create a rich, contextual error.
                    const permissionError = new FirestorePermissionError({
                        path: docRef.path,
                        operation: 'create',
                        requestResourceData: toolWithId,
                    });
                    // And we emit it so our listener can display it.
                    errorEmitter.emit('permission-error', permissionError);
                    // We also throw the error to stop Promise.all
                    throw serverError;
                  });
            });

            await Promise.all(promises);

            toast({
                title: 'Database Seeded!',
                description: `${toolsToSeed.length} tools have been added to the Firestore database.`,
            });
            setIsSuccess(true);
        } catch (error: any) {
            // This catch block will now only handle actual errors from the promises.
            // The permissionError is emitted inside the .catch() of each promise.
            if (!error.message.includes('permission-denied')) {
                 toast({
                    variant: 'destructive',
                    title: 'Error Seeding Database',
                    description: error.message || 'An unexpected error occurred.',
                });
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow container mx-auto px-4 py-8 md:py-12 flex items-center justify-center">
                <Card className="w-full max-w-lg">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 font-headline">
                            <Database className="h-6 w-6" />
                            Seed Firestore Database
                        </CardTitle>
                        <CardDescription>
                            Click the button below to populate your 'tools' collection in Firestore with initial data. This is a one-time operation.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center justify-center space-y-6">
                        {isSuccess ? (
                           <div className="text-center p-6 bg-green-50 border border-green-200 rounded-lg">
                                <Check className="h-12 w-12 text-green-500 mx-auto mb-2" />
                                <h3 className="text-lg font-semibold text-green-800">Seeding Successful!</h3>
                                <p className="text-green-700">You can now see the tools in the marketplace.</p>
                           </div>
                        ) : (
                            <div className="text-center p-6 bg-amber-50 border border-amber-200 rounded-lg">
                                <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-2" />
                                <h3 className="text-lg font-semibold text-amber-800">Warning</h3>
                                <p className="text-amber-700">This will overwrite any existing tools with the same ID.</p>
                            </div>
                        )}
                        <Button onClick={handleSeed} disabled={isLoading || isSuccess} size="lg">
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Seeding...
                                </>
                            ) : isSuccess ? (
                                <>
                                    <Check className="mr-2 h-4 w-4" />
                                    Seeding Complete
                                </>
                            ) : (
                                'Seed Tools Collection'
                            )}
                        </Button>
                    </CardContent>
                </Card>
            </main>
            <Footer />
        </div>
    );
}
