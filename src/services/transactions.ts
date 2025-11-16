
'use client';

import { doc, setDoc, collection, updateDoc, writeBatch, increment, Firestore } from 'firebase/firestore';
import type { Tool, Transaction, UserProfile } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/**
 * Logs a tool usage transaction and deducts credits from the user in a single atomic operation.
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
    
    // 1. Create a new transaction document reference to get a unique ID
    const transactionRef = doc(collection(firestore, `users/${user.uid}/transactions`));
    const runId = transactionRef.id;

    // 2. Create the transaction object
    const transactionData: Transaction = {
        tool_run_id: runId,
        user_id: user.uid,
        tool_id: tool.id,
        input_data: JSON.stringify(input),
        output_data: JSON.stringify(output),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        credits_charged: tool.price,
    };
    
    // 3. Create a reference to the user's document
    const userRef = doc(firestore, 'users', user.uid);
    
    // 4. Create a batch write for atomic operation
    const batch = writeBatch(firestore);

    // 5. Add operations to the batch
    batch.set(transactionRef, transactionData);
    batch.update(userRef, {
        credits: increment(-tool.price),
        updated_at: new Date().toISOString(),
    });

    // 6. Commit the batch
    try {
        await batch.commit();
    } catch (serverError: any) {
        if (serverError.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: userRef.path,
                operation: 'update',
                requestResourceData: { credits: `decrement by ${tool.price}` },
            });
            errorEmitter.emit('permission-error', permissionError);
        }
        // A failed batch could be for either the transaction or user update.
        // We will log the error for a failed credit deduction as it's more critical.
        console.error("Atomic transaction failed. Credits were not deducted and transaction was not logged.", serverError);
        throw serverError; // Re-throw the original error
    }

    return runId;
}
