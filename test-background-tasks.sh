#!/bin/bash

# Test Background Tasks Flow
# This script tests the complete flow:
# 1. Call orchestrate-app (gets job ID immediately)
# 2. Poll check-build-status until completion
# 3. Verify final result

set -e

echo "🧪 Testing Background Tasks Architecture"
echo "========================================"
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Configuration
SUPABASE_URL="http://127.0.0.1:54321"
ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0"

# Create results directory
mkdir -p results/background-test

echo "📋 Step 1: Creating build job..."
echo "================================"

# Call orchestrate-app with the goal-setting app request
RESPONSE=$(curl -s -X POST "${SUPABASE_URL}/functions/v1/orchestrate-app" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ANON_KEY}" \
  -d @/tmp/orchestrate-req.json)

echo "$RESPONSE" > results/background-test/job-created.json
echo "$RESPONSE" | jq '.'

# Extract job ID
JOB_ID=$(echo "$RESPONSE" | jq -r '.jobId')

if [ "$JOB_ID" == "null" ] || [ -z "$JOB_ID" ]; then
  echo -e "${RED}❌ Failed to create job${NC}"
  echo "$RESPONSE"
  exit 1
fi

echo -e "${GREEN}✅ Job created successfully!${NC}"
echo "Job ID: $JOB_ID"
echo ""

echo "📊 Step 2: Polling for job completion..."
echo "========================================"

MAX_POLLS=120  # Poll for up to 10 minutes (120 * 5s = 600s)
POLL_INTERVAL=5
POLL_COUNT=0

while [ $POLL_COUNT -lt $MAX_POLLS ]; do
  POLL_COUNT=$((POLL_COUNT + 1))

  # Check job status
  STATUS_RESPONSE=$(curl -s -X GET "${SUPABASE_URL}/functions/v1/check-build-status?jobId=${JOB_ID}" \
    -H "Authorization: Bearer ${ANON_KEY}")

  echo "$STATUS_RESPONSE" > results/background-test/status-poll-${POLL_COUNT}.json

  STATUS=$(echo "$STATUS_RESPONSE" | jq -r '.status')
  PROGRESS=$(echo "$STATUS_RESPONSE" | jq -r '.progress')
  CURRENT_STEP=$(echo "$STATUS_RESPONSE" | jq -r '.currentStep')

  TIMESTAMP=$(date '+%H:%M:%S')
  echo -e "${YELLOW}[${TIMESTAMP}]${NC} Poll #${POLL_COUNT}: Status=${STATUS}, Progress=${PROGRESS}%, Step=${CURRENT_STEP}"

  # Check if completed or failed
  if [ "$STATUS" == "completed" ]; then
    echo ""
    echo -e "${GREEN}✅ Job completed successfully!${NC}"
    echo "$STATUS_RESPONSE" | jq '.' > results/background-test/final-result.json

    # Extract and display metadata
    echo ""
    echo "📈 Job Summary:"
    echo "==============="
    echo "$STATUS_RESPONSE" | jq '{
      jobId,
      status,
      progress,
      createdAt,
      startedAt,
      completedAt,
      result: {
        appName: .result.appName,
        appType: .result.appType,
        totalFiles: (.result.files | length),
        metadata: .result.metadata
      }
    }'

    # Calculate duration
    CREATED=$(echo "$STATUS_RESPONSE" | jq -r '.createdAt')
    COMPLETED=$(echo "$STATUS_RESPONSE" | jq -r '.completedAt')

    if [ "$CREATED" != "null" ] && [ "$COMPLETED" != "null" ]; then
      CREATED_TS=$(date -j -f "%Y-%m-%dT%H:%M:%S" "${CREATED:0:19}" +%s 2>/dev/null || echo "0")
      COMPLETED_TS=$(date -j -f "%Y-%m-%dT%H:%M:%S" "${COMPLETED:0:19}" +%s 2>/dev/null || echo "0")

      if [ "$CREATED_TS" != "0" ] && [ "$COMPLETED_TS" != "0" ]; then
        DURATION=$((COMPLETED_TS - CREATED_TS))
        echo ""
        echo "⏱️  Total Duration: ${DURATION} seconds"

        if [ $DURATION -lt 150 ]; then
          echo -e "${RED}⚠️  Warning: Duration < 150s (may not have needed background tasks)${NC}"
        else
          echo -e "${GREEN}✅ Success: Duration > 150s (background tasks solved timeout!)${NC}"
        fi
      fi
    fi

    exit 0
  elif [ "$STATUS" == "failed" ]; then
    echo ""
    echo -e "${RED}❌ Job failed!${NC}"
    echo "$STATUS_RESPONSE" | jq '.'
    ERROR=$(echo "$STATUS_RESPONSE" | jq -r '.error')
    echo ""
    echo "Error message: $ERROR"
    exit 1
  fi

  # Wait before next poll
  sleep $POLL_INTERVAL
done

echo ""
echo -e "${RED}❌ Timeout: Job did not complete within ${MAX_POLLS} polls ($(($MAX_POLLS * $POLL_INTERVAL))s)${NC}"
echo "Last status: $STATUS"
echo "Last progress: $PROGRESS%"
exit 1
