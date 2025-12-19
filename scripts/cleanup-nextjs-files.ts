/**
 * Cleanup Script: Delete old Next.js files from database
 * Run this once to clean up legacy Next.js files after Vite migration
 *
 * Usage:
 *   npx tsx scripts/cleanup-nextjs-files.ts
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321'
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'

async function cleanupNextJsFiles() {
  console.log('🧹 Starting Next.js files cleanup...')
  console.log(`📡 Connecting to Supabase: ${supabaseUrl}`)

  const supabase = createClient(supabaseUrl, supabaseKey)

  try {
    // Step 1: Get all files
    console.log('\n📊 Fetching all project files from database...')
    const { data: allFiles, error: fetchError } = await supabase
      .from('project_files' as any)
      .select('id, project_id, file_path')

    if (fetchError) {
      console.error('❌ Failed to fetch files:', fetchError)
      return
    }

    console.log(`✅ Found ${allFiles?.length || 0} total files in database`)

    // Step 2: Identify Next.js files
    const nextJsPatterns = [
      'next.config',
      'app/',
      '.next/',
      'pages/_app',
      'pages/_document',
    ]

    const nextJsFiles = allFiles?.filter((file: any) =>
      nextJsPatterns.some(pattern => file.file_path.includes(pattern))
    ) || []

    console.log(`\n🔍 Found ${nextJsFiles.length} Next.js files to delete:`)
    nextJsFiles.forEach((file: any) => {
      console.log(`   - ${file.file_path} (project: ${file.project_id})`)
    })

    if (nextJsFiles.length === 0) {
      console.log('\n✅ No Next.js files found. Database is clean!')
      return
    }

    // Step 3: Delete Next.js files
    console.log('\n🗑️  Deleting Next.js files...')
    const fileIds = nextJsFiles.map((f: any) => f.id)

    const { error: deleteError } = await supabase
      .from('project_files' as any)
      .delete()
      .in('id', fileIds)

    if (deleteError) {
      console.error('❌ Failed to delete files:', deleteError)
      return
    }

    console.log(`✅ Deleted ${nextJsFiles.length} Next.js files successfully!`)

    // Step 4: Verify deletion
    console.log('\n🔍 Verifying deletion...')
    const { data: remainingFiles, error: verifyError } = await supabase
      .from('project_files' as any)
      .select('file_path')
      .in('id', fileIds)

    if (verifyError) {
      console.error('❌ Verification failed:', verifyError)
      return
    }

    if (remainingFiles && remainingFiles.length > 0) {
      console.error(`❌ Deletion incomplete. ${remainingFiles.length} files still exist`)
    } else {
      console.log('✅ Verification passed - all Next.js files removed')
    }

    // Step 5: Summary
    const { count: remainingCount } = await supabase
      .from('project_files' as any)
      .select('*', { count: 'exact', head: true })

    console.log('\n📊 Cleanup Summary:')
    console.log(`   - Files before: ${allFiles?.length || 0}`)
    console.log(`   - Files deleted: ${nextJsFiles.length}`)
    console.log(`   - Files remaining: ${remainingCount || 0}`)
    console.log('\n🎉 Cleanup complete!')

  } catch (error) {
    console.error('❌ Cleanup failed:', error)
    process.exit(1)
  }
}

// Run cleanup
cleanupNextJsFiles()
  .then(() => {
    console.log('\n✅ Script finished successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Script failed:', error)
    process.exit(1)
  })
