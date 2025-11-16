'use server';

import { redirect } from 'next/navigation';
import Stripe from 'stripe';
import { headers } from 'next/headers';

// Initialize Stripe with the secret key from your environment variables
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
});

// IMPORTANT: Replace this with the actual Price ID from your Stripe dashboard.
// This is the Price ID for your one-time credit purchase product.
const ONE_TIME_CREDIT_PRICE_ID = 'price_1PTr8ZKL4nzBll2MY2A5rtF6'; // TODO: Replace with your actual Price ID from Stripe

export async function createStripeCheckoutSession(userId: string) {
  if (!userId) {
    throw new Error('User is not authenticated.');
  }

  // Ensure the app is running in a server environment where headers are available.
  const origin = headers().get('origin');
  if (!origin) {
    throw new Error('Could not determine request origin.');
  }

  // Check if the placeholder Price ID has been replaced
  if (ONE_TIME_CREDIT_PRICE_ID === 'price_1P...') {
    console.error('Stripe Price ID is not configured. Please replace the placeholder in src/lib/stripe.ts');
    // In a real app, you'd want to handle this more gracefully, maybe showing an error page.
    throw new Error('Stripe is not configured. Please update the Price ID in the code.');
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
      // Pass the user's Firebase UID to the checkout session
      client_reference_id: userId,
    });

    if (session.url) {
      redirect(session.url);
    } else {
      throw new Error('Could not create Stripe checkout session.');
    }
  } catch (error) {
    console.error('Error creating Stripe checkout session:', error);
    // Re-throw the error to be handled by the calling page
    throw new Error('Could not create Stripe checkout session.');
  }
}
