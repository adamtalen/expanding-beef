

import type { LucideProps } from 'lucide-react';
import type { ForwardRefExoticComponent, RefAttributes } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';

export type ToolCategory = 'TextGeneration' | 'ImageAnalysis' | 'CodeHelper' | 'ContentSummarization' | 'LeadGeneration' | 'DocumentProcessing' | 'DataQuery' | 'ChatGPT' | 'CustomRequest';
export type AccessLevel = 'super-admin' | 'data-admin' | 'data-manager' | 'data-user';
export const ALL_OPERATIONS_AREAS = ['finance', 'sales', 'marketing', 'engineering', 'delivery', 'human resources'] as const;
export type OperationsArea = typeof ALL_OPERATIONS_AREAS[number];

export type Tool = {
  id: string;
  name: string;
  description: string;
  longDescription: string;
  category: ToolCategory;
  operations_area: OperationsArea[];
  coin_cost: number; // For earning calculation
  rating: number; // 1-5
  iconName: string; // Name of the lucide-react icon
  apiDetails: string; // For the validation AI
  placeholder: string; // Placeholder for input
  is_featured?: boolean;
  creator: string;
  apiProvider?: string; // The underlying API provider (e.g., 'OpenAI', 'Google Gemini')
};

export interface UserProfile {
  id?: string; // Document ID from Firestore
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  coins?: number;
  created_at?: string;
  updated_at?: string;
  access_level: AccessLevel;
  operations_area: OperationsArea[];
}

export interface User extends FirebaseUser {
  // You can add custom user properties here
  profile?: UserProfile;
}

export interface Transaction {
    tool_run_id: string;
    user_id: string;
    tool_id: string;
    input_data: string;
    output_data: string;
    created_at: string;
    updated_at: string;
    coins_earned?: number;
}

export interface GuardrailSettings {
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

export interface MetadataSchema {
  id: string; // Firestore document ID
  name: string;
  description: string;
  operations_area: OperationsArea;
  metadataFields: string[];
  guardrails: GuardrailSettings;
  creator_uid: string;
  created_at: string;
  updated_at: string;
}

export interface CompanyIntelligenceStore {
  id: string; // Firestore document ID
  name: string; // User-defined name for the filestore
  description: string;
  operations_area: OperationsArea;
  fileSearchStoreId: string; // ID from webhook response
  fileSearchStoreName: string; // Name from webhook response
  schemaId: string; // The ID of the MetadataSchema applied to this filestore.
  guardrailOverrides?: Partial<GuardrailSettings>;
  creator_uid: string;
  created_at: string;
  updated_at: string;
}

export interface ChatGPTUsageLog {
    id: string;
    conversationId: string; // Add conversationId to group messages
    userId: string;
    operations_area: OperationsArea;
    prompt: string;
    response: string;
    model: string;
    timestamp: string;
}
