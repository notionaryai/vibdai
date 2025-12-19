#!/usr/bin/env -S deno run --allow-all

/**
 * Test Script for Architecture Agent
 * Tests: Phase 2, Step 2.1 - Architecture Agent
 */

import { ArchitectureAgent } from './supabase/functions/_shared/architecture-agent.ts'
import type { ParsedIntent } from './supabase/functions/_shared/types.ts'

console.log('🧪 Testing Architecture Agent\n')
console.log('='.repeat(60))

// Sample parsed intent - "Create a simple todo app"
const todoAppIntent: ParsedIntent = {
  appName: 'Simple Todo App',
  appType: 'productivity',
  description: 'A simple todo list application where users can add, complete, and delete tasks',
  features: [
    'Add new todos',
    'Mark todos as complete',
    'Delete todos',
    'Filter todos by status'
  ],
  needsDatabase: false,
  needsAuth: false,
  complexity: 'simple',
  estimatedPages: 1,
  suggestedComponents: ['TodoList', 'TodoItem', 'AddTodoForm']
}

console.log('\n📋 Test Input:')
console.log(`  App Name: ${todoAppIntent.appName}`)
console.log(`  App Type: ${todoAppIntent.appType}`)
console.log(`  Features: ${todoAppIntent.features.join(', ')}`)
console.log(`  Needs Auth: ${todoAppIntent.needsAuth}`)
console.log(`  Complexity: ${todoAppIntent.complexity}`)

console.log('\n🤖 Calling Architecture Agent...\n')

try {
  const agent = new ArchitectureAgent()
  const startTime = Date.now()

  const response = await agent.execute({
    taskId: 'test-001',
    agentName: 'architecture-agent',
    input: { parsedIntent: todoAppIntent }
  })

  const duration = Date.now() - startTime

  console.log('='.repeat(60))
  console.log('\n✅ Agent Response:\n')
  console.log(`  Success: ${response.success}`)
  console.log(`  Duration: ${duration}ms`)

  if (!response.success) {
    console.log(`  Error: ${response.error}`)
    Deno.exit(1)
  }

  const architecture = response.output

  console.log(`\n📐 Architecture Output:`)
  console.log(`  Project Name: ${architecture.projectName}`)
  console.log(`  Framework: ${architecture.framework}`)
  console.log(`  Styling: ${architecture.styling}`)
  console.log(`  State Management: ${architecture.stateManagement}`)
  console.log(`  Router Type: ${architecture.router.type}`)
  console.log(`  Router File: ${architecture.router.file}`)
  console.log(`  Pages Count: ${architecture.pages.length}`)
  console.log(`  Components Count: ${architecture.components.length}`)

  console.log(`\n📄 Pages:`)
  architecture.pages.forEach((page, i) => {
    console.log(`  ${i + 1}. ${page.name}`)
    console.log(`     Path: ${page.path}`)
    console.log(`     File: ${page.file}`)
    console.log(`     Component: ${page.component}`)
    if (page.requiresAuth) console.log(`     Auth Required: Yes`)
  })

  console.log(`\n🧩 Components:`)
  architecture.components.forEach((comp, i) => {
    console.log(`  ${i + 1}. ${comp}`)
  })

  console.log(`\n📊 Data Flow:`)
  console.log(`  ${architecture.dataFlow}`)

  // Validation Checks
  console.log('\n' + '='.repeat(60))
  console.log('\n✅ Validation Checks:\n')

  const checks = {
    'Has pages array': architecture.pages && architecture.pages.length > 0,
    'Has router config': architecture.router && architecture.router.type === 'react-router-dom',
    'Has components array': architecture.components && architecture.components.length > 0,
    'Framework is react-vite': architecture.framework === 'react-vite',
    'Styling is tailwindcss': architecture.styling === 'tailwindcss',
    'Pages use src/ structure': architecture.pages.every(p => p.file.startsWith('src/')),
    'Router file in src/': architecture.router.file.startsWith('src/'),
    'No Next.js references': !JSON.stringify(architecture).toLowerCase().includes('next') &&
                            !JSON.stringify(architecture).toLowerCase().includes('app/')
  }

  let allPassed = true
  for (const [check, passed] of Object.entries(checks)) {
    console.log(`  ${passed ? '✅' : '❌'} ${check}`)
    if (!passed) allPassed = false
  }

  console.log('\n' + '='.repeat(60))

  if (allPassed) {
    console.log('\n🎉 All tests PASSED!')
    console.log('\n✅ Phase 2, Step 2.1 - Architecture Agent is COMPLETE\n')
    Deno.exit(0)
  } else {
    console.log('\n❌ Some tests FAILED')
    console.log('\n⚠️  Phase 2, Step 2.1 needs fixes\n')
    Deno.exit(1)
  }

} catch (error) {
  console.error('\n❌ Test Failed:', error)
  Deno.exit(1)
}
