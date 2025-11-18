
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useCollection, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc, setDoc, updateDoc } from 'firebase/firestore';
import type { UserProfile, OperationsArea, MetadataSchema, GuardrailSettings, CompanyIntelligenceStore } from "@/lib/types";
import { ALL_OPERATIONS_AREAS } from '@/lib/types';
import { cn } from "@/lib/utils";
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { PlusCircle, Trash2, Server, Info, Loader2, Save, FilePlus, ChevronLeft } from 'lucide-react';

interface TabProps {
  userProfile: UserProfile;
}

const defaultGuardrails: GuardrailSettings = {
    topicalAlignment: true,
    jailbreak: false,
    sanitizePII: true,
    keywords: false,
    keywordList: '',
    nsfw: false,
    secretKeys: true,
    custom: false,
    customRule: '',
};


function CreateNewSchemaView({ userProfile, onBack }: { userProfile: UserProfile, onBack: () => void }) {
    const firestore = useFirestore();
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);

    // Form state for new schema
    const [schemaName, setSchemaName] = useState('');
    const [schemaDescription, setSchemaDescription] = useState('');
    const [schemaArea, setSchemaArea] = useState<OperationsArea | ''>('');
    const [metadataFields, setMetadataFields] = useState<string[]>([]);
    const [newFieldName, setNewFieldName] = useState('');
    const [guardrails, setGuardrails] = useState<GuardrailSettings>(defaultGuardrails);

    const handleAddField = () => {
        if (newFieldName && !metadataFields.includes(newFieldName)) {
            setMetadataFields([...metadataFields, newFieldName]);
            setNewFieldName('');
        }
    };

    const handleRemoveField = (fieldToRemove: string) => {
        setMetadataFields(metadataFields.filter(field => field !== fieldToRemove));
    };
    
    const handleGuardrailChange = (key: keyof GuardrailSettings, value: boolean | string) => {
        setGuardrails(prev => ({...prev, [key]: value}));
    };

    const handleSaveSchema = async () => {
        if (!firestore || !schemaArea || !schemaName) {
            toast({ variant: 'destructive', title: 'Error', description: 'Schema Name and Operational Area are required.' });
            return;
        }
        setIsSaving(true);
        const schemaRef = doc(collection(firestore, 'metadata_schemas'));
        const schemaData: Omit<MetadataSchema, 'id'> = {
            name: schemaName,
            description: schemaDescription,
            operations_area: schemaArea,
            metadataFields,
            guardrails,
            creator_uid: userProfile.uid,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        };

        try {
            await setDoc(schemaRef, schemaData).catch(serverError => {
                throw new FirestorePermissionError({ path: schemaRef.path, operation: 'create', requestResourceData: schemaData });
            });
            toast({ title: 'Success!', description: `Schema "${schemaName}" has been created.` });
            onBack();
        } catch (error: any) {
            if (error.name !== 'FirebaseError') {
                toast({ variant: 'destructive', title: 'Error Saving Schema', description: error.message || 'An unexpected error occurred.' });
            } else {
                 errorEmitter.emit('permission-error', error);
            }
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={onBack}><ChevronLeft className="h-5 w-5" /></Button>
                    <div className="flex-1">
                        <CardTitle>Create New Metadata Schema</CardTitle>
                        <CardDescription>Define a reusable schema for filestores.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Form Content from old ManageSchemasTab */}
                <fieldset disabled={isSaving} className="disabled:opacity-50 space-y-6">
                    <div className="space-y-2"><Label htmlFor="schema-name">Schema Name</Label><Input id="schema-name" placeholder="e.g., CRM Data, Support Tickets" value={schemaName} onChange={e => setSchemaName(e.target.value)} /></div>
                    <div className="space-y-2"><Label htmlFor="schema-desc">Description</Label><Textarea id="schema-desc" placeholder="A brief description of this schema..." value={schemaDescription} onChange={e => setSchemaDescription(e.target.value)} /></div>
                    <div className="space-y-2"><Label>Operational Area</Label><Select onValueChange={(value: OperationsArea) => setSchemaArea(value)} value={schemaArea}><SelectTrigger><SelectValue placeholder="Select an area..." /></SelectTrigger><SelectContent>{ALL_OPERATIONS_AREAS.map(area => (<SelectItem key={area} value={area} className="capitalize">{area}</SelectItem>))}</SelectContent></Select></div>
                    <Separator />
                    <div><Label className="text-lg font-semibold">Metadata Fields</Label><p className="text-sm text-muted-foreground mb-2">Define the schema for data uploaded to this filestore.</p><div className="flex items-center gap-2 mt-2"><Input placeholder="e.g., client_id" value={newFieldName} onChange={e => setNewFieldName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddField()} /><Button onClick={handleAddField} type="button"><PlusCircle className="mr-2 h-4 w-4" /> Add Field</Button></div><div className="mt-4 space-y-2">{metadataFields.length === 0 ? (<p className="text-sm text-muted-foreground text-center py-4 border-dashed border-2 rounded-lg">No metadata fields defined.</p>) : (metadataFields.map(field => (<div key={field} className="flex items-center justify-between bg-secondary p-2 rounded-md"><span className="font-mono text-sm">{field}</span><Button variant="ghost" size="icon" type="button" onClick={() => handleRemoveField(field)}><Trash2 className="h-4 w-4 text-destructive" /></Button></div>)))}</div></div>
                    <Separator />
                    <div><Label className="text-lg font-semibold">Default Guardrails</Label><p className="text-sm text-muted-foreground mb-2">Set default safety rules. These can be overridden per filestore.</p><div className="space-y-4 mt-2">
                        <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="topical-alignment-switch-new" className="cursor-pointer">Topical Alignment (within Operational Area scope)</Label><Switch id="topical-alignment-switch-new" checked={guardrails.topicalAlignment} onCheckedChange={(val) => handleGuardrailChange('topicalAlignment', val)} /></div>
                        <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="jailbreak-switch-new" className="cursor-pointer">Jailbreak/Prompt Injection Guard</Label><Switch id="jailbreak-switch-new" checked={guardrails.jailbreak} onCheckedChange={(val) => handleGuardrailChange('jailbreak', val)} /></div>
                        <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="pii-switch-new" className="cursor-pointer">Sanitize PII</Label><Switch id="pii-switch-new" checked={guardrails.sanitizePII} onCheckedChange={(val) => handleGuardrailChange('sanitizePII', val)} /></div>
                        <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="nsfw-switch-new" className="cursor-pointer">Block NSFW Content</Label><Switch id="nsfw-switch-new" checked={guardrails.nsfw} onCheckedChange={(val) => handleGuardrailChange('nsfw', val)} /></div>
                        <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="keys-switch-new" className="cursor-pointer">Block Secret Keys / Credentials</Label><Switch id="keys-switch-new" checked={guardrails.secretKeys} onCheckedChange={(val) => handleGuardrailChange('secretKeys', val)} /></div>
                        <div className="p-3 border rounded-md space-y-2"><div className="flex items-center justify-between"><Label htmlFor="keywords-switch-new" className="cursor-pointer">Block Specific Keywords</Label><Switch id="keywords-switch-new" checked={guardrails.keywords} onCheckedChange={(val) => handleGuardrailChange('keywords', val)} /></div>{guardrails.keywords && (<Textarea placeholder="Enter comma-separated keywords..." value={guardrails.keywordList} onChange={(e) => handleGuardrailChange('keywordList', e.target.value)} className="mt-2 bg-background" />)}</div>
                        <div className="p-3 border rounded-md space-y-2"><div className="flex items-center justify-between"><Label htmlFor="custom-switch-new" className="cursor-pointer">Enable Custom Guardrails</Label><Switch id="custom-switch-new" checked={guardrails.custom} onCheckedChange={(val) => handleGuardrailChange('custom', val)} /></div>{guardrails.custom && (<Textarea placeholder="Define custom rules or instructions..." value={guardrails.customRule} onChange={(e) => handleGuardrailChange('customRule', e.target.value)} className="mt-2 bg-background" />)}</div>
                    </div></div>
                </fieldset>
                 <div className="flex justify-end pt-6">
                    <Button size="lg" disabled={isSaving} onClick={handleSaveSchema}>
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        {isSaving ? 'Saving...' : 'Save New Schema'}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}


