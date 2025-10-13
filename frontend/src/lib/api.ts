/**
 * API service for backend communication
 */

import { AuthManager } from './auth';

//const API_BASE_URL = import.meta.env.VITE_API_URL || `http://${window.location.host}:8000/api/v1`;
const API_BASE_URL = import.meta.env.VITE_API_URL || `http://localhost:8000/api/v1`;

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  username: string;
  password: string;
  full_name?: string;
  tenant_id?: number;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface UserResponse {
  id: number;
  email: string;
  username: string;
  full_name: string | null;
  role: string;
  is_active: boolean;
  is_verified: boolean;
  mfa_enabled: boolean;
  tenant_id: number | null;
  created_at: string;
  last_login: string | null;
}

export interface ApiError {
  detail: string | Array<{
    loc: string[];
    msg: string;
    type: string;
  }>;
}

class ApiService {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  /**
   * Get access token from localStorage
   */
  private getAccessToken(): string | null {
    return localStorage.getItem('ligstream_access_token');
  }

  /**
   * Handle authentication errors by clearing auth data and dispatching logout event
   */
  private handleAuthError(): void {
    // Clear all auth data
    AuthManager.clearAuth();

    // Dispatch custom event that React components can listen to
    const authErrorEvent = new CustomEvent('auth:error', {
      detail: { reason: 'unauthorized' }
    });
    window.dispatchEvent(authErrorEvent);

    // Fallback redirect after a short delay if React doesn't handle the event
    setTimeout(() => {
      if (window.location.pathname !== '/') {
        window.location.href = '/';
      }
    }, 100);
  }

