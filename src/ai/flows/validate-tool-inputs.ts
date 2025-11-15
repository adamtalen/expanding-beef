//ValidateToolInputsWithAI
'use server';
/**
 * @fileOverview Validates tool inputs using AI to ensure they meet the tool's API requirements.
 *
 * - validateToolInputs - Validates if the provided inputs are valid for the tool.
 * - ValidateToolInputsInput - The input type for the validateToolInputs function.
 * - ValidateToolInputsOutput - The return type for the validateToolInputs function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ValidateToolInputsInputSchema = z.object({
  toolDescription: z.string().describe('The description of the tool including its purpose and expected inputs.'),
  userInput: z.string().describe('The user input provided for the tool.'),
});
export type ValidateToolInputsInput = z.infer<typeof ValidateToolInputsInputSchema>;

const ValidateToolInputsOutputSchema = z.object({
  isValid: z.boolean().describe('Whether the user input is valid for the tool based on its description.'),
  reason: z.string().describe('The reason why the input is valid or invalid.'),
});
export type ValidateToolInputsOutput = z.infer<typeof ValidateToolInputsOutputSchema>;

export async function validateToolInputs(input: ValidateToolInputsInput): Promise<ValidateToolInputsOutput> {
  return validateToolInputsFlow(input);
}

const validateToolInputsPrompt = ai.definePrompt({
  name: 'validateToolInputsPrompt',
  input: {schema: ValidateToolInputsInputSchema},
  output: {schema: ValidateToolInputsOutputSchema},
  prompt: `You are an AI assistant tasked with validating user input for AI tools.
  Given the description of the tool and the user input, determine if the input is likely to be valid for the tool.
  Return a boolean value 'isValid' indicating whether the input is valid and a 'reason' explaining why it is or isn't.  

Tool Description: {{{toolDescription}}}
User Input: {{{userInput}}}

Consider the API and the types of input values. If a value is obviously wrong, then mark it as invalid.
Output in JSON format.
`,
});

const validateToolInputsFlow = ai.defineFlow(
  {
    name: 'validateToolInputsFlow',
    inputSchema: ValidateToolInputsInputSchema,
    outputSchema: ValidateToolInputsOutputSchema,
  },
  async input => {
    const {output} = await validateToolInputsPrompt(input);
    return output!;
  }
);
