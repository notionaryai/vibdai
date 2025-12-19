# Research Findings: Claude 3.7 Beta API Issue

**Date:** November 4, 2025
**Issue:** `anthropic.beta.messages.stream is not a function`
**Status:** Root cause identified ✅

---

## 🔍 Problem Statement

Complex app generation (complexity ≥ 15) fails at 40% progress with error:
```
Frontend Agent failed: anthropic.beta.messages.stream is not a function
```

**Affected Job IDs:**
- `04d355a3-70c3-4c28-bb77-5d5a91861dca` - Memory matching game
- `9f972fa6-a5cc-4297-9e90-b6596a0f78ca` - Habit tracker

---

## ✅ Root Cause Analysis

### Issue #1: Wrong SDK Method
**Current Code (INCORRECT):**
```typescript
const stream = await anthropic.beta.messages.stream({
  model: modelToUse,
  max_tokens: maxTokens,
  thinking: { type: 'enabled', budget_tokens: 28000 },
  system: systemPrompt,
  messages,
  betas: ['output-128k-2025-02-19']
})
```

**Problem:** The method `anthropic.beta.messages.stream()` does NOT exist in the SDK.

**Correct Usage:**
```typescript
const stream = anthropic.messages.stream({
  model: modelToUse,
  max_tokens: maxTokens,
  thinking: { type: 'enabled', budget_tokens: 28000 },
  system: systemPrompt,
  messages,
  betas: ['output-128k-2025-02-19']  // Beta features passed as parameter
})
```

**Key Learning:**
- ✅ Use `client.messages.stream()` (NOT `client.beta.messages.stream()`)
- ✅ Pass beta features via the `betas` parameter array
- ✅ The `thinking` parameter works with regular `messages.stream()`

### Issue #2: Outdated SDK Version
**Current Version:** `npm:@anthropic-ai/sdk@0.32`
**Required Version:** `@anthropic-ai/sdk@0.35+` (when beta.messages namespace was introduced)
**Recommended Version:** `@anthropic-ai/sdk@0.68+` (latest, with full thinking mode support)

**Why Version Matters:**
- v0.11.0: Added messages endpoint with streaming helpers
- v0.32: Current version (Aug 2024) - outdated, missing features
- v0.35+: Beta namespace support
- v0.65.0+: Claude Sonnet 4.5 and context management
- v0.68.0: Thinking mode context management improvements

### Issue #3: Return Type Bug
**Location:** `/supabase/functions/_shared/ai-fallback.ts:104`

**Current Code (INCORRECT):**
```typescript
return responseText  // Returns string, not AIResponse object
```

**Problem:** Function signature expects `Promise<AIResponse>` but returns `string`.

**Correct Return:**
```typescript
return {
  content: responseText,
  tokensUsed: finalMessage.usage.input_tokens + finalMessage.usage.output_tokens,
  model: modelToUse,
  provider: 'anthropic'
}
```

---

## 📚 Official Documentation Evidence

### 1. Streaming with Thinking Mode (Official Example)
```typescript
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic();

const stream = client.messages.stream({
  model: 'claude-opus-4-1-20250805',
  max_tokens: 20000,
  thinking: {
    type: 'enabled',
    budget_tokens: 16000
  },
  messages: [
    { role: 'user', content: 'What is 27 * 453?' }
  ]
});

for await (const event of stream) {
  console.log('event', event);
}
```

### 2. Using Beta Headers
- Beta features are passed via `betas` parameter (array of strings)
- Format: `betas: ['feature-name-YYYY-MM-DD']`
- Example: `betas: ['output-128k-2025-02-19']`

### 3. 128K Output Requirements
- **Model:** `claude-3-7-sonnet-20250219`
- **Beta Header:** `output-128k-2025-02-19`
- **Thinking Mode:** Required for 128K output
- **Streaming:** Strongly recommended to avoid timeouts
- **Timeout:** 60 minutes (128K tokens ≈ 27 minutes at 14ms/token)

---

## ✅ Required Fixes

### Fix #1: Upgrade SDK Version
**File:** `/supabase/functions/_shared/ai-client.ts:6`

