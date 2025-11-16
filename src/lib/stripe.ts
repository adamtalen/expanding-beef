
'use server';

import { redirect } from 'next/navigation';
import Stripe from 'stripe';
import { headers } from 'next/headers';
import { getAdminApp } from '@/firebase/admin';
import { getFirestore, doc, getDoc } from 'firebase-admin/firestore';

// Initialize Stripe with the secret key
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
});

// This is the price ID for the "1000 Credits" product in your Stripe account.
// This will need to be created in your Stripe dashboard.
const ONE_TIME_CREDIT_PRICE_ID = 'price_1P...'; // TODO: Replace with your actual Price ID

export async function createStripeCheckoutSession(userId: string) {
  if (!userId) {
    throw new Error('User is not authenticated.');
  }

  const origin = headers().get('origin');
  if (!origin) {
    throw new Error('Could not determine request origin.');
  }

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price: ONE_TIME_CREDIT_PRICE_ID,
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${origin}/dashboard?payment_success=true`,
      cancel_url: `${origin}/billing?payment_canceled=true`,
      client_reference_id: userId,
    });

    if (session.url) {
      redirect(session.url);
    } else {
        throw new Error('Could not create Stripe checkout session.');
    }
  } catch (error) {
    console.error('Error creating Stripe checkout session:', error);
    throw new Error('Could not create Stripe checkout session.');
  }
}