  /**
   * Generic fetch wrapper with error handling and automatic token injection
   */
  private async fetch<T>(
    endpoint: string,
    options: RequestInit = {},
    useAuth: boolean = false
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    // Automatically add Authorization header if useAuth is true
    if (useAuth) {
      const token = this.getAccessToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    const config: RequestInit = {
      ...options,
      headers,
    };

    try {
      console.log(`🌐 API Request: ${config.method || 'GET'} ${url}`);
      if (useAuth) {
        const token = this.getAccessToken();
        console.log(`🔑 Using auth token: ${token ? token.substring(0, 20) + '...' : 'NONE'}`);
        if (!token) {
          console.error('❌ No access token found in localStorage!');
        }
      }

      // Log request details for debugging
      console.log('📤 Request config:', {
        url,
        method: config.method || 'GET',
        hasAuth: useAuth,
        headers: Object.keys(headers),
        hasBody: !!config.body
      });

      const response = await fetch(url, config);
      console.log(`📥 Response status: ${response.status} ${response.statusText}`);

      if (!response.ok) {
        let errorMessage = 'An error occurred';
        let errorDetails: any = null;

        try {
          const error: ApiError = await response.json();
          errorDetails = error;
          errorMessage = typeof error.detail === 'string'
            ? error.detail
            : error.detail[0]?.msg || 'An error occurred';
        } catch (e) {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }

        console.error(`❌ API Error (${response.status}):`, errorMessage);
        if (errorDetails) {
          console.error('Error details:', errorDetails);
        }

        // Handle 401 Unauthorized errors - redirect to login
        if (response.status === 401) {
          console.warn('🔒 401 Unauthorized - redirecting to login');
          this.handleAuthError();
        }

        throw new Error(errorMessage);
      }

      // For 204 No Content, don't try to parse JSON
      if (response.status === 204) {
        console.log(`✅ API Success: No content (204)`);
        return undefined as T;
      }

      const data = await response.json();
      console.log(`✅ API Success:`, data);
      return data;
    } catch (error) {
      if (error instanceof Error) {
        console.error(`❌ Fetch error:`, error.message);
        throw error;
      }
      console.error(`❌ Network error:`, error);
      throw new Error('Network error occurred');
    }
  }

  /**
   * Login user
   */
  async login(credentials: LoginCredentials): Promise<TokenResponse> {
    return this.fetch<TokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }, false); // No auth needed for login
  }

  /**
   * Register new user
   */
  async register(data: RegisterData): Promise<UserResponse> {
    return this.fetch<UserResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }, false); // No auth needed for registration
  }

  /**
   * Get current user info (uses stored access token automatically)
   */
  async getCurrentUser(): Promise<UserResponse> {
    return this.fetch<UserResponse>('/users/me', {
      method: 'GET',
    }, true); // Use authentication
  }


  /**
   * Update current user
   */
  async updateCurrentUser(data: Partial<UserResponse>): Promise<UserResponse> {
    return this.fetch<UserResponse>('/users/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    }, true); // Use authentication
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<TokenResponse> {
    return this.fetch<TokenResponse>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ token: refreshToken }),
    }, false);
  }
 
  /**
   * Get user by ID (admin only)
   */
  async getUserById(userId: number): Promise<UserResponse> {
    return this.fetch<UserResponse>(`/users/${userId}`, {
      method: 'GET',
    }, true); // Use authentication
  }

  /**
   * Update user by ID (admin only)
   */
  async updateUser(userId: number, data: {
    email?: string;
    username?: string;
    full_name?: string;
    role?: string;
    is_active?: boolean;
    password?: string;
  }): Promise<UserResponse> {
    return this.fetch<UserResponse>(`/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }, true); // Use authentication
  }

  /**
   * Delete user by ID (admin only)
   */
  async deleteUser(userId: number): Promise<void> {
    return this.fetch<void>(`/users/${userId}`, {
      method: 'DELETE',
    }, true); // Use authentication
  }

  /**
   * Create a new user (admin only)
   */
  async createUser(data: {
    username: string;
    email: string;
    password: string;
    full_name?: string;
    role?: string;
    tenant_id?: number;
  }): Promise<UserResponse> {
    return this.fetch<UserResponse>('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }, true); // Use authentication
  }

  /**
   * Create a new user (Manager)
   */
  async createUserByManager(data: {
    username: string;
    email: string;
    password: string;
    full_name?: string;
    role?: string;
    tenant_id?: number;
  }): Promise<UserResponse> {
    return this.fetch<UserResponse>('/users/managerCreateUser', {
      method: 'POST',
      body: JSON.stringify(data),
    }, true); // Use authentication
  }

  /**
   * Search users by query string
   * Searches across name, email, and username
   */
  async searchUsers(
    query: string, 
    options?: { 
      skip?: number; 
      limit?: number; 
      tenantId?: number 
    }
  ): Promise<UserResponse[]> {
    const params = new URLSearchParams({ q: query });
    
    if (options?.skip !== undefined) {
      params.append('skip', options.skip.toString());
    }
    if (options?.limit !== undefined) {
      params.append('limit', options.limit.toString());
    }
    if (options?.tenantId !== undefined) {
      params.append('tenant_id', options.tenantId.toString());
    }

    return this.fetch<UserResponse[]>(`/users/search?${params.toString()}`, {
      method: 'GET',
    }, true); // Use authentication
  }

  /**
   * Create stream
   */
  async createStream(data: any): Promise<any> {
    return this.fetch('/streams', {
      method: 'POST',
      body: JSON.stringify(data),
    }, true); // Use authentication
  }

  /**
   * Get user's streams
   */
  async getMyStreams(): Promise<any[]> {
    return this.fetch('/streams/my', {
      method: 'GET',
    }, true); // Use authentication
  }

  /**
   * Get all live streams
   */
  async getLiveStreams(skip: number = 0, limit: number = 50): Promise<any[]> {
    return this.fetch(`/streams?skip=${skip}&limit=${limit}`, {
      method: 'GET',
    }, false); // Public endpoint
  }

  /**
   * Get all tenants (super admin or tenant admin only)
   */
  async getTenants(skip: number = 0, limit: number = 100): Promise<any[]> {
    return this.fetch(`/tenants?skip=${skip}&limit=${limit}`, {
      method: 'GET',
    }, true); // Use authentication
  }

  /**
   * Get tenant by ID
   */
  async getTenantById(tenantId: number): Promise<any> {
    return this.fetch(`/tenants/${tenantId}`, {
      method: 'GET',
    }, true); // Use authentication
  }

  /**
   * Create a new tenant (super admin only)
   */
  async createTenant(tenantData: {
    name: string;
    subdomain: string;
    description?: string;
    status?: string;
    max_users?: number;
    max_streams?: number;
    max_concurrent_streams?: number;
  }): Promise<any> {
    return this.fetch('/tenants', {
      method: 'POST',
      body: JSON.stringify(tenantData),
    }, true);
  }

  /**
   * Update a tenant (super admin only)
   */
  async updateTenant(tenantId: number, tenantData: {
    name?: string;
    subdomain?: string;
    description?: string;
    status?: string;
    max_users?: number;
    max_streams?: number;
    max_concurrent_streams?: number;
  }): Promise<any> {
    return this.fetch(`/tenants/${tenantId}`, {
      method: 'PUT',
      body: JSON.stringify(tenantData),
    }, true);
  }

  /**
   * Delete a tenant (super admin only)
   */
  async deleteTenant(tenantId: number): Promise<void> {
    return this.fetch(`/tenants/${tenantId}`, {
      method: 'DELETE',
    }, true);
  }

  /**
   * Get all users (admin only)
   * @param skip - Number of records to skip
   * @param limit - Maximum number of records to return
   * @param role - Optional role filter (super_admin, tenant_admin, user)
   */
  async getUsers(skip: number = 0, limit: number = 100, role?: string): Promise<UserResponse[]> {
    const params = new URLSearchParams({
      skip: skip.toString(),
      limit: limit.toString(),
    });
    
    if (role) {
      params.append('role', role);
    }
    
    return this.fetch(`/users?${params.toString()}`, {
      method: 'GET',
    }, true);
  }

  /**
   * Get all users by tenant ID
   * @param tenantId - The tenant ID to filter users
   * @param skip - Number of records to skip
   * @param limit - Maximum number of records to return
   */
  async getUsersByTenantId(tenantId: number, skip: number = 0, limit: number = 100): Promise<UserResponse[]> {
    const params = new URLSearchParams({
      skip: skip.toString(),
      limit: limit.toString(),
    });
    
    return this.fetch(`/users/by-tenant/${tenantId}?${params.toString()}`, {
      method: 'GET',
    }, true);
  }
 
  /**
   * Get users who can be assigned as managers (admin only)
   * Returns users with super_admin or tenant_admin roles who don't have a tenant assigned
   */
  async getAvailableManagers(skip: number = 0, limit: number = 100): Promise<UserResponse[]> {
    return this.fetch(`/users/available-managers?&skip=${skip}&limit=${limit}`, {
      method: 'GET',
    }, true);
  }

  /**
   * Assign a user to a tenant as a manager (admin only)
   * @param userId - User ID to assign
   * @param tenantId - Tenant ID to assign to
   */
  async assignUserToTenant(userId: number, tenantId: number): Promise<UserResponse> {
    return this.fetch(`/users/${userId}/assign-tenant/${tenantId}`, {
      method: 'PUT',
    }, true);
  }

  /**
   * Unassign a user from their tenant (admin only)
   * @param userId - User ID to unassign
   */
  async unassignUserFromTenant(userId: number): Promise<UserResponse> {
    return this.fetch(`/users/${userId}/unassign-tenant`, {
      method: 'DELETE',
    }, true);
  }

  /**
   * Get all managers assigned to a tenant (admin only)
   * @param tenantId - Tenant ID
   */
  async getTenantManagers(tenantId: number): Promise<UserResponse[]> {
    return this.fetch(`/tenants/${tenantId}/managers`, {
      method: 'GET',
    }, true);
  }

  async getTenantManagersAll(): Promise<UserResponse[]> {
    return this.fetch(`/tenants`, {
      method: 'GET',
    }, true);
  }

  /**
   * Assign a manager to a tenant (admin only)
   * @param tenantId - Tenant ID
   * @param managerId - Manager ID to assign
   */
  async assignManagerToTenant(tenantId: number, managerId: number): Promise<any> {
    return this.fetch(`/tenants/${tenantId}/managers?manager_id=${managerId}`, {
      method: 'POST',
    }, true);
  }

  /**
   * Remove a manager from a tenant (admin only)
   * @param tenantId - Tenant ID
   * @param managerId - Manager ID to remove
   */
  async removeManagerFromTenant(tenantId: number, managerId: number): Promise<void> {
    return this.fetch(`/tenants/${tenantId}/managers/${managerId}`, {
      method: 'DELETE',
    }, true);
  }

  /**
   * Get all tenant IDs for the current user (manager)
   */
  async getMyTenantIds(): Promise<number[]> {
    return this.fetch('/tenants/my-tenant-ids', {
      method: 'GET',
    }, true);
  }

  /**
   * Get the first tenant ID for the current user (manager)
   */
  async getMyFirstTenantId(): Promise<number> {
    return this.fetch('/tenants/my-first-tenant-id', {
      method: 'GET',
    }, true);
  }

  /**
   * Get all tenants for the current global manager
   */
  async getMyTenants(): Promise<any[]> {
    return this.fetch('/tenants/my-tenants/ids', {
      method: 'GET',
    }, true);
  }

  /**
   * Get all users from tenants managed by the current user (global managers only)
   * @param skip - Number of records to skip
   * @param limit - Maximum number of records to return
   */
  async getMyManagedUsers(skip: number = 0, limit: number = 100): Promise<UserResponse[]> {
    const params = new URLSearchParams({
      skip: skip.toString(),
      limit: limit.toString(),
    });

    return this.fetch(`/users/globalManager/my-managed-users?${params.toString()}`, {
      method: 'GET',
    }, true);
  }
 
  // ============================================================================
  // INPUT STREAMS
  // ============================================================================

  /**
   * Get all input streams for current user/tenant
   */
  async getInputStreams(): Promise<any[]> {
    return this.fetch('/input-streams', {
      method: 'GET',
    }, true);
  }

  /**
   * Get input stream by ID
   */
  async getInputStreamById(inputId: number): Promise<any> {
    return this.fetch(`/input-streams/${inputId}`, {
      method: 'GET',
    }, true);
  }

  /**
   * Create a new input stream
   */
  async createInputStream(data: {
    name: string;
    protocol: string;
    url: string;
    port: string;
    stream_key?: string;
    latency?: number;
    encryption?: boolean;
    audio_enabled?: boolean;
  }): Promise<any> {
    return this.fetch('/input-streams', {
      method: 'POST',
      body: JSON.stringify(data),
    }, true);
  }

  /**
   * Update an input stream
   */
  async updateInputStream(inputId: number, data: {
    name?: string;
    protocol?: string;
    url?: string;
    port?: string;
    stream_key?: string;
    latency?: number;
    encryption?: boolean;
    audio_enabled?: boolean;
  }): Promise<any> {
    return this.fetch(`/input-streams/${inputId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }, true);
  }

  /**
   * Delete an input stream
   */
  async deleteInputStream(inputId: number): Promise<void> {
    return this.fetch(`/input-streams/${inputId}`, {
      method: 'DELETE',
    }, true);
  }

  // ============================================================================
  // OUTPUT STREAMS
  // ============================================================================

  /**
   * Get all output streams for current user/tenant
   */
  async getOutputStreams(): Promise<any[]> {
    return this.fetch('/output-streams', {
      method: 'GET',
    }, true);
  }

  /**
   * Get output stream by ID
   */
  async getOutputStreamById(outputId: number): Promise<any> {
    return this.fetch(`/output-streams/${outputId}`, {
      method: 'GET',
    }, true);
  }

  /**
   * Create a new output stream
   */
  async createOutputStream(data: {
    name: string;
    protocol: string;
    linked_input_id: number;
    target_url: string;
    audio_enabled?: boolean;
  }): Promise<any> {
    return this.fetch('/output-streams', {
      method: 'POST',
      body: JSON.stringify(data),
    }, true);
  }

  /**
   * Update an output stream
   */
  async updateOutputStream(outputId: number, data: {
    name?: string;
    protocol?: string;
    linked_input_id?: number;
    target_url?: string;
    audio_enabled?: boolean;
  }): Promise<any> {
    return this.fetch(`/output-streams/${outputId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }, true);
  }

  /**
   * Delete an output stream
   */
  async deleteOutputStream(outputId: number): Promise<void> {
    return this.fetch(`/output-streams/${outputId}`, {
      method: 'DELETE',
    }, true);
  }

  /**
   * Upload a video file
   * @param file - The video file to upload
   * @param onProgress - Optional callback for upload progress
   */
  async uploadVideo(file: File, onProgress?: (progress: number) => void): Promise<any> {
    const url = `${this.baseUrl}/uploads/video`;
    const formData = new FormData();
    formData.append('file', file);

    const token = this.getAccessToken();
    
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      // Track upload progress
      if (onProgress) {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const progress = (e.loaded / e.total) * 100;
            onProgress(progress);
          }
        });
      }

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const response = JSON.parse(xhr.responseText);
            resolve(response);
          } catch (e) {
            resolve(xhr.responseText);
          }
        } else {
          try {
            const error = JSON.parse(xhr.responseText);
            reject(new Error(error.detail || `Upload failed with status ${xhr.status}`));
          } catch (e) {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        }
      });

      xhr.addEventListener('error', () => {
        reject(new Error('Upload failed due to network error'));
      });

      xhr.open('POST', url);
      
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }

      xhr.send(formData);
    });
  }
}

export const api = new ApiService(API_BASE_URL);
