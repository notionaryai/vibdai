/**
 * Feature Flags System
 *
 * Controls feature rollout for the VIBD AI platform.
 *
 * Version: 3.0.0 (V3 Generation System)
 * Updated: November 8, 2025
 */

export interface FeatureFlags {
  // Other feature flags
  ENABLE_GITHUB_EXPORT: boolean
  ENABLE_TEAM_FEATURES: boolean
}

/**
 * Get feature flags for a user
 * @param userId - User ID (optional, for future per-user features)
 * @returns FeatureFlags object
 */
export function getFeatureFlags(userId?: string): FeatureFlags {
  const flags: FeatureFlags = {
    ENABLE_GITHUB_EXPORT: process.env.NEXT_PUBLIC_ENABLE_GITHUB_EXPORT === 'true',
    ENABLE_TEAM_FEATURES: process.env.NEXT_PUBLIC_ENABLE_TEAM_FEATURES === 'true'
  }

  return flags
}

/**
 * Log feature flag state (useful for debugging)
 */
export function logFeatureFlags(userId?: string): void {
  const flags = getFeatureFlags(userId)
  console.log('[Feature Flags]', {
    userId: userId?.substring(0, 8) || 'none',
    flags
  })
}

/**
 * Feature flag configuration for development
 * Add these to your .env.local file
 */
export const FEATURE_FLAG_ENV_VARS = `
# Feature Flags Configuration

# Enable GitHub export functionality
NEXT_PUBLIC_ENABLE_GITHUB_EXPORT=true

# Enable team collaboration features
NEXT_PUBLIC_ENABLE_TEAM_FEATURES=false
`