export default function ManageSchemasTab({ userProfile }: TabProps) {
    const firestore = useFirestore();
    const { toast } = useToast();
    const [view, setView] = useState<'browse' | 'create'>('browse');
    const [selectedArea, setSelectedArea] = useState<OperationsArea | ''>('');
    const [selectedFilestoreId, setSelectedFilestoreId] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    // Form state for editing
    const [currentSchemaId, setCurrentSchemaId] = useState<string | null>(null);
    const [metadataFields, setMetadataFields] = useState<string[]>([]);
    const [newFieldName, setNewFieldName] = useState('');
    const [guardrails, setGuardrails] = useState<GuardrailSettings>(defaultGuardrails);

    // Data fetching for browsing
    const filestoresQuery = useMemoFirebase(() => {
        if (!firestore || !selectedArea) return null;
        return query(collection(firestore, 'company_intelligence'), where('operations_area', '==', selectedArea));
    }, [firestore, selectedArea]);
    const { data: filestores, isLoading: isLoadingFilestores } = useCollection<CompanyIntelligenceStore>(filestoresQuery);

    const schemaDocRef = useMemoFirebase(() => {
        if (!firestore || !currentSchemaId) return null;
        return doc(firestore, 'metadata_schemas', currentSchemaId);
    }, [firestore, currentSchemaId]);
    const { data: selectedSchema, isLoading: isLoadingSchema } = useDoc<MetadataSchema>(schemaDocRef);
    
    // Effect to update form state when a filestore is selected
    useEffect(() => {
        const filestore = filestores?.find(fs => fs.id === selectedFilestoreId);
        if (filestore) {
            setCurrentSchemaId(filestore.schemaId);
        } else {
            setCurrentSchemaId(null);
        }
    }, [selectedFilestoreId, filestores]);

    // Effect to populate form when a schema is loaded for editing
    useEffect(() => {
        if (selectedSchema) {
            setMetadataFields(selectedSchema.metadataFields || []);
            setGuardrails({ ...defaultGuardrails, ...selectedSchema.guardrails });
        } else if (!isLoadingSchema) {
            setMetadataFields([]);
            setGuardrails(defaultGuardrails);
        }
    }, [selectedSchema, isLoadingSchema]);

    // Reset filestore selection when area changes
    useEffect(() => {
      setSelectedFilestoreId(null);
    }, [selectedArea])

    // Handlers for direct editing
    const handleAddField = () => { if (newFieldName && !metadataFields.includes(newFieldName)) { setMetadataFields([...metadataFields, newFieldName]); setNewFieldName(''); } };
    const handleRemoveField = (field: string) => setMetadataFields(metadataFields.filter(f => f !== field));
    const handleGuardrailChange = (key: keyof GuardrailSettings, value: boolean | string) => setGuardrails(prev => ({ ...prev, [key]: value }));

    const handleSaveChanges = async () => {
        if (!firestore || !currentSchemaId) { toast({ variant: 'destructive', title: 'Error', description: 'No schema selected for saving.' }); return; }
        setIsSaving(true);
        const schemaRef = doc(firestore, 'metadata_schemas', currentSchemaId);
        try {
            await updateDoc(schemaRef, { metadataFields, guardrails, updated_at: new Date().toISOString() }).catch(err => {
                throw new FirestorePermissionError({ path: schemaRef.path, operation: 'update', requestResourceData: { metadataFields, guardrails } });
            });
            toast({ title: 'Success!', description: `Schema has been updated.` });
        } catch (error: any) {
             if (error.name !== 'FirebaseError') {
                toast({ variant: 'destructive', title: 'Error Saving Schema', description: error.message || 'An unexpected error occurred.' });
            } else {
                 errorEmitter.emit('permission-error', error);
            }
        } finally {
            setIsSaving(false);
        }
    };
    
    if (view === 'create') {
        return <CreateNewSchemaView userProfile={userProfile} onBack={() => setView('browse')} />;
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div className="lg:col-span-1 space-y-6">
                <Card>
                    <CardHeader><CardTitle>1. Find a Schema to Edit</CardTitle><CardDescription>Browse filestores to find and edit their assigned schema.</CardDescription></CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2"><Label>Operational Area</Label><Select onValueChange={(v: OperationsArea) => setSelectedArea(v)} value={selectedArea}><SelectTrigger><SelectValue placeholder="Select an area..." /></SelectTrigger><SelectContent>{ALL_OPERATIONS_AREAS.map(a => <SelectItem key={a} value={a} className="capitalize">{a}</SelectItem>)}</SelectContent></Select></div>
                        {selectedArea && (<div className="space-y-2 pt-4">
                            <Label>Filestores in "{selectedArea}"</Label>
                            {isLoadingFilestores ? <Skeleton className="h-24 w-full" /> : !filestores || filestores.length === 0 ? <Alert><Server className="h-4 w-4" /><AlertTitle>No Filestores Found</AlertTitle><AlertDescription>No filestores exist for this operational area.</AlertDescription></Alert> : <div className="border rounded-md p-2 space-y-1 max-h-80 overflow-y-auto">{filestores.map(store => <div key={store.id} className={cn("flex items-center space-x-3 p-2 rounded-md transition-colors cursor-pointer", selectedFilestoreId === store.id ? "bg-primary/10 border-primary/50 border" : "hover:bg-muted")} onClick={() => setSelectedFilestoreId(store.id === selectedFilestoreId ? null : store.id)}><div className="flex-1"><p className="font-semibold">{store.name}</p><p className="text-xs text-muted-foreground">Schema: {store.schemaId}</p></div></div>)}</div>}
                        </div>)}
                    </CardContent>
                </Card>
                 <Button className="w-full" onClick={() => setView('create')}><FilePlus className="mr-2 h-4 w-4" /> Create New Schema</Button>
            </div>
            
            <div className="lg:col-span-2 space-y-6">
                <Card>
                    <CardHeader><CardTitle>2. Edit Schema</CardTitle><CardDescription>{selectedSchema ? `Editing schema: ${selectedSchema.name}` : "Select a filestore to load its schema."}</CardDescription></CardHeader>
                    <CardContent className="space-y-6">
                        {!selectedFilestoreId || !currentSchemaId ? <Alert><Info className="h-4 w-4" /><AlertTitle>Select a Filestore</AlertTitle><AlertDescription>Choose a filestore from the left panel to edit its schema.</AlertDescription></Alert> : isLoadingSchema ? <div className="space-y-4"><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div> : <fieldset disabled={isSaving} className="disabled:opacity-50 space-y-6">
                            <div><Label className="text-lg font-semibold">Metadata Fields</Label><p className="text-sm text-muted-foreground mb-2">Directly add or remove fields from the <span className="font-bold">{selectedSchema?.name}</span> schema.</p><div className="flex items-center gap-2 mt-2"><Input placeholder="e.g., client_id" value={newFieldName} onChange={e => setNewFieldName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddField()} /><Button onClick={handleAddField} type="button"><PlusCircle className="mr-2 h-4 w-4" /> Add Field</Button></div><div className="mt-4 space-y-2">{metadataFields.length === 0 ? (<p className="text-sm text-muted-foreground text-center py-4 border-dashed border-2 rounded-lg">No metadata fields defined.</p>) : (metadataFields.map(field => (<div key={field} className="flex items-center justify-between bg-secondary p-2 rounded-md"><span className="font-mono text-sm">{field}</span><Button variant="ghost" size="icon" type="button" onClick={() => handleRemoveField(field)}><Trash2 className="h-4 w-4 text-destructive" /></Button></div>)))}</div></div>
                            <Separator />
                            <div><Label className="text-lg font-semibold">Default Guardrails</Label><p className="text-sm text-muted-foreground mb-2">Set default safety rules. These can be overridden per filestore.</p><div className="space-y-4 mt-2">
                                <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="topical-alignment-switch" className="cursor-pointer">Topical Alignment (within Operational Area scope)</Label><Switch id="topical-alignment-switch" checked={guardrails.topicalAlignment} onCheckedChange={(val) => handleGuardrailChange('topicalAlignment', val)} /></div>
                                <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="jailbreak-switch" className="cursor-pointer">Jailbreak/Prompt Injection Guard</Label><Switch id="jailbreak-switch" checked={guardrails.jailbreak} onCheckedChange={(val) => handleGuardrailChange('jailbreak', val)} /></div>
                                <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="pii-switch" className="cursor-pointer">Sanitize PII</Label><Switch id="pii-switch" checked={guardrails.sanitizePII} onCheckedChange={(val) => handleGuardrailChange('sanitizePII', val)} /></div>
                                <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="nsfw-switch" className="cursor-pointer">Block NSFW Content</Label><Switch id="nsfw-switch" checked={guardrails.nsfw} onCheckedChange={(val) => handleGuardrailChange('nsfw', val)} /></div>
                                <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="keys-switch" className="cursor-pointer">Block Secret Keys / Credentials</Label><Switch id="keys-switch" checked={guardrails.secretKeys} onCheckedChange={(val) => handleGuardrailChange('secretKeys', val)} /></div>
                                <div className="p-3 border rounded-md space-y-2"><div className="flex items-center justify-between"><Label htmlFor="keywords-switch" className="cursor-pointer">Block Specific Keywords</Label><Switch id="keywords-switch" checked={guardrails.keywords} onCheckedChange={(val) => handleGuardrailChange('keywords', val)} /></div>{guardrails.keywords && (<Textarea placeholder="Enter comma-separated keywords..." value={guardrails.keywordList} onChange={(e) => handleGuardrailChange('keywordList', e.target.value)} className="mt-2 bg-background" />)}</div>
                                <div className="p-3 border rounded-md space-y-2"><div className="flex items-center justify-between"><Label htmlFor="custom-switch" className="cursor-pointer">Enable Custom Guardrails</Label><Switch id="custom-switch" checked={guardrails.custom} onCheckedChange={(val) => handleGuardrailChange('custom', val)} /></div>{guardrails.custom && (<Textarea placeholder="Define custom rules or instructions..." value={guardrails.customRule} onChange={(e) => handleGuardrailChange('customRule', e.target.value)} className="mt-2 bg-background" />)}</div>
                            </div></div>
                        </fieldset>}
                    </CardContent>
                </Card>
                {selectedFilestoreId && currentSchemaId && (<div className="flex justify-end">
                    <Button size="lg" disabled={isLoadingSchema || isSaving} onClick={handleSaveChanges}>
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        {isSaving ? 'Saving...' : 'Save Schema Changes'}
                    </Button>
                </div>)}
            </div>
        </div>
    );
}
