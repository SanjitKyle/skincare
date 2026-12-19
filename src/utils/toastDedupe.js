import { toast } from 'react-toastify';

/**
 * Global Toast Deduplication Patch
 * Prevents identical toast notifications from rendering multiple times simultaneously.
 */
const toastMethods = ['error', 'success', 'info', 'warn', 'warning'];

toastMethods.forEach((method) => {
  const originalMethod = toast[method];
  if (typeof originalMethod !== 'function') return;

  toast[method] = (content, options = {}) => {
    // Determine string message
    const messageStr = typeof content === 'string'
      ? content.trim()
      : (content?.message || String(content || ''));

    const canonicalId = messageStr ? `toast_${messageStr}` : undefined;
    const explicitId = options?.toastId;
    const targetId = explicitId || canonicalId;

    // Check if any toast with targetId, canonicalId, or messageStr is already active
    if (
      (targetId && toast.isActive(targetId)) ||
      (canonicalId && toast.isActive(canonicalId)) ||
      (messageStr && toast.isActive(messageStr))
    ) {
      return targetId;
    }

    return originalMethod(content, {
      ...options,
      toastId: targetId,
    });
  };
});

export default toast;
