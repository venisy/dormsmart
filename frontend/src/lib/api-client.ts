/**
 * API Client - Centralized API communication with token management
 * Handles all backend API calls with proper authentication and error handling
 */

import { log, debug, error } from './logger';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  message?: string;
  status?: number;
}

interface ApiErrorResponse {
  error: string;
  message?: string;
  status: number;
}

class ApiClient {
  private baseUrl: string;
  private timeout: number = 30000; // 30 seconds
  private maxRetries: number = 3;
  private retryDelay: number = 1000; // 1 second

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
    debug('[API Client] Initialized with base URL:', this.baseUrl);
  }

  /**
   * Get authentication token from localStorage
   */
  private getToken(): string | null {
    try {
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('token');
        if (!token) {
          debug('[API Client] No token found in localStorage');
          return null;
        }
        debug('[API Client] Token retrieved from localStorage');
        return token;
      }
    } catch (e) {
      error('[API Client] Error getting token:', e);
    }
    return null;
  }

  /**
   * Build request headers with authentication
   */
  private buildHeaders(customHeaders?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...customHeaders
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
      debug('[API Client] Authorization header added');
    }

    return headers;
  }

  /**
   * Create abort controller with timeout
   */
  private createAbortController(): AbortController {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeout);
    
    // Store timeout ID for cleanup
    (controller as any).timeoutId = timeout;
    
    return controller;
  }

  /**
   * Clean up timeout
   */
  private cleanupTimeout(controller: AbortController): void {
    const timeoutId = (controller as any).timeoutId;
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Wait before retrying
   */
  private async wait(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Check if error is retryable
   */
  private isRetryableError(error: any, status: number): boolean {
    // Retry on network errors, timeouts, and server errors
    if (error.name === 'AbortError') return true;
    if (status === 0) return true; // Network error
    if (status >= 500) return true; // Server error
    if (status === 408) return true; // Request Timeout
    if (status === 429) return true; // Too Many Requests
    return false;
  }

  /**
   * Make HTTP request with retry logic
   */
  async request<T = any>(
    endpoint: string,
    options: RequestInit & { body?: any } = {},
    retryCount: number = 0
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
    const method = options.method || 'GET';

    debug(`[API Client] ${method} ${url} (attempt ${retryCount + 1})`);

    const controller = this.createAbortController();

    try {
      const requestOptions: RequestInit = {
        method,
        headers: this.buildHeaders(options.headers as Record<string, string>),
        signal: controller.signal,
        ...options
      };

      // Add body if provided
      if (options.body) {
        requestOptions.body = typeof options.body === 'string' 
          ? options.body 
          : JSON.stringify(options.body);
        debug('[API Client] Request body included');
      }

      const response = await fetch(url, requestOptions);
      this.cleanupTimeout(controller);

      // Parse response
      let responseData: any;
      const contentType = response.headers.get('content-type');
      
      if (contentType?.includes('application/json')) {
        responseData = await response.json();
      } else {
        responseData = await response.text();
      }

      debug(`[API Client] Response status: ${response.status}`, responseData);

      // Handle response
      if (!response.ok) {
        const errorMessage = responseData?.error || responseData?.message || 'Unknown error';
        
        // Check if we should retry
        if (this.isRetryableError(null, response.status) && retryCount < this.maxRetries) {
          error(`[API Client] Error ${response.status}: ${errorMessage}, retrying...`);
          await this.wait(this.retryDelay * (retryCount + 1)); // Exponential backoff
          return this.request<T>(endpoint, options, retryCount + 1);
        }
        
        error(`[API Client] Error ${response.status}: ${errorMessage}`);
        
        return {
          error: errorMessage,
          status: response.status,
          data: undefined
        };
      }

      return {
        data: responseData,
        status: response.status
      };

    } catch (err: any) {
      this.cleanupTimeout(controller);

      if (err.name === 'AbortError') {
        // Check if we should retry on timeout
        if (retryCount < this.maxRetries) {
          error('[API Client] Request timeout, retrying...');
          await this.wait(this.retryDelay * (retryCount + 1));
          return this.request<T>(endpoint, options, retryCount + 1);
        }
        
        const errorMsg = 'Request timeout - server may be unavailable';
        error('[API Client]', errorMsg);
        return {
          error: errorMsg,
          status: 0
        };
      }

      // Generic network errors - retry
      if (retryCount < this.maxRetries) {
        error('[API Client] Network error, retrying...');
        await this.wait(this.retryDelay * (retryCount + 1));
        return this.request<T>(endpoint, options, retryCount + 1);
      }

      const errorMsg = err instanceof Error ? err.message : 'Unknown error occurred';
      error('[API Client] Request failed:', errorMsg);

      return {
        error: errorMsg,
        status: 0
      };
    }
  }

  /**
   * GET request
   */
  async get<T = any>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  /**
   * POST request
   */
  async post<T = any>(endpoint: string, body?: any, options?: RequestInit): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'POST', body });
  }

  /**
   * PUT request
   */
  async put<T = any>(endpoint: string, body?: any, options?: RequestInit): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'PUT', body });
  }

  /**
   * DELETE request
   */
  async delete<T = any>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }

  /**
   * Check API health
   */
  async checkHealth(): Promise<boolean> {
    try {
      const response = await this.get('/health');
      return response.status === 200 || response.data?.status === 'ok';
    } catch {
      return false;
    }
  }

  /**
   * Test connection to backend
   */
  async testConnection(): Promise<{ connected: boolean; message: string }> {
    debug('[API Client] Testing connection to:', this.baseUrl);
    
    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        const data = await response.json();
        debug('[API Client] Connection test successful', data);
        return {
          connected: true,
          message: `Connected to API at ${this.baseUrl}`
        };
      } else {
        throw new Error(`HTTP ${response.status}`);
      }
    } catch (error: any) {
      error('[API Client] Connection test failed:', error.message);
      return {
        connected: false,
        message: `Failed to connect to API at ${this.baseUrl}: ${error.message}`
      };
    }
  }
}

// Export singleton instance
export const apiClient = new ApiClient();

/**
 * Hook-friendly async request wrapper
 */
export async function apiRequest<T = any>(
  endpoint: string,
  options?: RequestInit & { body?: any }
): Promise<ApiResponse<T>> {
  return apiClient.request<T>(endpoint, options);
}

/**
 * Export convenience methods
 */
export const api = {
  get: <T = any>(endpoint: string) => apiClient.get<T>(endpoint),
  post: <T = any>(endpoint: string, body?: any) => apiClient.post<T>(endpoint, body),
  put: <T = any>(endpoint: string, body?: any) => apiClient.put<T>(endpoint, body),
  delete: <T = any>(endpoint: string) => apiClient.delete<T>(endpoint),
  checkHealth: () => apiClient.checkHealth(),
  testConnection: () => apiClient.testConnection()
};
