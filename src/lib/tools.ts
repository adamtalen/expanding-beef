import { Bot, ScanEye, Code, FileText } from 'lucide-react';
import type { Tool } from './types';

export const tools: Tool[] = [
  {
    id: 'text-generator-pro',
    name: 'TextGen Pro',
    description: 'Generate high-quality marketing copy and creative content.',
    longDescription: 'TextGen Pro utilizes a state-of-the-art language model to help you craft compelling marketing copy, blog posts, emails, and creative stories. Just provide a prompt, and let the AI do the rest. It\'s perfect for overcoming writer\'s block and accelerating content creation.',
    category: 'Text Generation',
    price: 10,
    rating: 4.8,
    icon: Bot,
    apiDetails: 'Tool: Text Generation API. Expects a string prompt describing the desired text output. For example: "Write a short blog post about the benefits of AI".',
    placeholder: 'e.g., "Write a catchy slogan for a new coffee brand"'
  },
  {
    id: 'vision-analyzer',
    name: 'Vision Analyzer',
    description: 'Analyze images to detect objects, faces, and sentiments.',
    longDescription: 'Unlock insights from your images with Vision Analyzer. This powerful tool can identify objects, read text, detect faces and their emotions, and even determine the overall sentiment of an image. Ideal for content moderation, market research, and organizing photo libraries.',
    category: 'Image Analysis',
    price: 25,
    rating: 4.6,
    icon: ScanEye,
    apiDetails: 'Tool: Image Analysis API. Expects a URL to a publicly accessible image. For example: "https://example.com/image.jpg". Input must be a valid URL.',
    placeholder: 'e.g., "A photo of a busy city street with many people"'
  },
  {
    id: 'code-assistant-x',
    name: 'CodeAssistant X',
    description: 'Get help with coding, from debugging to optimization.',
    longDescription: 'Supercharge your development process with CodeAssistant X. It can help you write boilerplate code, debug complex issues, translate code between languages, and suggest performance optimizations. Supports Python, JavaScript, TypeScript, Go, and more.',
    category: 'Code Helper',
    price: 15,
    rating: 4.9,
    icon: Code,
    apiDetails: 'Tool: Code Helper API. Expects a code-related question or a snippet of code to analyze. For example: "How to sort an array in JavaScript?" or "```python\ndef hello():\n  print(\'world\')\n```".',
    placeholder: 'e.g., "Write a python function to reverse a string"'
  },
  {
    id: 'summary-bot',
    name: 'SummaryBot',
    description: 'Condense long articles and documents into summaries.',
    longDescription: 'Save time and get the key takeaways from any long text with SummaryBot. Paste in an article, report, or document, and receive a concise, easy-to-read summary. You can customize the length of the summary to fit your needs.',
    category: 'Content Summarization',
    price: 5,
    rating: 4.7,
    icon: FileText,
    apiDetails: 'Tool: Summarization API. Expects a block of text that is at least 100 words long to summarize.',
    placeholder: 'Paste a long article or text here to summarize...'
  },
];
