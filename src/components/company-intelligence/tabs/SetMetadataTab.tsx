
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useCollection, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc, updateDoc } from 'firebase/firestore';
import type { UserProfile, OperationsArea, CompanyIntelligenceStore } from "@/lib/types";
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

export interface GuardrailState {
    topicalAlignment: boolean;
    jailbreak: boolean;
    sanitizePII: boolean;
    keywords: boolean;
    keywordList: string;
    nsfw: boolean;
    secretKeys: boolean;
    custom: boolean;
    customRule: string;
}

export interface UploadSchema {
    metadataFields: string[];
    guardrails: GuardrailState;
}


export default function SetMetadataTab({ userProfile }: TabProps) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [selectedArea, setSelectedArea] = useState<OperationsArea | ''>('');
  const [selectedFilestoreId, setSelectedFilestoreId] = useState<string | null>(null);

  const [metadataFields, setMetadataFields] = useState<string[]>([]);
  const [newFieldName, setNewFieldName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  
  const defaultGuardrails: GuardrailState = {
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
  const [guardrails, setGuardrails] = useState<GuardrailState>(defaultGuardrails);

  // --- Data Fetching ---
  const filestoresQuery = useMemoFirebase(() => {
    if (!firestore || !selectedArea) return null;
    return query(
        collection(firestore, 'company_intelligence'),
        where('operations_area', '==', selectedArea)
    );
  }, [firestore, selectedArea]);
  const { data: filestores, isLoading: isLoadingFilestores } = useCollection<CompanyIntelligenceStore>(filestoresQuery);

  const filestoreDocRef = useMemoFirebase(() => {
    if (!firestore || !selectedFilestoreId) return null;
    return doc(firestore, 'company_intelligence', selectedFilestoreId);
  }, [firestore, selectedFilestoreId]);
  const { data: selectedFilestore, isLoading: isLoadingSelectedFilestore } = useDoc<CompanyIntelligenceStore>(filestoreDocRef);
  
  // --- Effects ---
  // Effect to populate UI when a filestore is selected and its data loads
  useEffect(() => {
    if (selectedFilestore && selectedFilestore.upload_schema) {
        const schema = selectedFilestore.upload_schema as UploadSchema;
        setMetadataFields(schema.metadataFields || []);
        // Merge with defaults to ensure new guardrails are present
        setGuardrails({ ...defaultGuardrails, ...(schema.guardrails || {}) });
    } else {
        // Reset to default when no filestore is selected or it has no schema
        setMetadataFields([]);
        setGuardrails(defaultGuardrails);
    }
  }, [selectedFilestore]);
  
  // Reset selection when changing operational area
  useEffect(() => {
    setSelectedFilestoreId(null);
  }, [selectedArea]);


  // --- UI Handlers ---
  const handleAddField = () => {
    if (newFieldName && !metadataFields.includes(newFieldName)) {
        setMetadataFields([...metadataFields, newFieldName]);
        setNewFieldName('');
    }
  };

  const handleRemoveField = (fieldToRemove: string) => {
    setMetadataFields(metadataFields.filter(field => field !== fieldToRemove));
  };
  
  const handleGuardrailChange = (key: keyof GuardrailState, value: boolean | string) => {
      setGuardrails(prev => ({...prev, [key]: value}));
  };

  const handleUpdateFilestore = async () => {
    if (!filestoreDocRef) {
        toast({ variant: 'destructive', title: 'Error', description: 'No filestore selected.' });
        return;
    }
    
    setIsSaving(true);
    
    const uploadSchema: UploadSchema = {
        metadataFields,
        guardrails,
    };

    try {
        await updateDoc(filestoreDocRef, { upload_schema: uploadSchema, updated_at: new Date().toISOString() })
          .catch(serverError => {
            const permissionError = new FirestorePermissionError({
                path: filestoreDocRef.path,
                operation: 'update',
                requestResourceData: { upload_schema: uploadSchema },
            });
            errorEmitter.emit('permission-error', permissionError);
            throw permissionError;
        });

        toast({
            title: 'Success!',
            description: `Schema for "${selectedFilestore?.name}" has been updated.`,
        });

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
  
  const isConfigDisabled = !selectedFilestoreId || isLoadingSelectedFilestore || isSaving;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column: Selection */}
        <div className="lg:col-span-1 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>1. Select a Filestore</CardTitle>
                    <CardDescription>
                        Choose an operational area, then select a single filestore to configure.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label>Operational Area</Label>
                        <Select onValueChange={(value: OperationsArea) => setSelectedArea(value)} value={selectedArea}>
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

                    {selectedArea && (
                        <div className="space-y-2 pt-4">
                            <Label>Filestores in "{selectedArea}"</Label>
                            {isLoadingFilestores && <Skeleton className="h-24 w-full" />}
                            {!isLoadingFilestores && filestores && filestores.length > 0 && (
                                <div className="border rounded-md p-4 space-y-2 max-h-80 overflow-y-auto">
                                    {filestores.map(store => (
                                        <div key={store.id} 
                                            className={cn(
                                                "flex items-center space-x-3 p-2 rounded-md transition-colors cursor-pointer",
                                                selectedFilestoreId === store.id ? "bg-primary/10 border-primary/50 border" : "hover:bg-muted"
                                            )}
                                            onClick={() => setSelectedFilestoreId(store.id === selectedFilestoreId ? null : store.id)}
                                        >
                                            <div className="flex-1">
                                                <Label htmlFor={store.id} className="font-semibold cursor-pointer">{store.name}</Label>
                                                <p className="text-xs text-muted-foreground">{store.id}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                             {!isLoadingFilestores && (!filestores || filestores.length === 0) && (
                                <Alert>
                                    <Server className="h-4 w-4" />
                                    <AlertTitle>No Filestores Found</AlertTitle>
                                    <AlertDescription>No filestores exist for this operational area.</AlertDescription>
                                </Alert>
                             )}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
        
        {/* Right Column: Configuration */}
        <div className="lg:col-span-2 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>2. Configure Metadata & Guardrails</CardTitle>
                    <CardDescription>
                        Define fields and safety rules for the selected filestore.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                   {!selectedFilestoreId && (
                        <Alert>
                           <Info className="h-4 w-4" />
                            <AlertTitle>Select a Filestore</AlertTitle>
                            <AlertDescription>
                                Choose a filestore from the left panel to view or edit its configuration.
                            </AlertDescription>
                        </Alert>
                    )}

                    {isLoadingSelectedFilestore && selectedFilestoreId && (
                        <div className="space-y-6">
                            <Skeleton className="h-10 w-1/2" />
                            <Skeleton className="h-8 w-full" />
                            <Skeleton className="h-24 w-full" />
                            <Separator />
                             <Skeleton className="h-10 w-1/3" />
                             <Skeleton className="h-32 w-full" />
                        </div>
                    )}

                    <fieldset disabled={isConfigDisabled} className="disabled:opacity-50 space-y-6">
                        {/* Metadata Fields */}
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
                            <Button onClick={handleAddField}><PlusCircle className="mr-2 h-4 w-4" /> Add Field</Button>
                            </div>
                            <div className="mt-4 space-y-2">
                                {metadataFields.length === 0 ? (
                                    <p className="text-sm text-muted-foreground text-center py-4 border-dashed border-2 rounded-lg">No metadata fields defined for this filestore.</p>
                                ) : (
                                    metadataFields.map(field => (
                                        <div key={field} className="flex items-center justify-between bg-secondary p-2 rounded-md">
                                            <span className="font-mono text-sm">{field}</span>
                                            <Button variant="ghost" size="icon" onClick={() => handleRemoveField(field)}>
                                                <Trash2 className="h-4 w-4 text-destructive" />
                                            </Button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <Separator />

                        {/* Guardrails */}
                        <div>
                            <Label className="text-lg font-semibold">Guardrails</Label>
                             <p className="text-sm text-muted-foreground mb-2">Set safety and content rules for data processing.</p>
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
                <Button size="lg" disabled={isConfigDisabled} onClick={handleUpdateFilestore}>
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    {isSaving ? 'Updating...' : 'Update Filestore'}
                </Button>
            </div>
        </div>
    </div>
  );
}
