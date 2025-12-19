import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Documentation - VIBD AI',
  description: 'Learn how to use VIBD AI\'s Vercel integration for one-click deployment',
};

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
            VIBD AI Documentation
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300">
            Learn how to use VIBD AI to build and deploy full-stack applications
          </p>
        </div>

        <div className="space-y-8">
          <section>
            <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
              Vercel Integration
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              VIBD AI offers seamless integration with Vercel for one-click deployment of your generated applications.
            </p>
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="text-xl font-semibold mb-3 text-gray-900 dark:text-gray-100">
                How It Works
              </h3>
              <ol className="list-decimal list-inside space-y-2 text-gray-700 dark:text-gray-300">
                <li>Connect your Vercel account to VIBD AI</li>
                <li>Generate your application using natural language prompts</li>
                <li>Deploy to Vercel with a single click</li>
                <li>Your app is live with automatic HTTPS and CDN</li>
              </ol>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
              Getting Started
            </h2>
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="text-xl font-semibold mb-3 text-gray-900 dark:text-gray-100">
                Prerequisites
              </h3>
              <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300">
                <li>A VIBD AI account</li>
                <li>A Vercel account (free tier available)</li>
                <li>Basic understanding of web applications</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
              Features
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                  Automatic Deployment
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  Deploy your generated apps directly to Vercel with one click
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                  Environment Variables
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  Automatically configure Supabase and other environment variables
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                  Real-time Progress
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  Watch your deployment progress in real-time
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                  Custom Domains
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  Add custom domains to your deployed applications
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
              Support
            </h2>
            <p className="text-gray-700 dark:text-gray-300">
              Need help? Contact us at{' '}
              <a href="mailto:support@vibd.ai" className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
                support@vibd.ai
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
