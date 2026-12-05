import axios from 'axios';
import { toast } from 'react-toastify';

export const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'https://dentalbackend.kyleinfotech.co.in/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Helper to extract clean error message from backend error payload
export const getErrorMessage = (dataOrError) => {
    if (!dataOrError) return '';

    const data = dataOrError?.response?.data || dataOrError?.data || dataOrError;

    if (typeof data === 'string' && data.trim()) return data.trim();

    // 1. Direct message field (e.g., "Clinic subscription is EXPIRED...")
    if (data?.message && typeof data.message === 'string' && data.message.trim()) {
        return data.message.trim();
    }

    // 2. Errors array e.g. errors: [{ message: "..." }]
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
        const firstErr = data.errors[0];
        if (typeof firstErr === 'string' && firstErr.trim()) return firstErr.trim();
        if (firstErr?.message && typeof firstErr.message === 'string' && firstErr.message.trim()) {
            return firstErr.message.trim();
        }
        if (firstErr?.msg && typeof firstErr.msg === 'string' && firstErr.msg.trim()) {
            return firstErr.msg.trim();
        }
    }

    // 3. Error field
    if (data?.error && typeof data.error === 'string' && data.error.trim()) {
        return data.error.trim();
    }

    // 4. Axios error message
    if (dataOrError?.message && typeof dataOrError.message === 'string' && dataOrError.message.trim()) {
        return dataOrError.message.trim();
    }

    return '';
};

// Auto-inject JWT Authorization header from localStorage on all outgoing requests
axiosInstance.interceptors.request.use(
    (config) => {
        try {
            const rawUser = localStorage.getItem('user');
            if (rawUser) {
                const parsed = JSON.parse(rawUser);
                const token =
                    parsed?.data?.token ||
                    parsed?.token ||
                    parsed?.accessToken ||
                    parsed?.data?.accessToken;
                if (token && !config.headers.Authorization && !config.headers.authorization) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
            }
        } catch (e) {
            console.warn('[axiosInstance] Error reading token from localStorage:', e);
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor to catch and show messages whenever errors arrive
axiosInstance.interceptors.response.use(
    (response) => {
        // If HTTP 200/201 but backend response indicates failure with an error message
        if (response?.data && response.data.success === false) {
            const errorMsg = getErrorMessage(response.data);
            if (errorMsg) {
                toast.error(errorMsg, {
                    toastId: errorMsg,
                    autoClose: 6000,
                });
                if (/subscription/i.test(errorMsg) || /expired/i.test(errorMsg) || /renew/i.test(errorMsg) || /upgrade/i.test(errorMsg)) {
                    window.dispatchEvent(new CustomEvent('subscription_expired', { detail: { message: errorMsg } }));
                }
            }
            const customError = new Error(errorMsg || 'Request failed');
            customError.response = response;
            customError._toastShown = true;
            return Promise.reject(customError);
        }
        return response;
    },
    (error) => {
        const errorMsg = getErrorMessage(error);
        if (errorMsg && !error?.config?.skipGlobalToast) {
            toast.error(errorMsg, {
                toastId: errorMsg,
                autoClose: 6000,
            });
            error._toastShown = true;

            if (/subscription/i.test(errorMsg) || /expired/i.test(errorMsg) || /renew/i.test(errorMsg) || /upgrade/i.test(errorMsg)) {
                window.dispatchEvent(new CustomEvent('subscription_expired', { detail: { message: errorMsg } }));
            }
        }
        return Promise.reject(error);
    }
);