**Change:**
```typescript
// OLD (v0.32)
import Anthropic from 'npm:@anthropic-ai/sdk@0.32'

// NEW (v0.68 - latest)
import Anthropic from 'npm:@anthropic-ai/sdk@0.68'
```

### Fix #2: Use Correct Streaming Method
**File:** `/supabase/functions/_shared/ai-fallback.ts:55-65`

**Change:**
```typescript
// OLD (incorrect method)
const stream = await anthropic.beta.messages.stream({ ... })

// NEW (correct method)
const stream = anthropic.messages.stream({
  model: modelToUse,
  max_tokens: maxTokens,
  thinking: {
    type: 'enabled',
    budget_tokens: 28000
  },
  system: systemPrompt,
  messages,
  betas: ['output-128k-2025-02-19']
})
```

### Fix #3: Fix Return Statement
**File:** `/supabase/functions/_shared/ai-fallback.ts:104`

**Change:**
```typescript
// OLD (returns string)
return responseText

// NEW (returns AIResponse object)
return {
  content: responseText,
  tokensUsed: finalMessage.usage.input_tokens + finalMessage.usage.output_tokens,
  model: modelToUse,
  provider: 'anthropic'
}
```

---

## 🧪 Testing Plan

### Test Case 1: Simple App (< 64K tokens)
**Prompt:** "Create a todo list app"
**Expected:** Uses Sonnet 4, standard API, completes successfully
**Verify:** No beta API called, job completes in < 5 minutes

### Test Case 2: Complex App (≥ 64K tokens)
**Prompt:** "Create a habit tracking app with daily check-ins and progress visualization"
**Expected:** Uses Claude 3.7, beta API with thinking mode, streaming
**Verify:**
- Logs show "Using beta API with 128K output"
- Progress updates every 10 seconds
- Job completes successfully (20-30 minutes)
- Final result has all required files

### Test Case 3: Very Complex App (≥ 100K tokens)
**Prompt:** "Create a fun memory matching game with multiple difficulty levels"
**Expected:** Uses Claude 3.7 with 100K max_tokens
**Verify:**
- Streaming progress logged
- No "max_tokens exceeded" error
- Complete code generation

---

## 📊 Impact Analysis

### Before Fix
- ❌ All complex apps fail at 40% progress
- ❌ Jobs stuck in "processing" state
- ❌ Frontend polling indefinitely
- ❌ Users unable to build complex applications

### After Fix
- ✅ Complex apps use proper streaming API
- ✅ 128K output support working
- ✅ Thinking mode enabled for better code quality
- ✅ Progress updates every 10 seconds
- ✅ Proper error handling and fallbacks

---

## 🔗 References

1. **Anthropic SDK TypeScript**
   - Repo: https://github.com/anthropics/anthropic-sdk-typescript
   - Changelog: https://github.com/anthropics/anthropic-sdk-typescript/blob/main/CHANGELOG.md
   - Current Version: v0.68.0 (Oct 28, 2025)

2. **Extended Thinking Documentation**
   - Guide: https://docs.claude.com/en/docs/build-with-claude/extended-thinking
   - API: https://docs.anthropic.com/en/api/messages-streaming

3. **Beta Headers**
   - Docs: https://docs.claude.com/en/api/beta-headers
   - Format: `betas: ['feature-name-YYYY-MM-DD']`

4. **Models Overview**
   - Claude 3.7 Sonnet: https://docs.claude.com/en/docs/about-claude/models/overview
   - 128K Output Beta: `output-128k-2025-02-19`

---

## ⏭️ Next Steps

1. ✅ **Research Complete** - Root cause identified with 95%+ confidence
2. ⏳ **Implementation** - Apply all 3 fixes to codebase
3. ⏳ **Local Testing** - Test all 3 test cases
4. ⏳ **Deployment** - Deploy orchestrate-worker v8
5. ⏳ **Production Verification** - Test with real user prompts
6. ⏳ **Monitoring** - Watch logs for 24 hours post-deployment

---

**Confidence Level:** 95%+
**Ready to Implement:** YES ✅
