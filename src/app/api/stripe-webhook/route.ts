
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { headers } from 'next/headers';
import { getFirestore, doc, updateDoc, increment, setDoc, collection } from 'firebase-admin/firestore';
import { getAdminApp } from '@/firebase/admin';
import type { Payment } from '@/lib/types';

// Initialize Stripe with the secret key
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

const CREDITS_PER_PURCHASE = 1000;

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = headers().get('Stripe-Signature')!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err: any) {
    console.error(`❌ Error message: ${err.message}`);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  // Handle the checkout.session.completed event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;

    // The client_reference_id is the user's Firebase UID
    const userId = session.client_reference_id;
    if (!userId) {
      console.error('❌ Missing client_reference_id (userId) in Stripe session.');
      return NextResponse.json({ error: 'Missing userId in session' }, { status: 400 });
    }
    
    // The payment was successful, so we can now grant credits to the user.
    try {
        const adminApp = getAdminApp();
        const firestore = getFirestore(adminApp);
        
        // 1. Update the user's credit balance
        const userRef = doc(firestore, 'users', userId);
        await updateDoc(userRef, {
            credits: increment(CREDITS_PER_PURCHASE),
            updated_at: new Date().toISOString(),
        });

        // 2. Record the payment transaction
        const paymentRef = doc(collection(firestore, `users/${userId}/payments`));
        const paymentData: Payment = {
            payment_id: paymentRef.id,
            user_id: userId,
            stripe_charge_id: typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id || 'N/A',
            amount: session.amount_total || 0,
            currency: session.currency || 'usd',
            credits_purchased: CREDITS_PER_PURCHASE,
            status: 'succeeded',
            created_at: new Date(session.created * 1000).toISOString(),
        };
        await setDoc(paymentRef, paymentData);

        console.log(`✅ Successfully granted ${CREDITS_PER_PURCHASE} credits to user ${userId}`);

    } catch (error) {
        console.error('🔥 Firestore error while granting credits:', error);
        return NextResponse.json({ error: 'Database error while processing payment.' }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true });
}
