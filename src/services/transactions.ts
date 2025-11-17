'use client';

import { doc, setDoc, collection, updateDoc, writeBatch, increment, Firestore } from 'firebase/firestore';
import type { Tool, Transaction, UserProfile } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/**
 * Logs a tool usage transaction. For internal portals, we no longer deduct credits.
 * @param firestore - The Firestore instance.
 * @param user - The user profile object.
 * @param tool - The tool being used.
 * @param input - The input data for the tool.
 * @param output - The output data from the tool.
 * @returns The generated transaction document reference ID (run_id).
 */
export async function logTransaction(
  firestore: Firestore,
  user: UserProfile,
  tool: Tool,
  input: any,
  output: any
): Promise<string> {
    if (!user || !user.uid) {
        throw new Error("User is not authenticated.");
    }
    
    // Determine if this is the initial log (output is empty) or the final update.
    const isInitialLog = Object.keys(output).length === 0;

    const transactionRef = doc(collection(firestore, `users/${user.uid}/transactions`));
    const runId = transactionRef.id;

    if (isInitialLog) {
        // This is the first time we're logging this run. Create the document.
        const transactionData: Omit<Transaction, 'updated_at'> = {
            tool_run_id: runId,
            user_id: user.uid,
            tool_id: tool.id,
            input_data: JSON.stringify(input),
            output_data: JSON.stringify(output),
            created_at: new Date().toISOString(),
            credits_charged: 0, // No credits charged in internal portal
        };

        setDoc(transactionRef, transactionData, { merge: true }).catch(serverError => {
            if (serverError.code === 'permission-denied') {
                const permissionError = new FirestorePermissionError({
                    path: transactionRef.path,
                    operation: 'create',
                    requestResourceData: transactionData,
                });
                errorEmitter.emit('permission-error', permissionError);
            }
            throw serverError;
        });

    } else {
        // This is an update to add the output.
        const updateData = {
            output_data: JSON.stringify(output),
            updated_at: new Date().toISOString(),
        };
        
        updateDoc(transactionRef, updateData).catch(serverError => {
             if (serverError.code === 'permission-denied') {
                const permissionError = new FirestorePermissionError({
                    path: transactionRef.path,
                    operation: 'update',
                    requestResourceData: updateData,
                });
                errorEmitter.emit('permission-error', permissionError);
            }
            throw serverError;
        });
    }


    return runId;
}
