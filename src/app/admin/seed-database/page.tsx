
'use client';

import { useState, useEffect } from 'react';
import { collection, doc, setDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import type { Tool, UserProfile, Transaction, CompanyIntelligenceStore, OperationsArea } from '@/lib/types';
import { ALL_OPERATIONS_AREAS } from '@/lib/types';
import { Loader2, Database, Check, AlertTriangle, Users, Receipt, Server, MessageSquare, Lightbulb, UserCog } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

const toolsToSeed: Omit<Tool, 'id' | 'is_featured'>[] = [
    {
        name: 'Company Intelligence',
        description: 'Ask questions and get insights from your company data.',
        longDescription: 'Connect to your internal knowledge bases and get answers from an AI agent that understands your business. Query across filestores for sales, marketing, finance, and more to make data-driven decisions.',
        category: 'DataQuery',
        operations_area: [...ALL_OPERATIONS_AREAS],
        coin_cost: 1,
        rating: 5.0,
        iconName: 'BrainCircuit',
        apiDetails: 'This tool uses a special interface and does not take simple text input.',
        placeholder: 'Navigate to the Intelligence Hub to use this tool.',
        creator: 'CompanyAI',
        apiProvider: 'Google Gemini',
    },
    {
        name: 'Chat with ChatGPT',
        description: 'An observable gateway to interact with OpenAI models.',
        longDescription: 'Use ChatGPT models within the company portal. All interactions are logged, providing insights into AI usage, costs, and popular use cases across different operational areas.',
        category: 'ChatGPT',
        operations_area: [...ALL_OPERATIONS_AREAS],
        coin_cost: 1,
        rating: 4.9,
        iconName: 'MessageSquare',
        apiDetails: 'Requires a user prompt. Model selection is optional. Returns a chat response.',
        placeholder: 'ask a question, optionally, include a file/image in your query',
        creator: 'CompanyAI',
        apiProvider: 'OpenAI',
    },
    {
        name: 'AI Content Generator',
        description: 'Create high-quality articles and marketing copy in seconds.',
        longDescription: 'Leverage advanced AI to produce engaging, relevant, and SEO-friendly content for your blog, website, or social media. Overcome writer\'s block and scale your content strategy effortlessly.',
        category: 'TextGeneration',
        operations_area: ['marketing'],
        coin_cost: 3,
        rating: 4.8,
        iconName: 'FileText',
        apiDetails: 'API requires a topic (string) and desired length (short, medium, long). Returns a JSON object with the generated text.',
        placeholder: 'e.g., "Write a short blog post about the benefits of AI in marketing."',
        creator: 'CompanyAI',
        apiProvider: 'Anthropic - Claude',
    },
    {
        name: 'Vision API',
        description: 'Analyze images to detect objects, faces, and text.',
        longDescription: 'Unlock powerful insights from your images. Our Vision API can identify objects, read printed and handwritten text, and even understand emotional sentiment from facial expressions. Perfect for content moderation, digital asset management, and more.',
        category: 'ImageAnalysis',
        operations_area: ['engineering', 'marketing'],
        coin_cost: 5,
        rating: 4.6,
        iconName: 'ScanEye',
        apiDetails: 'API requires an image URL. Returns a JSON object with detected labels, text, and object coordinates.',
        placeholder: 'Provide an image URL to analyze...',
        creator: 'CompanyAI',
        apiProvider: 'Google Studio',
    },
    {
        name: 'Code Assistant',
        description: 'Get AI-powered code suggestions and bug fixes.',
        longDescription: 'Supercharge your development workflow. The Code Assistant provides intelligent code completion, helps you debug complex issues, and can even translate code between different programming languages. Supports Python, JavaScript, Java, and more.',
        category: 'CodeHelper',
        operations_area: ['engineering'],
        coin_cost: 4,
        rating: 4.9,
        iconName: 'Code',
        apiDetails: 'API requires a code snippet (string) and the programming language. Specify the action (complete, debug, translate). Returns the modified code snippet.',
        placeholder: 'Enter your code snippet here and describe what you need help with...',
        creator: 'CompanyAI',
        apiProvider: 'OpenAI',
    },
    {
        name: 'Text Summarizer',
        description: 'Condense long articles and documents into key points.',
        longDescription: 'Save time and get the gist of any text in an instant. Our Text Summarizer uses natural language processing to extract the most important sentences and concepts, providing you with a concise and accurate summary.',
        category: 'ContentSummarization',
        operations_area: ['delivery', 'sales', 'marketing'],
        coin_cost: 2,
        rating: 4.5,
        iconName: 'Bot',
        apiDetails: 'API requires a block of text (string). Returns a JSON object containing the summarized text.',
        placeholder: 'Paste your article, report, or any long text here to summarize it...',
        creator: 'CompanyAI',
        apiProvider: 'Anthropic - Claude',
    },
    {
        name: 'Sales Lead Qualifier',
        description: 'Automatically qualify leads from a LinkedIn profile.',
        longDescription: 'Provide a LinkedIn profile URL and your qualification criteria to get an AI-powered analysis of whether the lead is a good fit. Saves you time on manual research and helps you focus on the most promising prospects.',
        category: 'LeadGeneration',
        operations_area: ['sales'],
        coin_cost: 5,
        rating: 4.7,
        iconName: 'UserSearch',
        apiDetails: 'API requires a LinkedIn profile URL (string) and qualification criteria (string).',
        placeholder: 'e.g., "Must be a decision-maker in a tech company with over 50 employees."',
        creator: 'CompanyAI',
        apiProvider: 'LinkedIn',
    },
    {
        name: 'Extract from PDF',
        description: 'Upload a PDF to extract its contents or generate a summary.',
        longDescription: 'Effortlessly pull text from any PDF document. This tool is perfect for digitizing scanned documents, extracting information from reports, or making content searchable.',
        category: 'DocumentProcessing',
        operations_area: ['finance', 'sales', 'marketing', 'engineering', 'delivery'],
        coin_cost: 5,
        rating: 4.5,
        iconName: 'FileScan',
        apiDetails: 'API requires a PDF file upload and an action (extract, summarize, both). Returns the extracted text or summary.',
        placeholder: 'Upload your PDF file.',
        creator: 'CompanyAI',
        apiProvider: 'OCR',
    },
    {
        name: 'Generic Webhook Tool',
        description: 'A reusable tool for sending text input to any configured webhook.',
        longDescription: 'This tool serves as a template for creating new webhook-based integrations. Provide a simple text input, and it will securely call a pre-configured webhook endpoint and return the response. Ideal for quick integrations and workflow automation.',
        category: 'CodeHelper',
        operations_area: ['engineering'],
        coin_cost: 1,
        rating: 4.0,
        iconName: 'Server',
        apiDetails: 'API requires a simple text input (string). It calls the GENERIC_WEBHOOK_URL environment variable.',
        placeholder: 'Enter your text input here...',
        creator: 'CompanyAI',
        apiProvider: 'Apify',
    },
    {
        name: 'Request: Lead Qualification Build',
        description: 'Request a custom AI-powered lead qualification automation build.',
        longDescription: 'Submit your requirements for a bespoke lead qualification workflow. Our team will build an automation that fits your exact process, from trigger to outcome.',
        category: 'CustomRequest',
        operations_area: [...ALL_OPERATIONS_AREAS],
        coin_cost: 0,
        rating: 5.0,
        iconName: 'MailPlus',
        apiDetails: 'This tool is a request form. It does not have a direct API.',
        placeholder: 'Describe your desired process flow and outcome.',
        creator: 'Automation Team',
        apiProvider: 'Internal',
    },
    {
        name: 'Request: Social Media Strategy Build',
        description: 'Request a custom social media content strategy and automation build.',
        longDescription: 'Define your social media goals, platforms, and available assets. Our team will design and build an automated content strategy to increase your reach and engagement.',
        category: 'CustomRequest',
        operations_area: ['marketing', 'sales'],
        coin_cost: 0,
        rating: 5.0,
        iconName: 'Megaphone',
        apiDetails: 'This tool is a request form. It does not have a direct API.',
        placeholder: 'Describe the process flow you want to automate and the outcome you want to achieve.',
        creator: 'Automation Team',
        apiProvider: 'Internal',
    },
    {
        name: 'Request: Warm Talent Outreach Build',
        description: 'Request a custom automation for warm talent outreach campaigns.',
        longDescription: 'Automate the delivery of personalized industry insights and company news to high-value potential hires. Submit your requirements to get started.',
        category: 'CustomRequest',
        operations_area: ['human resources'],
        coin_cost: 0,
        rating: 5.0,
        iconName: 'UserPlus',
        apiDetails: 'This tool is a request form. It does not have a direct API.',
        placeholder: 'Describe the project, what content you want to deliver, and the general outcome.',
        creator: 'Automation Team',
        apiProvider: 'Internal',
    },
    {
        name: 'General Request: AI Automation',
        description: 'Can we build it? If you have a process ripe for automation, ask us if it\'s possible!',
        longDescription: 'Use this form to submit a general request for a new AI-powered automation. If you have a process or workflow that is manual, repetitive, or could benefit from AI, let our team know. We will evaluate the feasibility and a potential impact.',
        category: 'CustomRequest',
        operations_area: [...ALL_OPERATIONS_AREAS],
        coin_cost: 0,
        rating: 5.0,
        iconName: 'Lightbulb',
        apiDetails: 'This tool is a request form. It does not have a direct API.',
        placeholder: 'Describe the process you want to automate and the desired outcome.',
        creator: 'Automation Team',
        apiProvider: 'Internal',
    },
    {
        name: 'Submit Workflow Tool',
        description: 'Submit your Automation workflow for review.',
        longDescription: 'Submit your Automation workflow for review. If approved, it will be added to our marketplace. Describe its function, expected results, and upload the workflow JSON file.',
        category: 'CustomRequest',
        operations_area: [...ALL_OPERATIONS_AREAS],
        coin_cost: 10,
        rating: 5.0,
        iconName: 'UploadCloud',
        apiDetails: 'This tool is a submission form.',
        placeholder: 'Fill out the workflow details.',
        creator: 'Community',
        apiProvider: 'Internal',
    }
];

const personalToolsToSeed: (Omit<Tool, 'id' | 'is_featured' | 'category'> & { ownerId: string })[] = [
    {
        ownerId: 'M6hND0pMR8OHxYmEAaF7ZSvcKRT2',
        name: 'Weekly Project Report',
        description: "Weekly progress report, pulling in KANBAN from Asana and team members updates. From Project Team Leads, pulls in company emails to clients regarding assigned projects and internal company chats and emails, from team leads and team members and summarizes chronologically to find supporting patterns.",
        longDescription: "Weekly progress report, pulling in KANBAN from Asana and team members updates. From Project Team Leads, pulls in company emails to clients regarding assigned projects and internal company chats and emails, from team leads and team members and summarizes chronologically to find supporting patterns.",
        operations_area: ['delivery'],
        coin_cost: 2,
        rating: 5.0,
        iconName: 'FileText',
        apiDetails: 'This tool is a custom automation. The interface provides a dropdown to select a project.',
        placeholder: 'Select a project to generate a report.',
        creator: 'Company Demo User',
        apiProvider: 'Google Workplace',
    },
    {
        ownerId: 'A8MS9C31wPV7ZONh7ilqdvCL5cb2',
        name: 'Weekly Project Report',
        description: "Weekly progress report, pulling in KANBAN from Asana and team members updates. From Project Team Leads, pulls in company emails to clients regarding assigned projects and internal company chats and emails, from team leads and team members and summarizes chronologically to find supporting patterns.",
        longDescription: "Weekly progress report, pulling in KANBAN from Asana and team members updates. From Project Team Leads, pulls in company emails to clients regarding assigned projects and internal company chats and emails, from team leads and team members and summarizes chronologically to find supporting patterns.",
        operations_area: ['delivery'],
        coin_cost: 2,
        rating: 5.0,
        iconName: 'FileText',
        apiDetails: 'This tool is a custom automation. The interface provides a dropdown to select a project.',
        placeholder: 'Select a project to generate a report.',
        creator: 'InternalAI User',
        apiProvider: 'Google Workplace',
    }
];


// Function to add 'is_featured' to a random subset of tools
const getToolsWithFeatures = (): (Omit<Tool, 'id'> & { id: string })[] => {
    const tools = [...toolsToSeed];
    const featuredIndices = new Set<number>();
    
    // Always feature these specific tools
    const mustFeature = ['Company Intelligence', 'Chat with ChatGPT', 'Extract from PDF'];
    
    tools.forEach((tool, index) => {
        if (mustFeature.includes(tool.name)) {
            featuredIndices.add(index);
        }
    });
    
    const toolList = tools.map((tool, index) => ({
        ...tool,
        id: tool.name.toLowerCase().replace(/:/g, '').replace(/\s+/g, '-'),
        is_featured: featuredIndices.has(index)
    }));

    // Ensure company intelligence is first if it is featured
    const companyIntelTool = toolList.find(t => t.id === 'company-intelligence');
    if (companyIntelTool && companyIntelTool.is_featured) {
        return [
            companyIntelTool,
            ...toolList.filter(t => t.id !== 'company-intelligence')
        ];
    }
    return toolList;
};

const usersToSeed: Omit<UserProfile, 'created_at' | 'updated_at'>[] = [
    {
        uid: 'user-tony-danza',
        displayName: 'Tony Danza (CEO)',
        email: 'tony.danza@example.com',
        photoURL: 'https://picsum.photos/seed/tony/200/200',
        coins: 0,
        access_level: 'super-admin',
        operations_area: ['finance', 'sales', 'marketing', 'engineering', 'delivery', 'human resources']
    },
    {
        uid: 'user-kurt-cobain',
        displayName: 'Kurt Cobain (Pre-Sales Engineer)',
        email: 'kurt.cobain@example.com',
        photoURL: 'https://picsum.photos/seed/kurt/200/200',
        coins: 0,
        access_level: 'data-user',
        operations_area: ['sales', 'marketing', 'engineering']
    },
    {
        uid: 'user-audrey-hepburn',
        displayName: 'Audrey Hepburn (Developer)',
        email: 'audrey.hepburn@example.com',
        photoURL: 'https://picsum.photos/seed/audrey/200/200',
        coins: 0,
        access_level: 'super-admin',
        operations_area: ['engineering', 'human resources']
    },
    {
        uid: 'A8MS9C31wPV7ZONh7ilqdvCL5cb2',
        displayName: 'InternalAI User',
        email: 'adam_os@hotmail.com',
        photoURL: null,
        coins: 2000,
        access_level: 'super-admin',
        operations_area: [...ALL_OPERATIONS_AREAS]
    },
    {
        uid: 'M6hND0pMR8OHxYmEAaF7ZSvcKRT2',
        displayName: 'Company Demo User',
        email: 'contact@talent-associates.com',
        photoURL: 'https://picsum.photos/seed/talent/200/200',
        coins: 2500,
        access_level: 'super-admin',
        operations_area: [...ALL_OPERATIONS_AREAS]
    }
];

const generateTransactions = (tools: (Omit<Tool, 'id'> & { id: string })[]): (Omit<Transaction, 'tool_run_id' | 'created_at' | 'updated_at' | 'tool_id'> & { tool_name: string, date: Date })[] => {
    const transactions: (Omit<Transaction, 'tool_run_id' | 'created_at' | 'updated_at' | 'tool_id'> & { tool_name: string, date: Date })[] = [];
    const userIds = usersToSeed.map(u => u.uid);
    const now = new Date();

    const generateDate = (daysAgo: number, spread: number = 0) => {
        const date = new Date();
        date.setDate(date.getDate() - daysAgo);
        const randomHour = Math.floor(Math.random() * 24);
        const randomMinute = Math.floor(Math.random() * 60);
        date.setHours(randomHour, randomMinute, 0, 0);

        if (spread > 0) {
            const spreadDays = Math.floor(Math.random() * spread);
            date.setDate(date.getDate() - spreadDays);
        }
        return date;
    };

    // Helper to create a single transaction
    const createTransaction = (date: Date) => {
        const randomTool = tools[Math.floor(Math.random() * tools.length)];
        const randomUser = userIds[Math.floor(Math.random() * userIds.length)];
        return {
            user_id: randomUser,
            tool_name: randomTool.name,
            input_data: `Mock input for ${randomTool.name}`,
            output_data: `Mock output for ${randomTool.name}`,
            coins_earned: randomTool.coin_cost,
            date: date,
        };
    };
    
    // --- Generate Transactions based on user's logic ---

    // **Last 24 hours:** Simulate high usage for today
    for (let i = 0; i < 25; i++) {
        transactions.push(createTransaction(generateDate(0)));
    }
    
    // **Last 7 days:** Simulate consistent daily usage
    for (let day = 1; day < 7; day++) {
        for (let i = 0; i < 20; i++) { // ~20 transactions per day
            transactions.push(createTransaction(generateDate(day)));
        }
    }

    // **Last 30 days:** Simulate slightly lower usage for the preceding weeks
    for (let day = 7; day < 30; day++) {
        for (let i = 0; i < 10; i++) { // ~10 transactions per day
            transactions.push(createTransaction(generateDate(day)));
        }
    }

    // **Last Year:** Fill in the rest of the year with sparse, growing data
    // Approx 7 months ago was start date
    const startMonth = 7;
    for (let month = 1; month < startMonth; month++) {
        const transactionsPerMonth = 15 + month * 5; // Start with ~15, grow to ~45
        for (let i = 0; i < transactionsPerMonth; i++) {
            const daysInThatMonth = 30 * month;
            transactions.push(createTransaction(generateDate(daysInThatMonth, 28))); // Spread transactions over the month
        }
    }
    
    return transactions.filter(t => t.date <= now);
};



const filestoreToSeed: Omit<CompanyIntelligenceStore, 'id' | 'created_at' | 'updated_at'> = {
    name: "Initial Test Filestore",
    description: "This is the first filestore created for testing purposes.",
    operations_area: 'sales',
    fileSearchStoreId: "testfilestore-p3a8f8z445rq",
    fileSearchStoreName: "fileSearchStores/testfilestore-p3a8f8z445rq",
    schemaId: '', // Added missing property
    creator_uid: "A8MS9C31wPV7ZONh7ilqdvCL5cb2" // Super Admin user
};


export default function SeedDatabasePage() {
    const firestore = useFirestore();
    const { toast } = useToast();
    const [isToolLoading, setIsToolLoading] = useState(false);
    const [isToolSuccess, setIsToolSuccess] = useState(false);
    const [isUserLoading, setIsUserLoading] = useState(false);
    const [isUserSuccess, setIsUserSuccess] = useState(false);
    const [isTransactionLoading, setIsTransactionLoading] = useState(false);
    const [isTransactionSuccess, setIsTransactionSuccess] = useState(false);
    const [isFilestoreLoading, setIsFilestoreLoading] = useState(false);
    const [isFilestoreSuccess, setIsFilestoreSuccess] = useState(false);
    const [isPersonalToolLoading, setIsPersonalToolLoading] = useState(false);
    const [isPersonalToolSuccess, setIsPersonalToolSuccess] = useState(false);

    const [toolsToSeedWithFeatures, setToolsToSeedWithFeatures] = useState<(Omit<Tool, 'id'> & { id: string })[]>([]);

    useEffect(() => {
        // Wrap the random tool selection in useEffect to prevent hydration mismatch.
        // This ensures the random selection only happens on the client-side.
        setToolsToSeedWithFeatures(getToolsWithFeatures());
    }, []);

    
    const handleSeedTools = async () => {
        setIsToolLoading(true);
        setIsToolSuccess(false);
        if (!firestore) {
            toast({ variant: 'destructive', title: 'Error', description: "Firestore is not initialized." });
            setIsToolLoading(false);
            return;
        }

        const promises = toolsToSeedWithFeatures.map((toolData) => {
            const docRef = doc(firestore, 'tools', toolData.id);
            return setDoc(docRef, toolData, { merge: true }).catch(serverError => {
                 const permissionError = new FirestorePermissionError({
                    path: docRef.path,
                    operation: 'create',
                    requestResourceData: toolData,
                });
                errorEmitter.emit('permission-error', permissionError);
                // Throw to make Promise.all fail
                throw permissionError;
            });
        });

        try {
            await Promise.all(promises);
            toast({ title: 'Database Seeded!', description: `${toolsToSeedWithFeatures.length} tools have been added.` });
            setIsToolSuccess(true);
        } catch (error: any) {
            if (error.name !== 'FirebaseError') {
                 toast({ variant: 'destructive', title: 'Error Seeding Tools', description: error.message });
            }
        } finally {
            setIsToolLoading(false);
        }
    };
    
    const handleSeedUsers = async () => {
        setIsUserLoading(true);
        setIsUserSuccess(false);
        if (!firestore) {
            toast({ variant: 'destructive', title: 'Error', description: "Firestore is not initialized." });
            setIsUserLoading(false);
            return;
        }

        const now = new Date().toISOString();
        const promises = usersToSeed.map((userData) => {
            const docRef = doc(firestore, 'users', userData.uid);
            const userWithTimestamps: UserProfile = { 
                ...userData, 
                created_at: now, 
                updated_at: now 
            };
            if(userData.uid === 'A8MS9C31wPV7ZONh7ilqdvCL5cb2') {
                userWithTimestamps.created_at = "2025-11-17T08:47:45.386Z";
                userWithTimestamps.updated_at = "2025-11-17T08:47:45.386Z";
            }
            return setDoc(docRef, userWithTimestamps, { merge: true }).catch(serverError => {
                const permissionError = new FirestorePermissionError({
                    path: docRef.path,
                    operation: 'create',
                    requestResourceData: userWithTimestamps,
                });
                errorEmitter.emit('permission-error', permissionError);
                throw permissionError;
            });
        });

        try {
            await Promise.all(promises);
            toast({ title: 'Users Seeded!', description: `${usersToSeed.length} users have been added.` });
            setIsUserSuccess(true);
        } catch (error: any) {
            if (error.name !== 'FirebaseError') {
                toast({ variant: 'destructive', title: 'Error Seeding Users', description: error.message });
            }
        } finally {
            setIsUserLoading(false);
        }
    };

    const handleSeedTransactions = async () => {
        setIsTransactionLoading(true);
        setIsTransactionSuccess(false);
         if (!firestore) {
            toast({ variant: 'destructive', title: 'Error', description: "Firestore is not initialized." });
            setIsTransactionLoading(false);
            return;
        }
        
        const transactionsToSeed = generateTransactions(toolsToSeedWithFeatures);
        const toolIdMap = new Map(toolsToSeedWithFeatures.map(t => [t.name, t.id]));
        const promises = transactionsToSeed.map((transData, index) => {
            const transactionTime = transData.date.toISOString();
            const collectionRef = collection(firestore, `users/${transData.user_id}/transactions`);
            const docRef = doc(collectionRef);
            const toolId = toolIdMap.get(transData.tool_name);

            if (!toolId) {
                console.warn(`Could not find tool ID for tool name: "${transData.tool_name}". Skipping transaction.`);
                return Promise.resolve();
            }

            const { tool_name, date, ...restOfTransData } = transData;
            const transactionWithDetails: Transaction = {
                ...restOfTransData,
                tool_id: toolId,
                tool_run_id: docRef.id,
                created_at: transactionTime,
                updated_at: transactionTime,
            };

            return setDoc(docRef, transactionWithDetails).catch(serverError => {
                const permissionError = new FirestorePermissionError({
                    path: docRef.path,
                    operation: 'create',
                    requestResourceData: transactionWithDetails,
                });
                errorEmitter.emit('permission-error', permissionError);
                throw permissionError;
            });
        });

        try {
            await Promise.all(promises);
            toast({ title: 'Transactions Seeded!', description: `${transactionsToSeed.length} transactions have been added.` });
            setIsTransactionSuccess(true);
        } catch (error: any) {
             if (error.name !== 'FirebaseError') {
                toast({ variant: 'destructive', title: 'Error Seeding Transactions', description: error.message });
            }
        } finally {
            setIsTransactionLoading(false);
        }
    };

    const handleSeedFilestore = async () => {
        setIsFilestoreLoading(true);
        setIsFilestoreSuccess(false);
        if (!firestore) {
            toast({ variant: 'destructive', title: 'Error', description: "Firestore is not initialized." });
            setIsFilestoreLoading(false);
            return;
        }
    
        try {
            const now = new Date().toISOString();
            // Use a static ID for the initial filestore to prevent duplicates
            const filestoreId = 'initial-test-filestore';
            const docRef = doc(firestore, 'company_intelligence', filestoreId);
    
            const newFilestore: CompanyIntelligenceStore = {
                ...filestoreToSeed,
                id: filestoreId,
                created_at: now,
                updated_at: now,
            };
    
            // Use setDoc with merge to create or overwrite the document
            setDoc(docRef, newFilestore, { merge: true }).catch(serverError => {
                 const permissionError = new FirestorePermissionError({
                    path: docRef.path,
                    operation: 'create', // or 'write'
                    requestResourceData: newFilestore,
                });
                errorEmitter.emit('permission-error', permissionError);
                throw permissionError;
            });
    
            toast({ title: 'Filestore Seeded!', description: `"${newFilestore.name}" has been created/updated.` });
            setIsFilestoreSuccess(true);
        } catch (error: any) {
            if (error.name !== 'FirebaseError') {
                 toast({ variant: 'destructive', title: 'Error Seeding Filestore', description: error.message });
            }
        } finally {
            setIsFilestoreLoading(false);
        }
    };

    const handleSeedPersonalTools = async () => {
        setIsPersonalToolLoading(true);
        setIsPersonalToolSuccess(false);
        if (!firestore) {
            toast({ variant: 'destructive', title: 'Error', description: "Firestore is not initialized." });
            setIsPersonalToolLoading(false);
            return;
        }

        const promises = personalToolsToSeed.map((toolData) => {
            // Generate a unique ID for the tool based on its name and owner, to avoid duplicates for the same user
            const toolId = `${toolData.name.toLowerCase().replace(/\s+/g, '-')}-${toolData.ownerId.slice(0, 5)}`;
            const personalToolRef = doc(firestore, 'personal-tools', toolId);
            
            const newTool: Omit<Tool, 'is_featured' | 'category'> & {id: string, is_featured: boolean, category: string, ownerId: string} = {
                ...toolData,
                id: toolId,
                is_featured: false, // Personal tools are not featured
                category: 'Personal'
            };

            return setDoc(personalToolRef, newTool, { merge: true }).catch(serverError => {
                 const permissionError = new FirestorePermissionError({
                    path: personalToolRef.path,
                    operation: 'create',
                    requestResourceData: newTool,
                });
                errorEmitter.emit('permission-error', permissionError);
                throw permissionError;
            });
        });

        try {
            await Promise.all(promises);
            toast({ title: 'Personal Tools Seeded!', description: `${personalToolsToSeed.length} personal tool(s) have been added.` });
            setIsPersonalToolSuccess(true);
        } catch (error: any) {
            if (error.name !== 'FirebaseError') {
                 toast({ variant: 'destructive', title: 'Error Seeding Personal Tools', description: error.message });
            }
        } finally {
            setIsPersonalToolLoading(false);
        }
    };

    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow container mx-auto px-4 py-8 md:py-12 flex flex-col items-center justify-start">
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-8 w-full">
                    {/* Seed Tools */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 font-headline"><Database className="h-6 w-6" />Seed Tools</CardTitle>
                            <CardDescription>Populate 'tools' collection.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isToolSuccess ? <SeedingSuccessMessage /> : <SeedingWarningMessage message="This will overwrite existing tools with the same ID." />}
                        </CardContent>
                        <CardFooter>
                            <Button onClick={handleSeedTools} disabled={isToolLoading || isToolSuccess || toolsToSeedWithFeatures.length === 0} size="lg" className="w-full">
                                {isToolLoading ? <LoadingSpinner text="Seeding..." /> : isToolSuccess ? <SuccessButtonContent text="Tools Seeded" /> : 'Seed Tools'}
                            </Button>
                        </CardFooter>
                    </Card>

                    {/* Seed Users */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 font-headline"><Users className="h-6 w-6" />Seed Users</CardTitle>
                            <CardDescription>Populate 'users' collection.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isUserSuccess ? <SeedingSuccessMessage /> : <SeedingWarningMessage message="This will overwrite existing users with the same ID." />}
                        </CardContent>
                        <CardFooter>
                             <Button onClick={handleSeedUsers} disabled={isUserLoading || isUserSuccess} size="lg" className="w-full">
                                {isUserLoading ? <LoadingSpinner text="Seeding..." /> : isUserSuccess ? <SuccessButtonContent text="Users Seeded" /> : 'Seed Users'}
                            </Button>
                        </CardFooter>
                    </Card>
                    
                    {/* Seed Personal Tools */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 font-headline"><UserCog className="h-6 w-6" />Seed Personal Tools</CardTitle>
                            <CardDescription>Populate 'personal-tools' collection.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isPersonalToolSuccess ? <SeedingSuccessMessage /> : <SeedingWarningMessage message="Adds tools to the root personal-tools collection." />}
                        </CardContent>
                        <CardFooter>
                             <Button onClick={handleSeedPersonalTools} disabled={isPersonalToolLoading || isPersonalToolSuccess} size="lg" className="w-full">
                                {isPersonalToolLoading ? <LoadingSpinner text="Seeding..." /> : isPersonalToolSuccess ? <SuccessButtonContent text="Tools Seeded" /> : 'Seed Personal Tools'}
                            </Button>
                        </CardFooter>
                    </Card>

                    {/* Seed Transactions */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 font-headline"><Receipt className="h-6 w-6" />Seed Transactions</CardTitle>
                            <CardDescription>Populate transaction histories.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             {isTransactionSuccess ? <SeedingSuccessMessage /> : <SeedingWarningMessage message="This will add new transaction records for seeded users." />}
                        </CardContent>
                        <CardFooter>
                             <Button onClick={handleSeedTransactions} disabled={isTransactionLoading || isTransactionSuccess || toolsToSeedWithFeatures.length === 0} size="lg" className="w-full">
                                {isTransactionLoading ? <LoadingSpinner text="Seeding..." /> : isTransactionSuccess ? <SuccessButtonContent text="Transactions Seeded" /> : 'Seed Transactions'}
                            </Button>
                        </CardFooter>
                    </Card>

                     {/* Seed Filestore */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 font-headline"><Server className="h-6 w-6" />Seed Filestore</CardTitle>
                            <CardDescription>Populate initial filestore.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isFilestoreSuccess ? <SeedingSuccessMessage /> : <SeedingWarningMessage message="This will add/update one test filestore in the 'company_intelligence' collection." />}
                        </CardContent>
                        <CardFooter>
                             <Button onClick={handleSeedFilestore} disabled={isFilestoreLoading || isFilestoreSuccess} size="lg" className="w-full">
                                {isFilestoreLoading ? <LoadingSpinner text="Seeding..." /> : isFilestoreSuccess ? <SuccessButtonContent text="Filestore Seeded" /> : 'Seed Filestore'}
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            </main>
            <Footer />
        </div>
    );
}

// Helper Components for UI consistency
const SeedingSuccessMessage = () => (
    <div className="text-center p-4 bg-green-50 border border-green-200 rounded-lg">
        <Check className="h-10 w-10 text-green-500 mx-auto mb-2" />
        <h3 className="text-md font-semibold text-green-800">Seeding Successful!</h3>
    </div>
);

const SeedingWarningMessage = ({ message }: { message: string }) => (
    <div className="text-center p-4 bg-amber-50 border border-amber-200 rounded-lg">
        <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto mb-2" />
        <p className="text-sm text-amber-700">{message}</p>
    </div>
);

const LoadingSpinner = ({ text }: { text: string }) => (
    <>
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        {text}
    </>
);

const SuccessButtonContent = ({ text }: { text: string }) => (
    <>
        <Check className="mr-2 h-4 w-4" />
        {text}
    </>
);
