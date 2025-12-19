import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Support - VIBD AI',
  description: 'Get help and support for VIBD AI - Contact us, FAQs, and troubleshooting',
};

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
            Support Center
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300">
            Get help with VIBD AI and find answers to common questions
          </p>
        </div>

        <div className="space-y-8">
          <section>
            <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
              Contact Support
            </h2>
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                    Email Support
                  </h3>
                  <p className="text-gray-700 dark:text-gray-300 mb-2">
                    For technical issues, billing questions, or general inquiries:
                  </p>
                  <a
                    href="mailto:support@vibd.ai"
                    className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
                  >
                    support@vibd.ai
                  </a>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                    Response time: Within 24 hours (weekdays)
                  </p>
                </div>

                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                  <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                    Discord Community
                  </h3>
                  <p className="text-gray-700 dark:text-gray-300 mb-2">
                    Join our community for quick help and to connect with other users:
                  </p>
                  <a
                    href="https://discord.gg/vibd"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
                  >
                    Join Discord →
                  </a>
                </div>

                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                  <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                    Twitter/X
                  </h3>
                  <p className="text-gray-700 dark:text-gray-300 mb-2">
                    Follow us for updates and announcements:
                  </p>
                  <a
                    href="https://twitter.com/vibdai"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
                  >
                    @vibdai →
                  </a>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                  How do I deploy my generated app to Vercel?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  After generating your app, click the "Deploy to Vercel" button in your project dashboard.
                  You'll need to connect your Vercel account first. The deployment process takes about 1-2 minutes.
                </p>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                  What tech stack does VIBD AI use?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  VIBD AI generates applications using Next.js 15, React 19, TypeScript, Tailwind CSS 4,
                  and Supabase for the backend. All apps are production-ready and follow best practices.
                </p>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                  Can I export my generated code?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  Yes! You own all the code generated by VIBD AI. You can export it to GitHub,
                  download it as a ZIP file, or deploy it to any hosting platform you prefer.
                </p>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                  How do credits work?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  Free users get 5 daily credits. Pro users get 100 monthly credits plus 5 daily credits.
                  Credits are used when generating or modifying applications. Simple apps cost fewer credits than complex ones.
                </p>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                  What if my deployment fails?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  If your deployment fails, check the deployment logs in your Vercel dashboard.
                  Common issues include missing environment variables or build errors.
                  Contact support if you need help troubleshooting.
                </p>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                  Can I modify the generated code?
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  Absolutely! All generated code is fully editable. You can modify it directly in VIBD AI
                  or export it and edit in your own development environment. The code is clean, well-structured,
                  and follows industry best practices.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
              Troubleshooting
            </h2>
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                    Generation Issues
                  </h3>
                  <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300">
                    <li>Make sure you have sufficient credits</li>
                    <li>Try refreshing the page if generation seems stuck</li>
                    <li>Check your internet connection</li>
                    <li>Clear your browser cache if experiencing UI issues</li>
                  </ul>
                </div>

                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                  <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                    Deployment Issues
                  </h3>
                  <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300">
                    <li>Verify your Vercel account is connected</li>
                    <li>Ensure environment variables are set correctly</li>
                    <li>Check deployment logs in Vercel dashboard</li>
                    <li>Make sure your Supabase project is active</li>
                  </ul>
                </div>

                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                  <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                    Account & Billing
                  </h3>
                  <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300">
                    <li>Check your subscription status in Settings</li>
                    <li>Verify your payment method is up to date</li>
                    <li>Contact support for billing inquiries</li>
                    <li>Review transaction history in your account</li>
                  </ul>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
              Resources
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <a
                href="/docs"
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:border-blue-500 dark:hover:border-blue-400 transition-colors"
              >
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                  Documentation
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  Learn how to use VIBD AI and integrate with Vercel
                </p>
              </a>

              <a
                href="https://github.com/vibdai"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:border-blue-500 dark:hover:border-blue-400 transition-colors"
              >
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                  GitHub
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  Explore example projects and templates
                </p>
              </a>

              <a
                href="https://status.vibd.ai"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:border-blue-500 dark:hover:border-blue-400 transition-colors"
              >
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                  Status Page
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  Check system status and uptime
                </p>
              </a>

              <a
                href="https://blog.vibd.ai"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:border-blue-500 dark:hover:border-blue-400 transition-colors"
              >
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">
                  Blog
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  Tutorials, updates, and best practices
                </p>
              </a>
            </div>
          </section>

          <section>
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800 p-6">
              <h2 className="text-xl font-semibold mb-2 text-gray-900 dark:text-gray-100">
                Can't find what you're looking for?
              </h2>
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                Our support team is here to help. Send us an email and we'll get back to you as soon as possible.
              </p>
              <a
                href="mailto:support@vibd.ai"
                className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
              >
                Contact Support
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
