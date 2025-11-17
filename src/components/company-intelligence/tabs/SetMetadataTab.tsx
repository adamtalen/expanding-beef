
'use client';

import { useState, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { UserProfile, OperationsArea, CompanyIntelligenceStore } from "@/lib/types";
import { ALL_OPERATIONS_AREAS } from '@/lib/types';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { PlusCircle, Trash2, Server } from 'lucide-react';

interface TabProps {
  userProfile: UserProfile;
}

interface GuardrailState {
    jailbreak: boolean;
    sanitizePII: boolean;
    keywords: boolean;
    keywordList: string;
    nsfw: boolean;
    secretKeys: boolean;
    custom: boolean;
    customRule: string;
}

export default function SetMetadataTab({ userProfile }: TabProps) {
  const firestore = useFirestore();
  const [selectedArea, setSelectedArea] = useState<OperationsArea | ''>('');
  const [selectedFilestores, setSelectedFilestores] = useState<string[]>([]);
  const [metadataFields, setMetadataFields] = useState<string[]>([]);
  const [newFieldName, setNewFieldName] = useState('');

  const [guardrails, setGuardrails] = useState<GuardrailState>({
      jailbreak: false,
      sanitizePII: true,
      keywords: false,
      keywordList: '',
      nsfw: false,
      secretKeys: true,
      custom: false,
      customRule: '',
  });

  const filestoresQuery = useMemoFirebase(() => {
    if (!firestore || !selectedArea) return null;
    return query(
        collection(firestore, 'company_intelligence'),
        where('operations_area', '==', selectedArea)
    );
  }, [firestore, selectedArea]);

  const { data: filestores, isLoading: isLoadingFilestores } = useCollection<CompanyIntelligenceStore>(filestoresQuery);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
        setSelectedFilestores(filestores?.map(fs => fs.id) || []);
    } else {
        setSelectedFilestores([]);
    }
  };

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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column: Selection */}
        <div className="lg:col-span-1 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>1. Select Filestores</CardTitle>
                    <CardDescription>
                        Choose an operational area, then select the filestores to apply settings to.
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
                                <div className="border rounded-md p-4 space-y-2 max-h-60 overflow-y-auto">
                                    <div className="flex items-center space-x-2 pb-2 border-b">
                                        <Checkbox
                                            id="select-all"
                                            onCheckedChange={handleSelectAll}
                                            checked={selectedFilestores.length > 0 && selectedFilestores.length === filestores.length}
                                        />
                                        <Label htmlFor="select-all" className="font-semibold">Select All</Label>
                                    </div>
                                    {filestores.map(store => (
                                        <div key={store.id} className="flex items-center space-x-2">
                                            <Checkbox
                                                id={store.id}
                                                checked={selectedFilestores.includes(store.id)}
                                                onCheckedChange={(checked) => {
                                                    setSelectedFilestores(prev => 
                                                        checked ? [...prev, store.id] : prev.filter(id => id !== store.id)
                                                    )
                                                }}
                                            />
                                            <Label htmlFor={store.id}>{store.name}</Label>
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
                        Define fields and safety rules for the selected filestores.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Metadata Fields */}
                    <div>
                        <Label className="text-lg font-semibold">Metadata Fields</Label>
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
                                <p className="text-sm text-muted-foreground text-center py-4">No metadata fields added yet.</p>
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
                        <div className="space-y-4 mt-2">
                             <div className="flex items-center justify-between p-2 border rounded-md">
                                <Label htmlFor="jailbreak-switch">Jailbreak/Prompt Injection Guard</Label>
                                <Switch id="jailbreak-switch" checked={guardrails.jailbreak} onCheckedChange={(val) => handleGuardrailChange('jailbreak', val)} />
                            </div>
                             <div className="flex items-center justify-between p-2 border rounded-md">
                                <Label htmlFor="pii-switch">Sanitize PII</Label>
                                <Switch id="pii-switch" checked={guardrails.sanitizePII} onCheckedChange={(val) => handleGuardrailChange('sanitizePII', val)} />
                            </div>
                            <div className="flex items-center justify-between p-2 border rounded-md">
                                <Label htmlFor="nsfw-switch">Block NSFW Content</Label>
                                <Switch id="nsfw-switch" checked={guardrails.nsfw} onCheckedChange={(val) => handleGuardrailChange('nsfw', val)} />
                            </div>
                            <div className="flex items-center justify-between p-2 border rounded-md">
                                <Label htmlFor="keys-switch">Block Secret Keys / Credentials</Label>
                                <Switch id="keys-switch" checked={guardrails.secretKeys} onCheckedChange={(val) => handleGuardrailChange('secretKeys', val)} />
                            </div>
                            <div className="p-2 border rounded-md space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="keywords-switch">Block Specific Keywords</Label>
                                    <Switch id="keywords-switch" checked={guardrails.keywords} onCheckedChange={(val) => handleGuardrailChange('keywords', val)} />
                                </div>
                                {guardrails.keywords && (
                                    <Textarea 
                                        placeholder="Enter comma-separated keywords..."
                                        value={guardrails.keywordList}
                                        onChange={(e) => handleGuardrailChange('keywordList', e.target.value)}
                                        className="mt-2"
                                    />
                                )}
                            </div>
                             <div className="p-2 border rounded-md space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="custom-switch">Enable Custom Guardrails</Label>
                                    <Switch id="custom-switch" checked={guardrails.custom} onCheckedChange={(val) => handleGuardrailChange('custom', val)} />
                                </div>
                                {guardrails.custom && (
                                     <Textarea 
                                        placeholder="Define custom rules or instructions..."
                                        value={guardrails.customRule}
                                        onChange={(e) => handleGuardrailChange('customRule', e.target.value)}
                                        className="mt-2"
                                    />
                                )}
                            </div>
                        </div>
                    </div>

                </CardContent>
            </Card>
            <div className="flex justify-end">
                <Button size="lg" disabled={selectedFilestores.length === 0}>
                    Update {selectedFilestores.length} Filestore(s) with Metadata
                </Button>
            </div>
        </div>
    </div>
  );
}
