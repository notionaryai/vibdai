/**
 * Strip indentation from template literals
 * Removes leading whitespace while preserving relative indentation
 */
export function stripIndents(strings: TemplateStringsArray, ...values: any[]): string {
  // Combine template strings and values
  let result = strings[0]
  for (let i = 0; i < values.length; i++) {
    result += String(values[i]) + strings[i + 1]
  }

  // Split into lines
  const lines = result.split('\n')

  // Find minimum indentation (ignore empty lines)
  let minIndent = Infinity
  for (const line of lines) {
    if (line.trim().length === 0) continue
    const indent = line.match(/^(\s*)/)?.[1].length ?? 0
    minIndent = Math.min(minIndent, indent)
  }

  // Remove minimum indentation from all lines
  if (minIndent !== Infinity && minIndent > 0) {
    return lines
      .map(line => line.slice(minIndent))
      .join('\n')
      .trim()
  }

  return result.trim()
}
