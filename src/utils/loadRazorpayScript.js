/**
 * Dynamically loads the Razorpay checkout.js script asynchronously.
 * Prevents duplicate script tags and returns a Promise.
 */
export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    // If Razorpay is already available on window, resolve immediately
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }

    const scriptId = 'razorpay-checkout-script';
    const existingScript = document.getElementById(scriptId);

    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(true));
      existingScript.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.id = scriptId;
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;

    script.onload = () => {
      resolve(true);
    };

    script.onerror = () => {
      console.error('Failed to load Razorpay SDK');
      resolve(false);
    };

    document.body.appendChild(script);
  });
};
