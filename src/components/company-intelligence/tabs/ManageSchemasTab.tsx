
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useCollection, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc, setDoc, updateDoc } from 'firebase/firestore';
import type { UserProfile, OperationsArea, MetadataSchema, GuardrailSettings } from "@/lib/types";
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
import { PlusCircle, Trash2, Server, Info, Loader2, Save } from 'lucide-react';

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

export default function ManageSchemasTab({ userProfile }: TabProps) {
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const [selectedSchemaId, setSelectedSchemaId] = useState<string | 'new'>('new');
  const [isSaving, setIsSaving] = useState(false);

  // Form state
  const [schemaName, setSchemaName] = useState('');
  const [schemaDescription, setSchemaDescription] = useState('');
  const [schemaArea, setSchemaArea] = useState<OperationsArea | ''>('');
  const [metadataFields, setMetadataFields] = useState<string[]>([]);
  const [newFieldName, setNewFieldName] = useState('');
  const [guardrails, setGuardrails] = useState<GuardrailSettings>(defaultGuardrails);

  const schemasQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    // Data Admins can only see schemas in their area, Super Admins see all
    if (userProfile.access_level === 'super-admin') {
      return query(collection(firestore, 'metadata_schemas'));
    }
    return query(collection(firestore, 'metadata_schemas'), where('operations_area', 'in', userProfile.operations_area));
  }, [firestore, userProfile.access_level, userProfile.operations_area]);
  const { data: schemas, isLoading: isLoadingSchemas } = useCollection<MetadataSchema>(schemasQuery);
  
  const selectedSchema = useMemo(() => {
    if (selectedSchemaId === 'new' || !schemas) return null;
    return schemas.find(s => s.id === selectedSchemaId);
  }, [selectedSchemaId, schemas]);

  // Effect to populate form when a schema is selected
  useEffect(() => {
    if (selectedSchema) {
        setSchemaName(selectedSchema.name);
        setSchemaDescription(selectedSchema.description);
        setSchemaArea(selectedSchema.operations_area);
        setMetadataFields(selectedSchema.metadataFields || []);
        setGuardrails({ ...defaultGuardrails, ...selectedSchema.guardrails });
    } else {
        // Reset form for 'new'
        setSchemaName('');
        setSchemaDescription('');
        setSchemaArea('');
        setMetadataFields([]);
        setGuardrails(defaultGuardrails);
    }
  }, [selectedSchema]);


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
    
    const isNew = selectedSchemaId === 'new';
    const schemaRef = isNew 
        ? doc(collection(firestore, 'metadata_schemas'))
        : doc(firestore, 'metadata_schemas', selectedSchemaId);

    const schemaData: Omit<MetadataSchema, 'id'> = {
        name: schemaName,
        description: schemaDescription,
        operations_area: schemaArea,
        metadataFields,
        guardrails,
        creator_uid: userProfile.uid,
        created_at: selectedSchema?.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
    };

    try {
        await setDoc(schemaRef, { ...schemaData, id: schemaRef.id }, { merge: !isNew })
          .catch(serverError => {
            const permissionError = new FirestorePermissionError({
                path: schemaRef.path,
                operation: isNew ? 'create' : 'update',
                requestResourceData: schemaData,
            });
            errorEmitter.emit('permission-error', permissionError);
            throw permissionError;
        });

        toast({
            title: 'Success!',
            description: `Schema "${schemaName}" has been ${isNew ? 'created' : 'updated'}.`,
        });
        if (isNew) {
            setSelectedSchemaId(schemaRef.id);
        }
    } catch (error: any) {
         if (error.name !== 'FirebaseError') {
            toast({
                variant: 'destructive',
                title: 'Error Saving Schema',
                description: error.message || 'An unexpected error occurred.',
            });
        }
    } finally {
        setIsSaving(false);
    }
  };
  
  const isConfigDisabled = isSaving || isLoadingSchemas;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column: Selection */}
        <div className="lg:col-span-1 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>1. Select a Schema</CardTitle>
                    <CardDescription>
                        Choose an existing schema to edit, or create a new one.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {isLoadingSchemas ? <Skeleton className="h-48 w-full" /> : (
                        <div className="border rounded-md p-2 space-y-1 max-h-96 overflow-y-auto">
                            <div 
                                className={cn(
                                    "flex items-center space-x-3 p-2 rounded-md transition-colors cursor-pointer",
                                    selectedSchemaId === 'new' ? "bg-primary/10 border-primary/50 border" : "hover:bg-muted"
                                )}
                                onClick={() => setSelectedSchemaId('new')}
                            >
                                <PlusCircle className="h-5 w-5 text-primary" />
                                <span className="font-semibold">Create New Schema</span>
                            </div>
                            <Separator />
                            {schemas?.map(schema => (
                                <div key={schema.id} 
                                    className={cn(
                                        "flex items-center space-x-3 p-2 rounded-md transition-colors cursor-pointer",
                                        selectedSchemaId === schema.id ? "bg-primary/10 border-primary/50 border" : "hover:bg-muted"
                                    )}
                                    onClick={() => setSelectedSchemaId(schema.id)}
                                >
                                    <div className="flex-1">
                                        <p className="font-semibold">{schema.name}</p>
                                        <p className="text-xs text-muted-foreground capitalize">{schema.operations_area}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
        
        {/* Right Column: Configuration */}
        <div className="lg:col-span-2 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>2. Configure Schema</CardTitle>
                    <CardDescription>
                        {selectedSchemaId === 'new' ? 'Define the details for your new schema.' : `Editing schema: ${selectedSchema?.name}`}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <fieldset disabled={isConfigDisabled} className="disabled:opacity-50 space-y-6">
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
                                <SelectTrigger>
                                    <SelectValue placeholder="Select an area..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {ALL_OPERATIONS_AREAS.map(area => (
                                        <SelectItem key={area} value={area} className="capitalize">{area}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        
                        <Separator />

                        <div>
                            <Label className="text-lg font-semibold">Metadata Fields</Label>
                            <p className="text-sm text-muted-foreground mb-2">Define the schema for data uploaded to this filestore.</p>
                            <div className="flex items-center gap-2 mt-2">
                            <Input 
                                    placeholder="e.g., client_id"
                                    value={newFieldName}
                                    onChange={e => setNewFieldName(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleAddField()}
                            />
                            <Button onClick={handleAddField} type="button"><PlusCircle className="mr-2 h-4 w-4" /> Add Field</Button>
                            </div>
                            <div className="mt-4 space-y-2">
                                {metadataFields.length === 0 ? (
                                    <p className="text-sm text-muted-foreground text-center py-4 border-dashed border-2 rounded-lg">No metadata fields defined.</p>
                                ) : (
                                    metadataFields.map(field => (
                                        <div key={field} className="flex items-center justify-between bg-secondary p-2 rounded-md">
                                            <span className="font-mono text-sm">{field}</span>
                                            <Button variant="ghost" size="icon" type="button" onClick={() => handleRemoveField(field)}>
                                                <Trash2 className="h-4 w-4 text-destructive" />
                                            </Button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <Separator />

                        <div>
                            <Label className="text-lg font-semibold">Default Guardrails</Label>
                             <p className="text-sm text-muted-foreground mb-2">Set default safety rules. These can be overridden per filestore.</p>
                            <div className="space-y-4 mt-2">
                                <div className="flex items-center justify-between p-3 border rounded-md">
                                    <Label htmlFor="topical-alignment-switch" className="cursor-pointer">Topical Alignment (within Operational Area scope)</Label>
                                    <Switch id="topical-alignment-switch" checked={guardrails.topicalAlignment} onCheckedChange={(val) => handleGuardrailChange('topicalAlignment', val)} />
                                </div>
                                <div className="flex items-center justify-between p-3 border rounded-md">
                                    <Label htmlFor="jailbreak-switch" className="cursor-pointer">Jailbreak/Prompt Injection Guard</Label>
                                    <Switch id="jailbreak-switch" checked={guardrails.jailbreak} onCheckedChange={(val) => handleGuardrailChange('jailbreak', val)} />
                                </div>
                                <div className="flex items-center justify-between p-3 border rounded-md">
                                    <Label htmlFor="pii-switch" className="cursor-pointer">Sanitize PII</Label>
                                    <Switch id="pii-switch" checked={guardrails.sanitizePII} onCheckedChange={(val) => handleGuardrailChange('sanitizePII', val)} />
                                </div>
                                <div className="flex items-center justify-between p-3 border rounded-md">
                                    <Label htmlFor="nsfw-switch" className="cursor-pointer">Block NSFW Content</Label>
                                    <Switch id="nsfw-switch" checked={guardrails.nsfw} onCheckedChange={(val) => handleGuardrailChange('nsfw', val)} />
                                </div>
                                <div className="flex items-center justify-between p-3 border rounded-md">
                                    <Label htmlFor="keys-switch" className="cursor-pointer">Block Secret Keys / Credentials</Label>
                                    <Switch id="keys-switch" checked={guardrails.secretKeys} onCheckedChange={(val) => handleGuardrailChange('secretKeys', val)} />
                                </div>
                                <div className="p-3 border rounded-md space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="keywords-switch" className="cursor-pointer">Block Specific Keywords</Label>
                                        <Switch id="keywords-switch" checked={guardrails.keywords} onCheckedChange={(val) => handleGuardrailChange('keywords', val)} />
                                    </div>
                                    {guardrails.keywords && (
                                        <Textarea 
                                            placeholder="Enter comma-separated keywords..."
                                            value={guardrails.keywordList}
                                            onChange={(e) => handleGuardrailChange('keywordList', e.target.value)}
                                            className="mt-2 bg-background"
                                        />
                                    )}
                                </div>
                                <div className="p-3 border rounded-md space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="custom-switch" className="cursor-pointer">Enable Custom Guardrails</Label>
                                        <Switch id="custom-switch" checked={guardrails.custom} onCheckedChange={(val) => handleGuardrailChange('custom', val)} />
                                    </div>
                                    {guardrails.custom && (
                                        <Textarea 
                                            placeholder="Define custom rules or instructions..."
                                            value={guardrails.customRule}
                                            onChange={(e) => handleGuardrailChange('customRule', e.target.value)}
                                            className="mt-2 bg-background"
                                        />
                                    )}
                                </div>
                            </div>
                        </div>
                    </fieldset>
                </CardContent>
            </Card>
            <div className="flex justify-end">
                <Button size="lg" disabled={isConfigDisabled} onClick={handleSaveSchema}>
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    {isSaving ? 'Saving...' : 'Save Schema'}
                </Button>
            </div>
        </div>
    </div>
  );
}

    