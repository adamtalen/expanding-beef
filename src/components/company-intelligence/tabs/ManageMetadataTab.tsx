
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useCollection, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import type { UserProfile, OperationsArea, CompanyIntelligenceStore, MetadataSchema, GuardrailSettings } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useToast } from '@/hooks/use-toast';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Server, Info, Loader2, ShieldQuestion, PlusCircle, Trash2 } from 'lucide-react';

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

export default function ManageMetadataTab({ userProfile }: TabProps) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [selectedArea, setSelectedArea] = useState<OperationsArea | ''>('');
  const [selectedFilestoreId, setSelectedFilestoreId] = useState<string | null>(null);

  const [currentMetadataFields, setCurrentMetadataFields] = useState<string[]>([]);
  const [proposedGuardrails, setProposedGuardrails] = useState<GuardrailSettings>(defaultGuardrails);
  
  // State for proposed metadata changes
  const [newFieldName, setNewFieldName] = useState('');
  const [fieldsToAdd, setFieldsToAdd] = useState<string[]>([]);
  const [fieldsToRemove, setFieldsToRemove] = useState<string[]>([]);
  
  const [isSaving, setIsSaving] = useState(false);
  
  // --- Data Fetching ---
  const filestoresQuery = useMemoFirebase(() => {
    if (!firestore || !selectedArea) return null;
    return query(
        collection(firestore, 'company_intelligence'),
        where('operations_area', '==', selectedArea),
        where('operations_area', 'in', userProfile.operations_area)
    );
  }, [firestore, selectedArea, userProfile.operations_area]);
  const { data: filestores, isLoading: isLoadingFilestores } = useCollection<CompanyIntelligenceStore>(filestoresQuery);

  const filestoreDocRef = useMemoFirebase(() => {
    if (!firestore || !selectedFilestoreId) return null;
    return doc(firestore, 'company_intelligence', selectedFilestoreId);
  }, [firestore, selectedFilestoreId]);
  const { data: selectedFilestore, isLoading: isLoadingSelectedFilestore } = useDoc<CompanyIntelligenceStore>(filestoreDocRef);
  
  const schemaDocRef = useMemoFirebase(() => {
    if(!firestore || !selectedFilestore?.schemaId) return null;
    return doc(firestore, 'metadata_schemas', selectedFilestore.schemaId)
  }, [firestore, selectedFilestore?.schemaId]);
  const { data: schema, isLoading: isLoadingSchema } = useDoc<MetadataSchema>(schemaDocRef);

  // --- Effects to reset state on selection change ---
  useEffect(() => {
    // When the schema and filestore data are loaded, set the form state
    if (schema) {
        setCurrentMetadataFields(schema.metadataFields || []);
        const baseGuardrails = { ...defaultGuardrails, ...schema.guardrails };
        const finalGuardrails = { ...baseGuardrails, ...selectedFilestore?.guardrailOverrides };
        setProposedGuardrails(finalGuardrails);
    } else if (!isLoadingSchema && selectedFilestore) {
        // Filestore is loaded but schema is not (or doesn't exist)
        setCurrentMetadataFields([]);
        const finalGuardrails = { ...defaultGuardrails, ...selectedFilestore?.guardrailOverrides };
        setProposedGuardrails(finalGuardrails);
    }
    // Reset proposed changes whenever the selected filestore changes
    setFieldsToAdd([]);
    setFieldsToRemove([]);
  }, [selectedFilestore, schema, isLoadingSchema]);
  
  useEffect(() => {
    setSelectedFilestoreId(null);
  }, [selectedArea]);
  
  // --- Handlers for Proposed Changes ---
  const handleGuardrailChange = (key: keyof GuardrailSettings, value: boolean | string) => {
    setProposedGuardrails(prev => ({ ...prev, [key]: value }));
  };

  const handleRequestAddField = () => {
    if (newFieldName && !currentMetadataFields.includes(newFieldName) && !fieldsToAdd.includes(newFieldName)) {
        setFieldsToAdd([...fieldsToAdd, newFieldName]);
        setNewFieldName('');
    }
  };

  const handleRequestRemoveField = (field: string) => {
    if (fieldsToRemove.includes(field)) {
        setFieldsToRemove(fieldsToRemove.filter(f => f !== field));
    } else {
        setFieldsToRemove([...fieldsToRemove, field]);
    }
  };
  
  const handleUndoAddField = (field: string) => {
    setFieldsToAdd(fieldsToAdd.filter(f => f !== field));
  };


  const handleSendRequest = () => {
    setIsSaving(true);
    console.log("Change Request Sent:", {
      filestoreId: selectedFilestoreId,
      requestedGuardrailChanges: proposedGuardrails,
      requestedMetadataAdditions: fieldsToAdd,
      requestedMetadataRemovals: fieldsToRemove,
    });
    // Simulate API call
    setTimeout(() => {
        toast({
            title: "Request Sent",
            description: "Your request for metadata and guardrail changes has been sent for approval."
        });
        setIsSaving(false);
        // Reset proposed changes after submission
        setFieldsToAdd([]);
        setFieldsToRemove([]);
    }, 1500);
  };
  
  const isConfigDisabled = !selectedFilestoreId || isLoadingSelectedFilestore || isLoadingSchema;
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column: Selection */}
        <div className="lg:col-span-1 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>1. Select a Filestore</CardTitle>
                    <CardDescription>
                        Choose an operational area, then select a filestore to manage its metadata and guardrails.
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
                                {userProfile.operations_area.map(area => (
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
                    <CardTitle>2. View and Request Changes</CardTitle>
                    <CardDescription>
                       View the current settings and propose changes to the metadata and guardrails.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                   {!selectedFilestoreId && (
                        <Alert>
                           <Info className="h-4 w-4" />
                            <AlertTitle>Select a Filestore</AlertTitle>
                            <AlertDescription>
                                Choose a filestore from the left panel to begin.
                            </AlertDescription>
                        </Alert>
                    )}

                    {isLoadingSelectedFilestore && selectedFilestoreId && (
                        <div className="space-y-6">
                            <Skeleton className="h-10 w-1/2" />
                            <Skeleton className="h-24 w-full" />
                            <Separator />
                             <Skeleton className="h-10 w-1/3" />
                             <Skeleton className="h-32 w-full" />
                        </div>
                    )}
                    
                    {selectedFilestore && !isLoadingSelectedFilestore && (
                    <fieldset disabled={isSaving} className="disabled:opacity-60 space-y-8">
                    <div>
                        <Label className="text-lg font-semibold">Metadata Schema</Label>
                        <p className="text-sm text-muted-foreground mb-2">
                            This filestore uses the <span className="font-bold">{schema?.name || '...'}</span> schema.
                        </p>
                        
                        <div className="mt-4 space-y-2">
                             <Label className="text-base font-medium">Current Metadata Fields</Label>
                             {isLoadingSchema ? <Skeleton className="h-20 w-full"/> : currentMetadataFields.length === 0 && fieldsToAdd.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-4 border-dashed border-2 rounded-lg">No metadata fields defined in the schema.</p>
                            ) : (
                                <div className="border rounded-lg p-2 space-y-2">
                                {currentMetadataFields.map(field => (
                                    <div key={field} className={cn("flex items-center justify-between p-2 rounded-md", fieldsToRemove.includes(field) ? "bg-destructive/10" : "bg-secondary")}>
                                        <span className={cn("font-mono text-sm", fieldsToRemove.includes(field) && "line-through text-muted-foreground")}>{field}</span>
                                        <Button variant="ghost" size="icon" type="button" onClick={() => handleRequestRemoveField(field)} title={`Request removal of ${field}`}>
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </div>
                                ))}
                                </div>
                            )}
                        </div>

                         <div className="mt-4 space-y-2">
                            <Label className="text-base font-medium">Request New Fields</Label>
                            {fieldsToAdd.map(field => (
                                    <div key={field} className="flex items-center justify-between p-2 rounded-md bg-green-500/10">
                                    <span className="font-mono text-sm text-green-800">{field}</span>
                                    <Button variant="ghost" size="icon" type="button" onClick={() => handleUndoAddField(field)} title={`Undo request for ${field}`}>
                                        <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                </div>
                            ))}
                            <div className="flex items-center gap-2">
                                <Input 
                                        placeholder="Enter new field name..."
                                        value={newFieldName}
                                        onChange={e => setNewFieldName(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleRequestAddField()}
                                />
                                <Button onClick={handleRequestAddField} type="button"><PlusCircle className="mr-2 h-4 w-4" /> Add</Button>
                            </div>
                        </div>
                    </div>

                    <Separator />

                    <div className="space-y-6">
                        <div>
                            <Label className="text-lg font-semibold">Guardrails</Label>
                             <p className="text-sm text-muted-foreground mb-2">Toggle the settings below to propose changes.</p>
                            <div className="space-y-4 mt-2">
                                <div className="flex items-center justify-between p-3 border rounded-md">
                                    <Label htmlFor="topical-alignment-switch" className="cursor-pointer">Topical Alignment (within Operational Area scope)</Label>
                                    <Switch id="topical-alignment-switch" checked={proposedGuardrails.topicalAlignment} onCheckedChange={(val) => handleGuardrailChange('topicalAlignment', val)} />
                                </div>
                                <div className="flex items-center justify-between p-3 border rounded-md">
                                    <Label htmlFor="jailbreak-switch" className="cursor-pointer">Jailbreak/Prompt Injection Guard</Label>
                                    <Switch id="jailbreak-switch" checked={proposedGuardrails.jailbreak} onCheckedChange={(val) => handleGuardrailChange('jailbreak', val)} />
                                </div>
                                <div className="flex items-center justify-between p-3 border rounded-md">
                                    <Label htmlFor="pii-switch" className="cursor-pointer">Sanitize PII</Label>
                                    <Switch id="pii-switch" checked={proposedGuardrails.sanitizePII} onCheckedChange={(val) => handleGuardrailChange('sanitizePII', val)} />
                                </div>
                                <div className="flex items-center justify-between p-3 border rounded-md">
                                    <Label htmlFor="nsfw-switch" className="cursor-pointer">Block NSFW Content</Label>
                                    <Switch id="nsfw-switch" checked={proposedGuardrails.nsfw} onCheckedChange={(val) => handleGuardrailChange('nsfw', val)} />
                                </div>
                                <div className="flex items-center justify-between p-3 border rounded-md">
                                    <Label htmlFor="keys-switch" className="cursor-pointer">Block Secret Keys / Credentials</Label>
                                    <Switch id="keys-switch" checked={proposedGuardrails.secretKeys} onCheckedChange={(val) => handleGuardrailChange('secretKeys', val)} />
                                </div>
                                <div className="p-3 border rounded-md space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="keywords-switch" className="cursor-pointer">Block Specific Keywords</Label>
                                        <Switch id="keywords-switch" checked={proposedGuardrails.keywords} onCheckedChange={(val) => handleGuardrailChange('keywords', val)} />
                                    </div>
                                    {proposedGuardrails.keywords && (
                                        <Textarea 
                                            placeholder="Enter comma-separated keywords..."
                                            value={proposedGuardrails.keywordList}
                                            onChange={(e) => handleGuardrailChange('keywordList', e.target.value)}
                                            className="mt-2 bg-background"
                                        />
                                    )}
                                </div>
                                <div className="p-3 border rounded-md space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="custom-switch" className="cursor-pointer">Enable Custom Guardrails</Label>
                                        <Switch id="custom-switch" checked={proposedGuardrails.custom} onCheckedChange={(val) => handleGuardrailChange('custom', val)} />
                                    </div>
                                    {proposedGuardrails.custom && (
                                        <Textarea 
                                            placeholder="Define custom rules or instructions..."
                                            value={proposedGuardrails.customRule}
                                            onChange={(e) => handleGuardrailChange('customRule', e.target.value)}
                                            className="mt-2 bg-background"
                                        />
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                    </fieldset>
                    )}
                </CardContent>
            </Card>
            {selectedFilestore && (
            <div className="flex justify-end">
                <Button size="lg" disabled={isConfigDisabled || isSaving} onClick={handleSendRequest}>
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldQuestion className="mr-2 h-4 w-4" />}
                    {isSaving ? 'Sending Request...' : 'Send Change Request to Data Admin'}
                </Button>
            </div>
            )}
        </div>
    </div>
  );
}
