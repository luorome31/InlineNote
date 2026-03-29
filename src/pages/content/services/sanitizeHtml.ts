/**
 * Shared HTML sanitization utility for XSS prevention.
 * This is the authoritative sanitizer used by both NoteCard and ExportPreviewModal.
 */

/**
 * Sanitize HTML string for display (e.g., NoteCard).
 * Removes script tags, event handlers, dangerous URLs, dangerous tags,
 * and strips think/cognition tags while keeping their content.
 */
export function sanitizeHtml(html: string): string {
  let sanitized = html;
  // Remove script tags
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  // Remove event handlers (onclick, onerror, etc.)
  sanitized = sanitized.replace(/\s*on\w+="[^"]*"/gi, '');
  sanitized = sanitized.replace(/\s*on\w+='[^']*'/gi, '');
  sanitized = sanitized.replace(/\s*on\w+=\{[^}]*\}/gi, '');
  // Remove javascript: and data: URLs from href/src
  sanitized = sanitized.replace(/href\s*=\s*["']javascript:[^"']*["']/gi, 'href="#"');
  sanitized = sanitized.replace(/src\s*=\s*["']javascript:[^"']*["']/gi, 'src=""');
  sanitized = sanitized.replace(/href\s*=\s*["']data:[^"']*["']/gi, 'href="#"');
  sanitized = sanitized.replace(/src\s*=\s*["']data:[^"']*["']/gi, 'src=""');
  // Remove dangerous tags (iframe, svg, object, embed, form)
  sanitized = sanitized.replace(/<iframe[^>]*>[\s\S]*?<\/iframe>/gi, '');
  sanitized = sanitized.replace(/<svg[^>]*>[\s\S]*?<\/svg>/gi, '');
  sanitized = sanitized.replace(/<object[^>]*>[\s\S]*?<\/object>/gi, '');
  sanitized = sanitized.replace(/<embed[^>]*>/gi, '');
  sanitized = sanitized.replace(/<form[^>]*>[\s\S]*?<\/form>/gi, '');
  // Remove style-based attacks (expression, binding, etc.)
  sanitized = sanitized.replace(/expression\s*\([^)]*\)/gi, '');
  sanitized = sanitized.replace(/binding\s*:/gi, 'noop:');
  sanitized = sanitized.replace(/url\s*\(['"]javascript:[^'"]*['"]\)/gi, '');
  // Remove think/cognition tags but keep their content
  sanitized = sanitized.replace(/<think[^>]*>([\s\S]*?)<\/think>/gi, '$1');
  sanitized = sanitized.replace(/<cognition[^>]*>([\s\S]*?)<\/cognition>/gi, '$1');
  return sanitized;
}

/**
 * Sanitize HTML string for markdown export.
 * Same as sanitizeHtml but preserves think/cognition tags for full markdown fidelity.
 */
export function sanitizeHtmlForExport(html: string): string {
  let sanitized = html;
  // Remove script tags
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  // Remove event handlers (onclick, onerror, etc.)
  sanitized = sanitized.replace(/\s*on\w+="[^"]*"/gi, '');
  sanitized = sanitized.replace(/\s*on\w+='[^']*'/gi, '');
  sanitized = sanitized.replace(/\s*on\w+=\{[^}]*\}/gi, '');
  // Remove javascript: and data: URLs from href/src
  sanitized = sanitized.replace(/href\s*=\s*["']javascript:[^"']*["']/gi, 'href="#"');
  sanitized = sanitized.replace(/src\s*=\s*["']javascript:[^"']*["']/gi, 'src=""');
  sanitized = sanitized.replace(/href\s*=\s*["']data:[^"']*["']/gi, 'href="#"');
  sanitized = sanitized.replace(/src\s*=\s*["']data:[^"']*["']/gi, 'src=""');
  // Remove dangerous tags (iframe, svg, object, embed, form)
  sanitized = sanitized.replace(/<iframe[^>]*>[\s\S]*?<\/iframe>/gi, '');
  sanitized = sanitized.replace(/<svg[^>]*>[\s\S]*?<\/svg>/gi, '');
  sanitized = sanitized.replace(/<object[^>]*>[\s\S]*?<\/object>/gi, '');
  sanitized = sanitized.replace(/<embed[^>]*>/gi, '');
  sanitized = sanitized.replace(/<form[^>]*>[\s\S]*?<\/form>/gi, '');
  // Remove style-based attacks (expression, binding, etc.)
  sanitized = sanitized.replace(/expression\s*\([^)]*\)/gi, '');
  sanitized = sanitized.replace(/binding\s*:/gi, 'noop:');
  sanitized = sanitized.replace(/url\s*\(['"]javascript:[^'"]*['"]\)/gi, '');
  // NOTE: think/cognition tags are preserved for full markdown export fidelity
  return sanitized;
}
