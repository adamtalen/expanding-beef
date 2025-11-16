
'use client';

import { doc, setDoc, collection, updateDoc, serverTimestamp, increment, Firestore } from 'firebase/firestore';
import type { Tool, Transaction, UserProfile } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/**
 * Logs a tool usage transaction and deducts credits from the user.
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
    
    // 3. Save the transaction document
    setDoc(transactionRef, transactionData).catch(serverError => {
        if (serverError.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: transactionRef.path,
                operation: 'create',
                requestResourceData: transactionData,
            });
            errorEmitter.emit('permission-error', permissionError);
        }
        throw serverError; // Re-throw other errors
    });

    // 4. Deduct credits from the user's profile
    const userRef = doc(firestore, 'users', user.uid);
    updateDoc(userRef, {
        credits: increment(-tool.price),
        updated_at: serverTimestamp(),
    }).catch(serverError => {
        if (serverError.code === 'permission-denied') {
             const permissionError = new FirestorePermissionError({
                path: userRef.path,
                operation: 'update',
                requestResourceData: { credits: `decrement by ${tool.price}` },
            });
            errorEmitter.emit('permission-error', permissionError);
        }
        // If credit deduction fails, we should ideally roll back the transaction.
        // For now, we'll log the error. A more robust implementation could use
        // a Batched Write or a Cloud Function for atomicity.
        console.error("Failed to deduct credits. Manual correction may be needed for user:", user.uid);
        throw serverError;
    });

    return runId;
}
