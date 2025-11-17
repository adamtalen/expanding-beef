
'use client';

import { doc, setDoc, collection, updateDoc, writeBatch, increment, Firestore, runTransaction, DocumentReference } from 'firebase/firestore';
import type { Tool, Transaction, UserProfile } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/**
 * Logs a tool usage transaction and adds coins to the user's balance.
 * This is done in a transaction to ensure atomicity.
 * If a runId is provided, it updates an existing transaction record with the output.
 * @param firestore - The Firestore instance.
 * @param user - The user profile object.
 * @param tool - The tool being used.
 * @param input - The input data for the tool.
 * @param output - The output data from the tool.
 * @param runId - The optional ID of an existing transaction to update.
 * @returns The generated or provided transaction document reference ID (run_id).
 */
export async function logTransaction(
  firestore: Firestore,
  user: UserProfile,
  tool: Tool,
  input: any,
  output: any,
  runId?: string
): Promise<string> {
  if (!user || !user.uid) {
    throw new Error("User is not authenticated.");
  }

  const isUpdate = !!runId;
  const userRef = doc(firestore, 'users', user.uid);
  const transactionRef = runId ? doc(firestore, `users/${user.uid}/transactions`, runId) : doc(collection(firestore, `users/${user.uid}/transactions`));
  const newRunId = runId || transactionRef.id;

  if (isUpdate) {
     // This is an update to add the output. The coin calculation has already happened.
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

  } else {
    // This is the first time we're logging this run.
    // We perform a transaction to add coins and create the log.
    try {
      await runTransaction(firestore, async (transaction) => {
        const userDoc = await transaction.get(userRef);
        if (!userDoc.exists()) {
          throw "User document does not exist!";
        }

        const currentCoins = userDoc.data().coins || 0;

        // Add coins for tool usage
        const newCoinBalance = currentCoins + tool.coin_cost;
        transaction.update(userRef, { coins: newCoinBalance });

        const transactionData: Transaction = {
          tool_run_id: newRunId,
          user_id: user.uid,
          tool_id: tool.id,
          input_data: JSON.stringify(input),
          output_data: JSON.stringify(output),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          coins_earned: tool.coin_cost,
        };
        transaction.set(transactionRef, transactionData);
      });
    } catch (e: any) {
      console.error("Transaction failed: ", e);
      // Re-throw the error to be caught by the UI
      throw e;
    }
  }

  return newRunId;
}
