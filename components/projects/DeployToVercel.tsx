'use client';

import { useState, useEffect } from 'react';
import { createSupabaseBrowser } from '@/app/lib/supabase';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, ExternalLink, Loader2, AlertCircle, Rocket, Copy, Check } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

/**
 * Shorten a Vercel URL for display
 * e.g., "https://my-app-abc123.vercel.app" -> "my-app-abc123.vercel.app"
 */
function shortenUrl(url: string): string {
  return url.replace(/^https?:\/\//, '');
}

/**
 * Copy button with feedback
 */
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleCopy}
      title={copied ? 'Copied!' : 'Copy URL'}
    >
      {copied ? (
        <Check className="h-4 w-4 text-green-500" />
      ) : (
        <Copy className="h-4 w-4" />
      )}
    </Button>
  );
}

interface DeployToVercelProps {
  projectId: string;
  projectName: string;
  githubRepoUrl?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  autoStart?: boolean;
}

interface DeploymentState {
  status: 'idle' | 'checking' | 'deploying' | 'success' | 'error';
  message?: string;
  deploymentUrl?: string;
  productionUrl?: string;
}

export function DeployToVercel({
  projectId,
  projectName,
  githubRepoUrl,
  supabaseUrl,
  supabaseAnonKey,
  autoStart = false,
}: DeployToVercelProps) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<DeploymentState>({ status: 'idle' });

  // Auto-start deployment when component mounts if autoStart is true
  useEffect(() => {
    if (autoStart) {
      handleDeploy();
    }
  }, [autoStart]);

  async function handleDeploy() {
    setState({ status: 'checking', message: 'Checking Vercel connection...' });
    setOpen(true);

    try {
      const supabase = createSupabaseBrowser();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setState({
          status: 'error',
          message: 'Please login to deploy to Vercel',
        });
        return;
      }

      // Check if Vercel is connected
      const { data: connection, error: connectionError } = await supabase
        .from('user_vercel_connections')
        .select('access_token')
        .eq('user_id', user.id)
        .single();

      if (connectionError || !connection) {
        setState({
          status: 'error',
          message: 'Vercel account not connected. Please connect in Settings first.',
        });
        return;
      }

      // Check if GitHub repo exists
      if (!githubRepoUrl) {
        setState({
          status: 'error',
          message: 'No GitHub repository found. Please push to GitHub first.',
        });
        return;
      }

      // Start deployment
      setState({ status: 'deploying', message: 'Creating Vercel project...' });

      // Build environment variables - only include Supabase if provided
      const environmentVariables: Record<string, string> = {};
      if (supabaseUrl && supabaseAnonKey) {
        environmentVariables.NEXT_PUBLIC_SUPABASE_URL = supabaseUrl;
        environmentVariables.NEXT_PUBLIC_SUPABASE_ANON_KEY = supabaseAnonKey;
      }

      // Call deployment API
      const response = await fetch('/api/deploy/vercel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectId,
          projectName,
          githubRepoUrl,
          environmentVariables,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setState({
          status: 'error',
          message: result.error || 'Failed to deploy to Vercel',
        });
        return;
      }

      setState({
        status: 'success',
        message: 'Deployment successful!',
        deploymentUrl: result.deploymentUrl,
        productionUrl: result.productionUrl,
      });
    } catch (error) {
      console.error('Deployment error:', error);
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : 'An unexpected error occurred',
      });
    }
  }

  function resetState() {
    setState({ status: 'idle' });
    setOpen(false);
  }

  return (
    <>
      <Button onClick={handleDeploy} className="gap-2">
        <Rocket className="h-4 w-4" />
        Deploy to Vercel
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {state.status === 'success' ? 'Deployment Successful!' : 'Deploying to Vercel'}
            </DialogTitle>
            <DialogDescription>
              {state.status === 'success'
                ? 'Your application has been deployed'
                : 'Please wait while we deploy your application'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {state.status === 'checking' && (
              <div className="flex items-center gap-3">
                <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
                <p className="text-sm text-muted-foreground">{state.message}</p>
              </div>
            )}

            {state.status === 'deploying' && (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
                  <p className="text-sm font-medium">{state.message}</p>
                </div>
                <div className="space-y-2 text-sm text-muted-foreground pl-8">
                  <p>• Creating Vercel project from GitHub repository</p>
                  <p>• Configuring environment variables</p>
                  <p>• Triggering production deployment</p>
                  <p>• Setting up domain and SSL</p>
                </div>
                <Alert>
                  <AlertDescription>
                    This may take 1-3 minutes. Please don't close this window.
                  </AlertDescription>
                </Alert>
              </div>
            )}

            {state.status === 'error' && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{state.message}</AlertDescription>
              </Alert>
            )}

            {state.status === 'success' && (
              <div className="space-y-4">
                <div className="rounded-lg bg-green-50 dark:bg-green-900/20 p-4 border border-green-200 dark:border-green-800">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5" />
                    <div className="flex-1 space-y-1">
                      <p className="font-medium text-green-900 dark:text-green-100">
                        Deployment Complete!
                      </p>
                      <p className="text-sm text-green-700 dark:text-green-300">
                        Your application is now live on Vercel
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium">Deployment URLs:</p>
                  <TooltipProvider>
                    {state.deploymentUrl && (
                      <div className="flex items-center justify-between gap-2 rounded-lg border p-3 overflow-hidden">
                        <div className="flex-1 min-w-0 overflow-hidden">
                          <p className="text-xs text-muted-foreground mb-1">Preview URL</p>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <p className="text-sm font-mono truncate cursor-pointer hover:text-primary">
                                {shortenUrl(state.deploymentUrl)}
                              </p>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="max-w-md">
                              <p className="font-mono text-xs break-all">{state.deploymentUrl}</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <CopyButton text={state.deploymentUrl} />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(state.deploymentUrl, '_blank')}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                    {state.productionUrl && (
                      <div className="flex items-center justify-between gap-2 rounded-lg border p-3 overflow-hidden">
                        <div className="flex-1 min-w-0 overflow-hidden">
                          <p className="text-xs text-muted-foreground mb-1">Production URL</p>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <p className="text-sm font-mono truncate cursor-pointer hover:text-primary">
                                {shortenUrl(state.productionUrl)}
                              </p>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="max-w-md">
                              <p className="font-mono text-xs break-all">{state.productionUrl}</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <CopyButton text={state.productionUrl} />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(state.productionUrl, '_blank')}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </TooltipProvider>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={() => window.open('https://vercel.com/dashboard', '_blank')}
                    variant="outline"
                    className="flex-1"
                  >
                    View in Vercel Dashboard
                  </Button>
                  <Button onClick={resetState} className="flex-1">
                    Done
                  </Button>
                </div>
              </div>
            )}

            {state.status === 'error' && (
              <div className="flex gap-2">
                <Button onClick={resetState} variant="outline" className="flex-1">
                  Cancel
                </Button>
                <Button onClick={handleDeploy} className="flex-1">
                  Try Again
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
