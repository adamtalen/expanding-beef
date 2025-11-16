
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
  serverActions: {
    bodySizeLimit: '15mb',
  },
  env: {
    NEXT_PUBLIC_WEB_HOSTING_URL: process.env.WEB_HOSTING_URL,
  }
};

// Log the public URL when running in a Firebase Studio environment
if (process.env.NODE_ENV === 'development' && process.env.WEB_HOSTING_URL) {
  console.log(`\n\nYour public webhook URL is: ${process.env.WEB_HOSTING_URL}/api/stripe-webhook\n\n`);
}


export default nextConfig;

    