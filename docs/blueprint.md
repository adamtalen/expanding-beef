# **App Name**: AI ToolForge

## Core Features:

- User Authentication: Firebase-powered login system with email/password and Google OAuth for secure user access.
- AI Tool Marketplace: Searchable marketplace where users can discover AI tools based on category, price, and ratings.
- Credit System: Purchase AI tool access using a credit system, with real-time credit balance updates.
- Tool Execution and Credit Deduction: Interface to provide inputs to tools, invoke their API processing and display outputs, with automatic credit deduction upon use. Use a tool to check if it makes sense to invoke the AI tool based on the specific API and input values.
- Subscription Management: Stripe-powered subscription system ($20/month) for adding credits to the system. Firebase webhooks for subscription events.
- Transaction History: Record all credit transactions in a separate database table for auditing purposes.
- Responsive Design: Mobile-first responsive design using Tailwind CSS breakpoints for optimal viewing across devices.

## Style Guidelines:

- Primary color: Deep sky blue (#329DFF) for clarity and innovation.
- Background color: Light gray (#F8FAFC), as per the request.
- Accent color: Cornflower blue (#6495ED) for highlighting key elements.
- Headline font: 'Space Grotesk' (sans-serif) for headlines; body font: 'Inter' (sans-serif) for body text.
- Use clean, modern icons from a library like Feather or Phosphor to represent tools and categories.
- Showcase a technical design aesthetic with clean lines, generous whitespace, and a focus on usability, in the style of a digital creative agency.
- Subtle transition animations on tool hover and selection for enhanced user feedback.