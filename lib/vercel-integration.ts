/**
 * Vercel Integration Library
 * Handles all Vercel API interactions for deployment
 */

import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/app/lib/supabase';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export interface VercelDeploymentOptions {
  projectId: string;
  userId: string;
  projectName: string;
  githubRepoUrl: string;
  environmentVariables?: Record<string, string>;
}

export interface VercelDeploymentResult {
  success: boolean;
  vercelProjectId?: string;
  vercelProjectName?: string;
  vercelDeploymentUrl?: string;
  vercelProductionUrl?: string;
  error?: string;
}

/**
 * Get user's Vercel access token from database
 */
export async function getUserVercelToken(userId: string): Promise<string | null> {
  const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

  const { data, error } = await supabase
    .from('user_vercel_connections')
    .select('access_token')
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    console.error('[Vercel] Failed to get user token:', error);
    return null;
  }

  return data.access_token;
}

/**
 * Check if user has connected their Vercel account
 */
export async function isVercelConnected(userId: string): Promise<boolean> {
  const token = await getUserVercelToken(userId);
  return token !== null;
}

/**
 * Generate a short unique suffix for project names
 */
function generateUniqueSuffix(): string {
  return Math.random().toString(36).substring(2, 8);
}

/**
 * Sanitize project name for Vercel
 * - Must be lowercase
 * - Can only contain letters, digits, '.', '_', '-'
 * - Cannot contain '---'
 * - Max 100 characters
 * - Appends unique suffix to avoid conflicts
 */
function sanitizeVercelProjectName(name: string): string {
  const suffix = generateUniqueSuffix();
  const sanitized = name
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')  // Replace invalid chars with dash
    .replace(/---+/g, '--')          // Replace '---' sequences with '--'
    .replace(/^-+|-+$/g, '')         // Remove leading/trailing dashes
    .slice(0, 92);                   // Max 92 chars to leave room for suffix

  return `${sanitized}-${suffix}`;
}

/**
 * Create a new Vercel project from a GitHub repository
 */
export async function createVercelProject(
  accessToken: string,
  projectName: string,
  githubRepoUrl: string
): Promise<{
  success: boolean;
  projectId?: string;
  projectName?: string;
  error?: string;
}> {
  try {
    // Extract repo info from GitHub URL
    // Expected format: https://github.com/username/repo-name
    const match = githubRepoUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
    if (!match) {
      console.error('[Vercel] Invalid GitHub URL format:', githubRepoUrl);
      return { success: false, error: `Invalid GitHub URL format: ${githubRepoUrl}` };
    }

    const [, owner, repo] = match;
    const repoName = repo.replace(/\.git$/, ''); // Remove .git if present

    // Sanitize project name for Vercel requirements
    const sanitizedName = sanitizeVercelProjectName(projectName);
    console.log('[Vercel] Sanitized project name:', projectName, '->', sanitizedName);

    // Create Vercel project
    const response = await fetch('https://api.vercel.com/v9/projects', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: sanitizedName,
        framework: 'vite',
        gitRepository: {
          type: 'github',
          repo: `${owner}/${repoName}`,
        },
        buildCommand: 'npm run build',
        devCommand: 'npm run dev',
        installCommand: 'npm install',
        outputDirectory: 'dist',
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: { message: 'Unknown error' } }));
      const errorMessage = errorData.error?.message || errorData.message || `Vercel API error (${response.status})`;
      console.error('[Vercel] Failed to create project:', errorMessage);
      return { success: false, error: errorMessage };
    }

    const projectData = await response.json();
    return {
      success: true,
      projectId: projectData.id,
      projectName: projectData.name,
    };
  } catch (error) {
    console.error('[Vercel] Error creating project:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

/**
 * Set environment variables for a Vercel project
 */
export async function setVercelEnvVars(
  accessToken: string,
  projectId: string,
  envVars: Record<string, string>
): Promise<boolean> {
  try {
    // Set each environment variable
    for (const [key, value] of Object.entries(envVars)) {
      const response = await fetch(
        `https://api.vercel.com/v10/projects/${projectId}/env`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            key,
            value,
            type: 'plain',
            target: ['production', 'preview', 'development'],
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[Vercel] Failed to set env var ${key}:`, errorText);
        return false;
      }
    }

    return true;
  } catch (error) {
    console.error('[Vercel] Error setting env vars:', error);
    return false;
  }
}

/**
 * Get Vercel project details including linked repo info
 */
async function getVercelProject(
  accessToken: string,
  projectId: string
): Promise<{ repoId?: number; defaultBranch?: string } | null> {
  try {
    const response = await fetch(
      `https://api.vercel.com/v9/projects/${projectId}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      return null;
    }

    const project = await response.json();
    // The linked repo info is in project.link
    if (project.link && project.link.repoId) {
      return {
        repoId: project.link.repoId,
        defaultBranch: project.link.productionBranch || 'main',
      };
    }
    return null;
  } catch (error) {
    console.error('[Vercel] Error getting project details:', error);
    return null;
  }
}

/**
 * Trigger a new deployment for a Vercel project
 * Uses Vercel's Create Deployment API with gitSource to deploy from GitHub
 */
export async function triggerVercelDeployment(
  accessToken: string,
  projectId: string,
  projectName: string,
  githubRepoUrl: string
): Promise<{
  success: boolean;
  deploymentId?: string;
  deploymentUrl?: string;
  error?: string;
}> {
  try {
    // Get project details to retrieve the numeric repoId
    console.log('[Vercel] Getting project details for deployment...');
    const projectDetails = await getVercelProject(accessToken, projectId);

    if (projectDetails?.repoId) {
      console.log('[Vercel] Found repoId:', projectDetails.repoId, 'branch:', projectDetails.defaultBranch);

      // Create deployment using Vercel's deployment API with Git source
      // The repoId must be the numeric GitHub repository ID
      const response = await fetch('https://api.vercel.com/v13/deployments', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: projectName,
          project: projectId,
          target: 'production',
          gitSource: {
            type: 'github',
            ref: projectDetails.defaultBranch || 'main',
            repoId: projectDetails.repoId,
          },
        }),
      });

      if (response.ok) {
        const deploymentData = await response.json();
        console.log('[Vercel] Deployment created:', deploymentData.id || deploymentData.uid);
        return {
          success: true,
          deploymentId: deploymentData.id || deploymentData.uid,
          deploymentUrl: deploymentData.url,
        };
      }

      const errorText = await response.text();
      console.log('[Vercel] gitSource deployment failed:', errorText);
    } else {
      console.log('[Vercel] No linked repo found in project');
    }

    // Fallback: Try creating a deployment hook and triggering it
    console.log('[Vercel] Trying to create and trigger deploy hook...');
    const hookResponse = await fetch(
      `https://api.vercel.com/v1/projects/${projectId}/deploy-hooks`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'VIBD Auto Deploy',
          ref: 'main',
        }),
      }
    );

    if (hookResponse.ok) {
      const hookData = await hookResponse.json();
      console.log('[Vercel] Deploy hook created, triggering...');

      // Trigger the hook
      const triggerResponse = await fetch(hookData.url, {
        method: 'POST',
      });

      if (triggerResponse.ok) {
        const triggerData = await triggerResponse.json();
        return {
          success: true,
          deploymentId: triggerData.job?.id,
          deploymentUrl: `${projectName}.vercel.app`,
        };
      }
    }

    // Return error with helpful message
    return {
      success: false,
      error: 'Could not trigger deployment. The project was created - please visit Vercel dashboard to deploy.',
    };
  } catch (error) {
    console.error('[Vercel] Error triggering deployment:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to trigger deployment'
    };
  }
}

