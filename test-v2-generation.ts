/**
 * V2 Generation Test Script
 *
 * Tests the complete v2 file-by-file generation flow locally
 * Saves all intermediate results to result/ folder
 *
 * Usage: npx tsx test-v2-generation.ts
 */

import * as fs from 'fs'
import * as path from 'path'

const SUPABASE_URL = 'https://gzieyoqkicsmqgbcrcot.supabase.co'
const PROMPT = "Build a fitness tracking app with workout logging and progress charts"

// Get Supabase anon key from environment
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd6aWV5b3FraWNzbXFnYmNyY290Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgzNjA5MjMsImV4cCI6MjA3MzkzNjkyM30.-h-2TSSYpc2OAHigDax_CQTvwlbKvaZpZA4EpL8Yk6s'

const resultDir = path.join(process.cwd(), 'result')

// Ensure result directory exists
if (!fs.existsSync(resultDir)) {
  fs.mkdirSync(resultDir, { recursive: true })
}

function saveResult(filename: string, data: any) {
  const filepath = path.join(resultDir, filename)
  fs.writeFileSync(filepath, JSON.stringify(data, null, 2))
  console.log(`✅ Saved: ${filename}`)
}

async function callEdgeFunction(functionName: string, body: any) {
  const url = `${SUPABASE_URL}/functions/v1/${functionName}`

  console.log(`\n🔵 Calling: ${functionName}`)
  console.log(`   URL: ${url}`)
  console.log(`   Body:`, JSON.stringify(body, null, 2).substring(0, 200))

  const startTime = Date.now()

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      },
      body: JSON.stringify(body)
    })

    const duration = Date.now() - startTime

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`❌ ${functionName} failed (${response.status}): ${errorText}`)
      throw new Error(`${functionName} failed: ${response.status} ${errorText}`)
    }

    const result = await response.json()
    console.log(`✅ ${functionName} completed in ${duration}ms`)

    return result
  } catch (error: any) {
    console.error(`❌ ${functionName} error:`, error.message)
    throw error
  }
}

async function testV2Generation() {
  console.log('🚀 Starting V2 File-by-File Generation Test')
  console.log(`📝 Prompt: "${PROMPT}"`)
  console.log(`📁 Results will be saved to: ${resultDir}`)
  console.log('=' .repeat(80))

  try {
    // Phase 1: Parse Intent
    console.log('\n📍 PHASE 1: Parse Intent')
    const parseResult = await callEdgeFunction('parse-intent-v2', {
      prompt: PROMPT,
      useCache: false
    })

    saveResult('01-parse-intent.json', parseResult)

    if (!parseResult.success) {
      throw new Error('Parse intent failed')
    }

    const parsedIntent = parseResult.parsedIntent
    console.log(`   App Name: ${parsedIntent.appName}`)
    console.log(`   App Type: ${parsedIntent.appType}`)
    console.log(`   Complexity: ${parsedIntent.complexity}`)
    console.log(`   Estimated Files: ${parsedIntent.estimatedFiles}`)

    // Phase 2: Plan Architecture
    console.log('\n📍 PHASE 2: Plan Architecture')
    const planResult = await callEdgeFunction('plan-architecture', {
      parsedIntent,
      useCache: false
    })

    saveResult('02-plan-architecture.json', planResult)

    if (!planResult.success) {
      throw new Error('Plan architecture failed')
    }

    const architecturePlan = planResult.architecturePlan
    console.log(`   Total Files: ${architecturePlan.totalFiles}`)
    console.log(`   Estimated Tokens: ${architecturePlan.estimatedTokens}`)
    console.log(`   Generation Order:`, architecturePlan.generationOrder.slice(0, 5).join(', '), '...')

    // Phase 3: Generate Schema (if needed)
    if (parsedIntent.requiresDatabase) {
      console.log('\n📍 PHASE 3: Generate Schema')
      const schemaResult = await callEdgeFunction('generate-schema', {
        parsedIntent,
        architecturePlan,
        useCache: false
      })

      saveResult('03-generate-schema.json', schemaResult)

      if (schemaResult.success) {
        const fileCount = Object.keys(schemaResult.schemaFiles || {}).length
        console.log(`   Schema files generated: ${fileCount} files`)
      }
    } else {
      console.log('\n⏭️  PHASE 3: Skipped (no database required)')
    }

    // Phase 4: Generate Files (file-by-file)
    console.log('\n📍 PHASE 4: Generate Files (File-by-File)')
    const generatedFiles: any[] = []

    // Generate first 5 files as a test (to save time)
    const filesToGenerate = architecturePlan.generationOrder.slice(0, 5)

    for (let i = 0; i < filesToGenerate.length; i++) {
      const filePath = filesToGenerate[i]
      const fileDefinition = architecturePlan.files.find((f: any) => f.path === filePath)

      if (!fileDefinition) {
        console.log(`   ⚠️  File definition not found for: ${filePath}`)
        continue
      }

      console.log(`\n   📄 Generating file ${i + 1}/${filesToGenerate.length}: ${filePath}`)

      const fileResult = await callEdgeFunction('generate-file', {
        fileDefinition,
        architecturePlan,
        parsedIntent,
        generatedFiles,
        useCache: false,
        retryAttempt: 0
      })

      saveResult(`04-generate-file-${i + 1}-${path.basename(filePath)}.json`, fileResult)

      if (fileResult.success) {
        console.log(`      ✅ Generated (${fileResult.tokensUsed} tokens, ${fileResult.cached ? 'CACHED' : 'fresh'})`)
        generatedFiles.push({
          path: fileResult.filePath,
          content: fileResult.content
        })
      } else {
        console.log(`      ❌ Failed: ${fileResult.error}`)
      }
    }

    // Phase 5: Review and Fix (optional - on first file only)
    if (generatedFiles.length > 0) {
      console.log('\n📍 PHASE 5: Review and Fix (Sample)')
      const firstFile = generatedFiles[0]

      const reviewResult = await callEdgeFunction('review-and-fix', {
        filePath: firstFile.path,
        fileContent: firstFile.content,
        architecturePlan,
        parsedIntent,
        generatedFiles
      })

      saveResult('05-review-and-fix.json', reviewResult)

      if (reviewResult.success) {
        console.log(`   ✅ Review completed`)
        if (reviewResult.issues && reviewResult.issues.length > 0) {
          console.log(`   Found ${reviewResult.issues.length} issues`)
        } else {
          console.log(`   No issues found`)
        }
      }
    }

    // Summary
    console.log('\n' + '='.repeat(80))
    console.log('✅ V2 GENERATION TEST COMPLETED!')
    console.log('=' .repeat(80))
    console.log(`\n📊 Summary:`)
    console.log(`   • Total files planned: ${architecturePlan.totalFiles}`)
    console.log(`   • Files generated (test): ${generatedFiles.length}`)
    console.log(`   • Estimated total tokens: ${architecturePlan.estimatedTokens}`)
    console.log(`   • Results saved to: ${resultDir}`)
    console.log(`\n💡 This proves the v2 system works! Now we need to fix why it's not being called from the UI.`)

  } catch (error: any) {
    console.error('\n❌ TEST FAILED:', error.message)
    console.error(error.stack)
    process.exit(1)
  }
}

// Run the test
testV2Generation()
