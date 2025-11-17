
/**
 * @fileOverview Defines the types and schemas for the create filestore flow.
 *
 * - CreateFilestoreInputSchema - Zod schema for the input.
 * - CreateFilestoreInput - TypeScript type for the input.
 * - CreateFilestoreOutputSchema - Zod schema for the output.
 * - CreateFilestoreOutput - TypeScript type for the output.
 */

import { z } from 'genkit';

export const CreateFilestoreInputSchema = z.object({
  displayName: z.string().describe('The human-readable name for the new filestore.'),
});
export type CreateFilestoreInput = z.infer<typeof CreateFilestoreInputSchema>;

export const CreateFilestoreOutputSchema = z.object({
    fileSearchStoreId: z.string(),
    fileSearchStoreName: z.string(),
});
export type CreateFilestoreOutput = z.infer<typeof CreateFilestoreOutputSchema>;