/**
 * Get deployment status and URL
 */
export async function getDeploymentStatus(
  accessToken: string,
  deploymentId: string
): Promise<{
  status: string;
  url: string;
  readyState: string;
} | null> {
  try {
    const response = await fetch(
      `https://api.vercel.com/v13/deployments/${deploymentId}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    return {
      status: data.state || data.readyState,
      url: data.url,
      readyState: data.readyState,
    };
  } catch (error) {
    console.error('[Vercel] Error getting deployment status:', error);
    return null;
  }
}

/**
 * Main function to deploy a project to Vercel
 * This is the high-level function that orchestrates the entire deployment
 */
export async function deployToVercel(
  options: VercelDeploymentOptions
): Promise<VercelDeploymentResult> {
  const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

  try {
    // 1. Get user's Vercel access token
    const accessToken = await getUserVercelToken(options.userId);
    if (!accessToken) {
      return {
        success: false,
        error: 'Vercel account not connected. Please connect your Vercel account in Settings.',
      };
    }

    // 2. Create Vercel project
    console.log('[Vercel] Creating project:', options.projectName);
    const project = await createVercelProject(
      accessToken,
      options.projectName,
      options.githubRepoUrl
    );

    if (!project.success) {
      return {
        success: false,
        error: project.error || 'Failed to create Vercel project',
      };
    }

    // 3. Set environment variables if provided
    if (options.environmentVariables && Object.keys(options.environmentVariables).length > 0) {
      console.log('[Vercel] Setting environment variables...');
      const envVarsSet = await setVercelEnvVars(
        accessToken,
        project.projectId!,
        options.environmentVariables
      );

      if (!envVarsSet) {
        console.warn('[Vercel] Warning: Failed to set some environment variables');
      }
    }

    // 4. Trigger deployment
    console.log('[Vercel] Triggering deployment...');
    const deployment = await triggerVercelDeployment(accessToken, project.projectId!, project.projectName!, options.githubRepoUrl);

    if (!deployment.success) {
      return {
        success: false,
        error: deployment.error || 'Failed to trigger deployment',
        vercelProjectId: project.projectId,
        vercelProjectName: project.projectName,
      };
    }

    // 5. Save deployment to database
    const deploymentUrl = deployment.deploymentUrl || `${project.projectName}.vercel.app`;
    const { error: dbError } = await supabase.from('vercel_deployments').insert({
      project_id: options.projectId,
      user_id: options.userId,
      vercel_project_id: project.projectId,
      vercel_project_name: project.projectName,
      vercel_deployment_id: deployment.deploymentId || null,
      vercel_deployment_url: deploymentUrl.startsWith('https://') ? deploymentUrl : `https://${deploymentUrl}`,
      status: 'building',
    });

    if (dbError) {
      console.error('[Vercel] Failed to save deployment to database:', dbError);
    }

    // 6. Return success with URLs
    const finalDeploymentUrl = deployment.deploymentUrl
      ? (deployment.deploymentUrl.startsWith('https://') ? deployment.deploymentUrl : `https://${deployment.deploymentUrl}`)
      : `https://${project.projectName}.vercel.app`;

    return {
      success: true,
      vercelProjectId: project.projectId,
      vercelProjectName: project.projectName,
      vercelDeploymentUrl: finalDeploymentUrl,
      vercelProductionUrl: `https://${project.projectName}.vercel.app`,
    };
  } catch (error) {
    console.error('[Vercel] Deployment error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred',
    };
  }
}

/**
 * Disconnect user's Vercel account
 */
export async function disconnectVercel(userId: string): Promise<boolean> {
  const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

  const { error } = await supabase
    .from('user_vercel_connections')
    .delete()
    .eq('user_id', userId);

  if (error) {
    console.error('[Vercel] Failed to disconnect:', error);
    return false;
  }

  return true;
}
