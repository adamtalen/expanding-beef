
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { collection, doc, setDoc, query, where, deleteDoc, runTransaction, updateDoc, getDocs } from 'firebase/firestore';
import type { UserProfile, OperationsArea, MetadataSchema, GuardrailSettings, CompanyIntelligenceStore } from "@/lib/types";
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
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { PlusCircle, Trash2, Loader2, Save, Info, Server, Edit, Check, X } from 'lucide-react';
import { ALL_OPERATIONS_AREAS } from '@/lib/types';


interface TabProps {
  userProfile: UserProfile;
}

function CreateNewSchema({ userProfile, onSchemaCreated }: { userProfile: UserProfile, onSchemaCreated: (newSchemaId: string) => void }) {
    const firestore = useFirestore();
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    
    // Form state for new schema
    const [schemaName, setSchemaName] = useState('');
    const [schemaDescription, setSchemaDescription] = useState('');
    const [schemaArea, setSchemaArea] = useState<OperationsArea | ''>('');
    const [metadataFields, setMetadataFields] = useState<string[]>([]);
    const [newFieldName, setNewFieldName] = useState('');
    const [guardrails, setGuardrails] = useState<GuardrailSettings>({
        topicalAlignment: true, jailbreak: false, sanitizePII: true,
        keywords: false, keywordList: '', nsfw: false,
        secretKeys: true, custom: false, customRule: '',
    });

    const handleAddField = () => {
        if (newFieldName && !metadataFields.includes(newFieldName)) {
            setMetadataFields([...metadataFields, newFieldName]);
            setNewFieldName('');
        }
    };
    const handleRemoveField = (fieldToRemove: string) => setMetadataFields(metadataFields.filter(field => field !== fieldToRemove));
    const handleGuardrailChange = (key: keyof GuardrailSettings, value: boolean | string) => setGuardrails(prev => ({...prev, [key]: value}));

    const handleSaveSchema = async () => {
        if (!firestore || !schemaArea || !schemaName) {
            toast({ variant: 'destructive', title: 'Error', description: 'Schema Name and Operational Area are required.' });
            return;
        }
        setIsSaving(true);
        const schemaRef = doc(collection(firestore, 'metadata_schemas'));
        const schemaData: Omit<MetadataSchema, 'id'> = {
            name: schemaName, description: schemaDescription, operations_area: schemaArea,
            metadataFields, guardrails, creator_uid: userProfile.uid,
            created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
        };

        try {
            await setDoc(schemaRef, { ...schemaData, id: schemaRef.id }).catch(serverError => {
                const permissionError = new FirestorePermissionError({ path: schemaRef.path, operation: 'create', requestResourceData: schemaData });
                errorEmitter.emit('permission-error', permissionError);
                throw permissionError;
            });
            toast({ title: 'Success!', description: `Schema "${schemaName}" has been created.` });
            onSchemaCreated(schemaRef.id);
        } catch (error: any) {
            if (error.name !== 'FirebaseError') toast({ variant: 'destructive', title: 'Error Saving Schema', description: error.message || 'An unexpected error occurred.' });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Configure New Schema</CardTitle>
                <CardDescription>Define the details for your new schema.</CardDescription>
            </CardHeader>
            <CardContent>
                <fieldset disabled={isSaving} className="disabled:opacity-50 space-y-6">
                    <div className="space-y-2">
                    <Label htmlFor="schema-name">Schema Name</Label>
                    <Input id="schema-name" placeholder="e.g., CRM Data, Support Tickets" value={schemaName} onChange={e => setSchemaName(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                    <Label htmlFor="schema-desc">Description</Label>
                    <Textarea id="schema-desc" placeholder="A brief description of this schema..." value={schemaDescription} onChange={e => setSchemaDescription(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Operational Area</Label>
                        <Select onValueChange={(value: OperationsArea) => setSchemaArea(value)} value={schemaArea}>
                            <SelectTrigger><SelectValue placeholder="Select an area..." /></SelectTrigger>
                            <SelectContent>{ALL_OPERATIONS_AREAS.map(area => (<SelectItem key={area} value={area} className="capitalize">{area}</SelectItem>))}</SelectContent>
                        </Select>
                    </div>
                    <Separator />
                    <div>
                        <Label className="text-lg font-semibold">Metadata Fields</Label>
                        <div className="flex items-center gap-2 mt-2">
                        <Input placeholder="e.g., client_id" value={newFieldName} onChange={e => setNewFieldName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddField()} />
                        <Button onClick={handleAddField} type="button"><PlusCircle className="mr-2 h-4 w-4" /> Add Field</Button>
                        </div>
                        <div className="mt-4 space-y-2">
                            {metadataFields.length === 0 ? (<p className="text-sm text-muted-foreground text-center py-4 border-dashed border-2 rounded-lg">No metadata fields defined.</p>) : (
                                metadataFields.map(field => (
                                    <div key={field} className="flex items-center justify-between bg-secondary p-2 rounded-md">
                                        <span className="font-mono text-sm">{field}</span>
                                        <Button variant="ghost" size="icon" type="button" onClick={() => handleRemoveField(field)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                    </div>)))}
                        </div>
                    </div>
                    <Separator />
                    <div>
                        <Label className="text-lg font-semibold">Default Guardrails</Label>
                        <p className="text-sm text-muted-foreground mb-2">Set default safety rules.</p>
                        <div className="space-y-4 mt-2">
                            <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="topical-alignment-switch" className="cursor-pointer">Topical Alignment (within Operational Area scope)</Label><Switch id="topical-alignment-switch" checked={guardrails.topicalAlignment} onCheckedChange={(val) => handleGuardrailChange('topicalAlignment', val)} /></div>
                            <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="jailbreak-switch" className="cursor-pointer">Jailbreak/Prompt Injection Guard</Label><Switch id="jailbreak-switch" checked={guardrails.jailbreak} onCheckedChange={(val) => handleGuardrailChange('jailbreak', val)} /></div>
                            <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="pii-switch" className="cursor-pointer">Sanitize PII</Label><Switch id="pii-switch" checked={guardrails.sanitizePII} onCheckedChange={(val) => handleGuardrailChange('sanitizePII', val)} /></div>
                            <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="nsfw-switch" className="cursor-pointer">Block NSFW Content</Label><Switch id="nsfw-switch" checked={guardrails.nsfw} onCheckedChange={(val) => handleGuardrailChange('nsfw', val)} /></div>
                            <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="keys-switch" className="cursor-pointer">Block Secret Keys / Credentials</Label><Switch id="keys-switch" checked={guardrails.secretKeys} onCheckedChange={(val) => handleGuardrailChange('secretKeys', val)} /></div>
                            <div className="p-3 border rounded-md space-y-2"><div className="flex items-center justify-between"><Label htmlFor="keywords-switch" className="cursor-pointer">Block Specific Keywords</Label><Switch id="keywords-switch" checked={guardrails.keywords} onCheckedChange={(val) => handleGuardrailChange('keywords', val)} /></div>{guardrails.keywords && (<Textarea placeholder="Enter comma-separated keywords..." value={guardrails.keywordList} onChange={(e) => handleGuardrailChange('keywordList', e.target.value)} className="mt-2 bg-background"/>)}</div>
                            <div className="p-3 border rounded-md space-y-2"><div className="flex items-center justify-between"><Label htmlFor="custom-switch" className="cursor-pointer">Enable Custom Guardrails</Label><Switch id="custom-switch" checked={guardrails.custom} onCheckedChange={(val) => handleGuardrailChange('custom', val)} /></div>{guardrails.custom && (<Textarea placeholder="Define custom rules or instructions..." value={guardrails.customRule} onChange={(e) => handleGuardrailChange('customRule', e.target.value)} className="mt-2 bg-background"/>)}</div>
                        </div>
                    </div>
                    <div className="flex justify-end">
                        <Button size="lg" onClick={handleSaveSchema}>
                            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                            Create Schema
                        </Button>
                    </div>
                </fieldset>
            </CardContent>
        </Card>
    )
}


export default function ManageSchemasTab({ userProfile }: TabProps) {
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const [view, setView] = useState<'edit' | 'create'>('edit');
  const [isSaving, setIsSaving] = useState(false);

  // State for the editor
  const [selectedArea, setSelectedArea] = useState<OperationsArea | ''>('');
  const [selectedFilestoreId, setSelectedFilestoreId] = useState<string>('');
  const [selectedSchemaId, setSelectedSchemaId] = useState<string>('');

  // Form state
  const [metadataFields, setMetadataFields] = useState<string[]>([]);
  const [newFieldName, setNewFieldName] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [guardrails, setGuardrails] = useState<GuardrailSettings>({
    topicalAlignment: true, jailbreak: false, sanitizePII: true,
    keywords: false, keywordList: '', nsfw: false,
    secretKeys: true, custom: false, customRule: '',
  });

  // --- Data Fetching ---
  const filestoresQuery = useMemoFirebase(() => {
    if (!firestore || !selectedArea) return null;
    return query(collection(firestore, 'company_intelligence'), where('operations_area', '==', selectedArea));
  }, [firestore, selectedArea]);
  const { data: filestores, isLoading: isLoadingFilestores } = useCollection<CompanyIntelligenceStore>(filestoresQuery);
  
  const selectedFilestore = useMemo(() => filestores?.find(fs => fs.id === selectedFilestoreId), [filestores, selectedFilestoreId]);

  const schemaDocRef = useMemoFirebase(() => {
    if (!firestore || !selectedSchemaId) return null;
    return doc(firestore, 'metadata_schemas', selectedSchemaId);
  }, [firestore, selectedSchemaId]);
  const { data: schema, isLoading: isLoadingSchema } = useDoc<MetadataSchema>(schemaDocRef);

  // --- Effects ---
  useEffect(() => {
    setSelectedSchemaId(selectedFilestore?.schemaId || '');
  }, [selectedFilestore]);

  useEffect(() => {
    if (schema) {
      setMetadataFields(schema.metadataFields || []);
      setGuardrails({
          topicalAlignment: true, jailbreak: false, sanitizePII: true,
          keywords: false, keywordList: '', nsfw: false,
          secretKeys: true, custom: false, customRule: '',
          ...schema.guardrails
      });
    } else {
      setMetadataFields([]);
      setGuardrails({
          topicalAlignment: true, jailbreak: false, sanitizePII: true,
          keywords: false, keywordList: '', nsfw: false,
          secretKeys: true, custom: false, customRule: '',
      });
    }
  }, [schema]);
  
  useEffect(() => {
      setSelectedFilestoreId('');
      setSelectedSchemaId('');
  }, [selectedArea]);

  // --- Handlers ---
    const handleAddField = () => {
        if (newFieldName && !metadataFields.includes(newFieldName)) {
            setMetadataFields([...metadataFields, newFieldName]);
            setNewFieldName('');
        }
    };
    const handleRemoveField = (indexToRemove: number) => {
        setMetadataFields(metadataFields.filter((_, index) => index !== indexToRemove));
    };

    const handleEditField = (index: number) => {
        setEditingIndex(index);
        setEditingValue(metadataFields[index]);
    };

    const handleSaveEdit = () => {
        if (editingIndex !== null) {
            const updatedFields = [...metadataFields];
            updatedFields[editingIndex] = editingValue;
            setMetadataFields(updatedFields);
            setEditingIndex(null);
            setEditingValue('');
        }
    };

    const handleCancelEdit = () => {
        setEditingIndex(null);
        setEditingValue('');
    };

  const handleGuardrailChange = (key: keyof GuardrailSettings, value: boolean | string) => setGuardrails(prev => ({...prev, [key]: value}));

  const handleSaveChanges = async () => {
    if (!firestore || !selectedFilestoreId) {
        toast({ variant: 'destructive', title: 'Error', description: 'No filestore selected.' });
        return;
    }
    
    setIsSaving(true);

    try {
        if (schema && selectedSchemaId) {
            // Update existing schema
            const schemaRef = doc(firestore, 'metadata_schemas', selectedSchemaId);
            const updatedSchemaData = {
                metadataFields,
                guardrails,
                updated_at: new Date().toISOString(),
            };
            await updateDoc(schemaRef, updatedSchemaData);
            toast({ title: 'Success!', description: `Schema "${schema.name}" has been updated.` });

        } else if (selectedFilestore) {
            // Create a new schema and assign it to the filestore
            const schemaName = `${selectedFilestore?.name} Schema`;
            const schemaRef = doc(collection(firestore, 'metadata_schemas'));
            const newSchemaData: MetadataSchema = {
                id: schemaRef.id,
                name: schemaName,
                description: `Auto-generated schema for ${selectedFilestore?.name}`,
                operations_area: selectedFilestore.operations_area,
                metadataFields,
                guardrails,
                creator_uid: userProfile.uid,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
            };
            
            await runTransaction(firestore, async (transaction) => {
                const filestoreRef = doc(firestore, 'company_intelligence', selectedFilestoreId);
                transaction.set(schemaRef, newSchemaData);
                transaction.update(filestoreRef, { schemaId: schemaRef.id });
            });
            
            toast({ title: 'Success!', description: `New schema created and assigned to "${selectedFilestore.name}".` });
            setSelectedSchemaId(schemaRef.id);
        }
    } catch (error: any) {
        if (error.code === 'permission-denied') {
             errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'transactions', operation: 'write' }));
        } else {
            toast({ variant: 'destructive', title: 'Error Saving Schema', description: error.message });
        }
    } finally {
        setIsSaving(false);
    }
  };
  
    const handleDeleteSchema = async () => {
        if (!firestore || !selectedSchemaId || !schema) {
            toast({ variant: 'destructive', title: 'Error', description: 'No schema selected.' });
            return;
        }

        const filestoresUsingSchemaQuery = query(collection(firestore, 'company_intelligence'), where('schemaId', '==', selectedSchemaId));
        
        try {
            const querySnapshot = await getDocs(filestoresUsingSchemaQuery);

            if (querySnapshot.docs.length > 0 && !(querySnapshot.docs.length === 1 && querySnapshot.docs[0].id === selectedFilestoreId)) {
                const otherFilestores = querySnapshot.docs.filter(doc => doc.id !== selectedFilestoreId);
                if (otherFilestores.length > 0) {
                  toast({
                      variant: 'destructive',
                      title: 'Cannot Delete Schema',
                      description: `This schema is also used by ${otherFilestores.length} other filestore(s). You must reassign them before deleting.`,
                      duration: 7000,
                  });
                  return;
                }
            }

            if (!window.confirm(`Are you sure you want to permanently delete the "${schema.name}" schema? This action cannot be undone.`)) {
                return;
            }

            setIsSaving(true);
            
             await runTransaction(firestore, async (transaction) => {
                const schemaRef = doc(firestore, 'metadata_schemas', selectedSchemaId);
                transaction.delete(schemaRef);
                // Also disassociate from the currently selected filestore if it's the one using it
                if (selectedFilestoreId && selectedFilestore?.schemaId === selectedSchemaId) {
                    const filestoreRef = doc(firestore, 'company_intelligence', selectedFilestoreId);
                    transaction.update(filestoreRef, { schemaId: "" });
                }
            });
            
            toast({ title: 'Schema Deleted', description: `The "${schema.name}" schema has been deleted.` });
            setSelectedSchemaId('');
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error Deleting Schema', description: error.message });
        } finally {
            setIsSaving(false);
        }
    };


  if (view === 'create') {
      return (
        <div>
            <Button onClick={() => setView('edit')} variant="outline" className="mb-4">
                &larr; Back to Edit Schema
            </Button>
            <CreateNewSchema userProfile={userProfile} onSchemaCreated={(newId) => {
                if (selectedFilestoreId && firestore) {
                    updateDoc(doc(firestore, 'company_intelligence', selectedFilestoreId), { schemaId: newId });
                    setSelectedSchemaId(newId);
                }
                setView('edit');
            }} />
        </div>
      );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-1 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>1. Select a Schema</CardTitle>
                     <CardDescription>Choose an existing schema to edit, or create a new one.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Button className="w-full" onClick={() => setView('create')}>
                            <PlusCircle className="mr-2 h-4 w-4"/>
                            Create New Schema
                        </Button>
                    </div>
                    <Separator/>
                    <div className="space-y-2">
                        <Label className='font-semibold'>Edit a Schema</Label>
                        <Select onValueChange={(value: OperationsArea) => setSelectedArea(value)} value={selectedArea}>
                            <SelectTrigger><SelectValue placeholder="Select an Operational Area..." /></SelectTrigger>
                            <SelectContent>{userProfile.operations_area.map(area => (<SelectItem key={area} value={area} className="capitalize">{area}</SelectItem>))}</SelectContent>
                        </Select>
                    </div>
                    {selectedArea && (
                        <div className="space-y-2">
                            <Label>Filestores in '{selectedArea}'</Label>
                            {isLoadingFilestores ? <Skeleton className="h-10 w-full" /> : (
                                <Select onValueChange={setSelectedFilestoreId} value={selectedFilestoreId} disabled={!filestores || filestores.length === 0}>
                                    <SelectTrigger><SelectValue placeholder="Select a Filestore..." /></SelectTrigger>
                                    <SelectContent>{filestores?.map(store => (<SelectItem key={store.id} value={store.id}>{store.name}</SelectItem>))}</SelectContent>
                                </Select>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
        
        <div className="lg:col-span-2 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>2. Edit Schema</CardTitle>
                    <CardDescription>{selectedFilestore ? `Editing schema for filestore: ${selectedFilestore.name}` : 'Select a filestore to begin editing its schema.'}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <fieldset disabled={!selectedFilestoreId || isSaving || isLoadingFilestores} className="disabled:opacity-50 space-y-6">
                        {isLoadingFilestores && selectedArea ? (
                             <div className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin"/></div>
                        ) : !selectedFilestoreId && selectedArea ? (
                            <Alert>
                                <Info className="h-4 w-4" />
                                <AlertTitle>Select a Filestore</AlertTitle>
                                <AlertDescription>Choose a filestore from the dropdown above to edit its schema.</AlertDescription>
                            </Alert>
                        ) : selectedFilestoreId ? (
                        <>
                        <div>
                            <Label className="text-lg font-semibold">Metadata Fields</Label>
                             <p className="text-sm text-muted-foreground mb-2">Schema: <span className="font-bold">{schema?.name || 'Unassigned / New'}</span></p>
                            <div className="mt-4 space-y-2">
                                {isLoadingSchema ? <Skeleton className="h-20 w-full" /> : metadataFields.length === 0 ? <p className="text-sm text-muted-foreground text-center py-4 border-dashed border-2 rounded-lg">No metadata fields defined. Add one below.</p> : (
                                    metadataFields.map((field, index) => (
                                        <div key={index}>
                                            {editingIndex === index ? (
                                                <div className="flex items-center gap-2 bg-secondary p-2 rounded-md">
                                                    <Input value={editingValue} onChange={(e) => setEditingValue(e.target.value)} className="h-8" />
                                                    <Button variant="ghost" size="icon" type="button" onClick={handleSaveEdit}><Check className="h-4 w-4 text-green-600" /></Button>
                                                    <Button variant="ghost" size="icon" type="button" onClick={handleCancelEdit}><X className="h-4 w-4 text-destructive" /></Button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-between bg-secondary p-2 rounded-md group">
                                                    <span className="font-mono text-sm">{field}</span>
                                                    <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <Button variant="ghost" size="icon" type="button" onClick={() => handleEditField(index)}><Edit className="h-4 w-4 text-blue-600" /></Button>
                                                        <Button variant="ghost" size="icon" type="button" onClick={() => handleRemoveField(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                )))}
                            </div>
                            <div className="flex items-center gap-2 mt-4">
                                <Input placeholder="e.g., client_id" value={newFieldName} onChange={e => setNewFieldName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddField()}/>
                                <Button onClick={handleAddField} type="button"><PlusCircle className="mr-2 h-4 w-4" /> Add Field</Button>
                            </div>
                        </div>
                        <Separator />
                        <div>
                            <Label className="text-lg font-semibold">Guardrails</Label>
                             <p className="text-sm text-muted-foreground mb-2">Toggle the settings below to change the defaults for this schema.</p>
                            <div className="space-y-4 mt-2">
                                <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="topical-alignment-switch-edit" className="cursor-pointer">Topical Alignment (within Operational Area scope)</Label><Switch id="topical-alignment-switch-edit" checked={guardrails.topicalAlignment} onCheckedChange={(val) => handleGuardrailChange('topicalAlignment', val)} /></div>
                                <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="jailbreak-switch-edit" className="cursor-pointer">Jailbreak/Prompt Injection Guard</Label><Switch id="jailbreak-switch-edit" checked={guardrails.jailbreak} onCheckedChange={(val) => handleGuardrailChange('jailbreak', val)} /></div>
                                <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="pii-switch-edit" className="cursor-pointer">Sanitize PII</Label><Switch id="pii-switch-edit" checked={guardrails.sanitizePII} onCheckedChange={(val) => handleGuardrailChange('sanitizePII', val)} /></div>
                                <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="nsfw-switch-edit" className="cursor-pointer">Block NSFW Content</Label><Switch id="nsfw-switch-edit" checked={guardrails.nsfw} onCheckedChange={(val) => handleGuardrailChange('nsfw', val)} /></div>
                                <div className="flex items-center justify-between p-3 border rounded-md"><Label htmlFor="keys-switch-edit" className="cursor-pointer">Block Secret Keys / Credentials</Label><Switch id="keys-switch-edit" checked={guardrails.secretKeys} onCheckedChange={(val) => handleGuardrailChange('secretKeys', val)} /></div>
                                <div className="p-3 border rounded-md space-y-2"><div className="flex items-center justify-between"><Label htmlFor="keywords-switch-edit" className="cursor-pointer">Block Specific Keywords</Label><Switch id="keywords-switch-edit" checked={guardrails.keywords} onCheckedChange={(val) => handleGuardrailChange('keywords', val)} /></div>{guardrails.keywords && (<Textarea placeholder="Enter comma-separated keywords..." value={guardrails.keywordList} onChange={(e) => handleGuardrailChange('keywordList', e.target.value)} className="mt-2 bg-background"/>)}</div>
                                <div className="p-3 border rounded-md space-y-2"><div className="flex items-center justify-between"><Label htmlFor="custom-switch-edit" className="cursor-pointer">Enable Custom Guardrails</Label><Switch id="custom-switch-edit" checked={guardrails.custom} onCheckedChange={(val) => handleGuardrailChange('custom', val)} /></div>{guardrails.custom && (<Textarea placeholder="Define custom rules or instructions..." value={guardrails.customRule} onChange={(e) => handleGuardrailChange('customRule', e.target.value)} className="mt-2 bg-background"/>)}</div>
                            </div>
                        </div>
                        </>
                        ) : null}
                    </fieldset>
                </CardContent>
            </Card>
            {selectedFilestoreId && (
            <div className="flex justify-between items-center">
                 <Button variant="destructive" size="lg" disabled={!selectedSchemaId || isSaving || isLoadingSchema} onClick={handleDeleteSchema}>
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                    Delete Schema
                </Button>
                <Button size="lg" disabled={!selectedFilestoreId || isSaving || isLoadingFilestores} onClick={handleSaveChanges}>
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    {isSaving ? 'Saving...' : 'Save Schema Changes'}
                </Button>
            </div>
            )}
        </div>
    </div>
  );
}

    