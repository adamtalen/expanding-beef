
'use client';

import { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import type { Tool, UserProfile } from '@/lib/types';
import { Loader2, Database, Check, AlertTriangle, Users } from 'lucide-react';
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

const usersToSeed: UserProfile[] = [
    {
        uid: 'user-tony-danza',
        displayName: 'Tony Danza',
        email: 'tony.danza@example.com',
        photoURL: 'https://picsum.photos/seed/tony/200/200',
        credits: 1500,
    },
    {
        uid: 'user-kurt-cobain',
        displayName: 'Kurt Cobain',
        email: 'kurt.cobain@example.com',
        photoURL: 'https://picsum.photos/seed/kurt/200/200',
        credits: 500,
    },
    {
        uid: 'user-audrey-hepburn',
        displayName: 'Audrey Hepburn',
        email: 'audrey.hepburn@example.com',
        photoURL: 'https://picsum.photos/seed/audrey/200/200',
        credits: 10000,
    }
]


export default function SeedDatabasePage() {
    const firestore = useFirestore();
    const { toast } = useToast();
    const [isToolLoading, setIsToolLoading] = useState(false);
    const [isToolSuccess, setIsToolSuccess] = useState(false);
    const [isUserLoading, setIsUserLoading] = useState(false);
    const [isUserSuccess, setIsUserSuccess] = useState(false);

    const handleSeedTools = async () => {
        setIsToolLoading(true);
        setIsToolSuccess(false);

        try {
            const promises = toolsToSeed.map((tool) => {
                const toolId = tool.name.toLowerCase().replace(/\s+/g, '-');
                const docRef = doc(firestore, 'tools', toolId);
                const toolWithId: Tool = { ...tool, id: toolId };
                return setDoc(docRef, toolWithId)
                  .catch(serverError => {
                      // Check if it's a permission error before creating the custom error
                      if (serverError.code === 'permission-denied') {
                        const permissionError = new FirestorePermissionError({
                            path: docRef.path,
                            operation: 'create',
                            requestResourceData: toolWithId,
                        });
                        errorEmitter.emit('permission-error', permissionError);
                      }
                      // Always re-throw the original error to be caught by the outer catch
                      throw serverError;
                  });
            });

            await Promise.all(promises);

            toast({
                title: 'Database Seeded!',
                description: `${toolsToSeed.length} tools have been added to the Firestore database.`,
            });
            setIsToolSuccess(true);
        } catch (error: any) {
            // Only show a toast if it's not a permission error that we've already handled via the emitter
            if (error.code !== 'permission-denied') {
                 toast({
                    variant: 'destructive',
                    title: 'Error Seeding Tools',
                    description: error.message || 'An unexpected error occurred.',
                });
            }
        } finally {
            setIsToolLoading(false);
        }
    };
    
    const handleSeedUsers = async () => {
        setIsUserLoading(true);
        setIsUserSuccess(false);

        try {
            const promises = usersToSeed.map((user) => {
                const docRef = doc(firestore, 'users', user.uid);
                 return setDoc(docRef, user)
                  .catch(serverError => {
                      if (serverError.code === 'permission-denied') {
                        const permissionError = new FirestorePermissionError({
                            path: docRef.path,
                            operation: 'create',
                            requestResourceData: user,
                        });
                        errorEmitter.emit('permission-error', permissionError);
                      }
                      throw serverError;
                  });
            });

            await Promise.all(promises);

            toast({
                title: 'Users Seeded!',
                description: `${usersToSeed.length} users have been added to the Firestore database.`,
            });
            setIsUserSuccess(true);
        } catch (error: any) {
             if (error.code !== 'permission-denied') {
                 toast({
                    variant: 'destructive',
                    title: 'Error Seeding Users',
                    description: error.message || 'An unexpected error occurred.',
                });
            }
        } finally {
            setIsUserLoading(false);
        }
    };


    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow container mx-auto px-4 py-8 md:py-12 flex items-center justify-center">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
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
                </div>
            </main>
            <Footer />
        </div>
    );

    