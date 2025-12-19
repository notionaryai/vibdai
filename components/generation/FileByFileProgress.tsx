/**
 * FileByFileProgress Component - Real-time V2 Generation Progress Display
 *
 * Shows detailed file-by-file generation progress with:
 * - Overall progress bar
 * - Current phase and message
 * - Individual file generation updates
 * - Token usage and caching statistics
 *
 * Version: 2.0.0
 * Created: November 4, 2025
 */

'use client'

import { memo } from 'react'
import { Loader2, FileCode, CheckCircle2, XCircle, Zap } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { UseFileByFileGenerationReturn } from '@/lib/hooks/useFileByFileGeneration'

interface FileByFileProgressProps {
  generation: UseFileByFileGenerationReturn
}

export const FileByFileProgress = memo(function FileByFileProgress({
  generation
}: FileByFileProgressProps) {
  const {
    isGenerating,
    progress,
    currentPhase,
    currentMessage,
    currentFile,
    filesCompleted,
    totalFiles,
    recentFiles,
    error
  } = generation

  // Phase display names
  const phaseNames: Record<string, string> = {
    parsing: 'Understanding Requirements',
    planning: 'Planning Architecture',
    schema: 'Creating Database',
    generating: 'Generating Files',
    reviewing: 'Reviewing Code',
    completing: 'Finalizing',
    completed: 'Complete',
    idle: 'Ready'
  }

  // Phase icons
  const getPhaseIcon = () => {
    if (error) {
      return <XCircle className="w-5 h-5 text-destructive" />
    }
    if (currentPhase === 'completed') {
      return <CheckCircle2 className="w-5 h-5 text-green-500" />
    }
    return <Loader2 className="w-5 h-5 animate-spin text-primary" />
  }

  if (!isGenerating && !error && progress === 0) {
    return null
  }

  return (
    <Card className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {getPhaseIcon()}
          <div>
            <h3 className="font-semibold text-lg">
              {error ? 'Generation Failed' : phaseNames[currentPhase] || 'Generating'}
            </h3>
            <p className="text-sm text-muted-foreground">
              {error || currentMessage || 'Preparing...'}
            </p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-2xl font-bold">{progress}%</div>
          {totalFiles > 0 && (
            <div className="text-sm text-muted-foreground">
              {filesCompleted} / {totalFiles} files
            </div>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <Progress value={progress} className="h-2" />
        {currentPhase === 'generating' && totalFiles > 0 && (
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Start</span>
            <span className="flex items-center gap-1">
              <FileCode className="w-3 h-3" />
              {filesCompleted} completed
            </span>
            <span>Complete</span>
          </div>
        )}
      </div>

      {/* Current File Being Generated */}
      {currentFile && currentPhase === 'generating' && (
        <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
          <Loader2 className="w-4 h-4 animate-spin text-primary flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{currentFile}</div>
            <div className="text-xs text-muted-foreground">Generating...</div>
          </div>
        </div>
      )}

      {/* Recent Files Generated */}
      {recentFiles.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">Recently Generated</h4>
            <Badge variant="secondary" className="text-xs">
              {recentFiles.filter(f => f.cached).length} cached
            </Badge>
          </div>
          <div className="space-y-1 max-h-[200px] overflow-y-auto">
            {recentFiles.map((file, idx) => (
              <div
                key={`${file.filePath}-${idx}`}
                className="flex items-center gap-2 p-2 bg-muted/50 rounded text-sm"
              >
                <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                <div className="flex-1 min-w-0 truncate">
                  <span className="font-mono text-xs">{file.filePath}</span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {file.cached && (
                    <Badge variant="outline" className="text-xs gap-1">
                      <Zap className="w-3 h-3" />
                      Cached
                    </Badge>
                  )}
                  <Badge variant="secondary" className="text-xs">
                    {file.fileType}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-medium text-destructive mb-1">Generation Failed</h4>
              <p className="text-sm text-destructive/90">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Phase Indicators */}
      {!error && (
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
          <div className="flex items-center gap-4">
            <PhaseIndicator
              label="Parse"
              active={currentPhase === 'parsing'}
              completed={progress > 5}
            />
            <PhaseIndicator
              label="Plan"
              active={currentPhase === 'planning'}
              completed={progress > 10}
            />
            <PhaseIndicator
              label="Schema"
              active={currentPhase === 'schema'}
              completed={progress > 15}
            />
            <PhaseIndicator
              label="Generate"
              active={currentPhase === 'generating'}
              completed={progress > 85}
            />
            <PhaseIndicator
              label="Review"
              active={currentPhase === 'reviewing'}
              completed={progress > 90}
            />
            <PhaseIndicator
              label="Complete"
              active={currentPhase === 'completing' || currentPhase === 'completed'}
              completed={progress === 100}
            />
          </div>
        </div>
      )}
    </Card>
  )
})

interface PhaseIndicatorProps {
  label: string
  active: boolean
  completed: boolean
}

function PhaseIndicator({ label, active, completed }: PhaseIndicatorProps) {
  return (
    <div className="flex items-center gap-1.5">
      <div
        className={`w-2 h-2 rounded-full transition-colors ${
          completed
            ? 'bg-green-500'
            : active
            ? 'bg-primary animate-pulse'
            : 'bg-muted-foreground/30'
        }`}
      />
      <span
        className={`${
          active ? 'text-foreground font-medium' : completed ? 'text-foreground' : ''
        }`}
      >
        {label}
      </span>
    </div>
  )
}
