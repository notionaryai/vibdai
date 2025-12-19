/**
 * Error Detection Script for WebContainer Preview
 *
 * This script is injected into the generated app's index.html to detect
 * runtime errors and unhandled promise rejections. It posts messages back
 * to the parent window (VIBD platform) for display in the error banner.
 *
 * Based on Lovable.dev's error detection approach.
 */

export const ERROR_DETECTION_SCRIPT = `
<script>
(function() {
  // Track if we've already sent this error to prevent duplicates
  const sentErrors = new Set();

  function sendErrorToParent(type, error) {
    const errorKey = error.message + (error.stack || '');

    // Prevent duplicate error reports
    if (sentErrors.has(errorKey)) {
      return;
    }
    sentErrors.add(errorKey);

    // Extract file location from stack trace
    let file, line, column;
    if (error.stack) {
      const stackMatch = error.stack.match(/at\\s+(?:.*\\s+)?\\(?(.+?):(\\d+):(\\d+)\\)?/);
      if (stackMatch) {
        file = stackMatch[1];
        line = parseInt(stackMatch[2], 10);
        column = parseInt(stackMatch[3], 10);
      }
    }

    // Post message to parent window
    window.parent.postMessage({
      type: type,
      error: {
        message: error.message || String(error),
        stack: error.stack || '',
        file: file,
        line: line,
        column: column,
      }
    }, '*');
  }

  // Catch runtime errors (syntax errors, undefined variables, module errors, etc.)
  window.addEventListener('error', function(event) {
    console.error('[VIBD Error Detection] Runtime error caught:', event);
    console.error('[VIBD Error Detection] Error object:', event.error);
    console.error('[VIBD Error Detection] Message:', event.message);

    // Send error to parent
    const errorData = {
      message: event.message || (event.error?.message) || 'Unknown error',
      stack: event.error?.stack || '',
      file: event.filename || undefined,
      line: event.lineno || undefined,
      column: event.colno || undefined,
    };

    console.log('[VIBD Error Detection] Sending error to parent:', errorData);
    sendErrorToParent('RUNTIME_ERROR', errorData);
  });

  // Catch unhandled promise rejections
  window.addEventListener('unhandledrejection', function(event) {
    console.error('[VIBD Error Detection] Unhandled promise rejection:', event.reason);
    sendErrorToParent('PROMISE_REJECTION', {
      message: event.reason?.message || String(event.reason),
      stack: event.reason?.stack || '',
    });
  });

  console.log('[VIBD] Error detection script loaded');
})();
</script>
`

/**
 * Inject error detection script into index.html
 * Inserts the script right before the closing </head> tag
 */
export function injectErrorDetection(indexHtml: string): string {
  // Check if error detection script is already injected
  if (indexHtml.includes('[VIBD] Error detection script')) {
    return indexHtml
  }

  // Inject before closing </head> tag (or before <body> if no </head>)
  if (indexHtml.includes('</head>')) {
    return indexHtml.replace('</head>', `${ERROR_DETECTION_SCRIPT}\n  </head>`)
  } else if (indexHtml.includes('<body')) {
    return indexHtml.replace('<body', `${ERROR_DETECTION_SCRIPT}\n  <body`)
  }

  // Fallback: append to end of HTML
  return indexHtml + ERROR_DETECTION_SCRIPT
}
