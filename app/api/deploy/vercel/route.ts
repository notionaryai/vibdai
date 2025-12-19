import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { deployToVercel } from '@/lib/vercel-integration';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { projectId, projectName, githubRepoUrl, environmentVariables } = body;

    // Validate required fields
    if (!projectId || !projectName || !githubRepoUrl) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required fields: projectId, projectName, or githubRepoUrl',
        },
        { status: 400 }
      );
    }

    // Create Supabase client with cookie handling
    let response = NextResponse.next();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return request.cookies.get(name)?.value;
          },
          set(name: string, value: string, options: any) {
            response.cookies.set({ name, value, ...options });
          },
          remove(name: string, options: any) {
            response.cookies.set({ name, value: '', ...options });
          },
        },
      }
    );

    // Get authenticated user
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: 'Unauthorized. Please login first.',
        },
        { status: 401 }
      );
    }

    // Deploy to Vercel
    console.log(`[Deploy API] Starting deployment for project ${projectId}`);
    const result = await deployToVercel({
      projectId,
      userId: user.id,
      projectName,
      githubRepoUrl,
      environmentVariables: environmentVariables || {},
    });

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error || 'Deployment failed',
        },
        { status: 500 }
      );
    }

    console.log(`[Deploy API] Deployment successful for project ${projectId}`);
    return NextResponse.json({
      success: true,
      vercelProjectId: result.vercelProjectId,
      vercelProjectName: result.vercelProjectName,
      deploymentUrl: result.vercelDeploymentUrl,
      productionUrl: result.vercelProductionUrl,
    });
  } catch (error) {
    console.error('[Deploy API] Unexpected error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'An unexpected error occurred',
      },
      { status: 500 }
    );
  }
}
