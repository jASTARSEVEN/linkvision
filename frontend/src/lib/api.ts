/**
 * API service for backend communication
 */

import { AuthManager } from './auth';

// const API_BASE_URL = `http://localhost:8000/api/v1`;
const API_BASE_URL = `https://${window.location.host}/api/v1`;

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
  mode?: number | null;
  created_at: string;
  last_login: string | null;
}
 
export interface ImpersonationTokenRequest {
  target_user_id: number;
}

export interface ImpersonationTokenResponse {
  impersonation_token: string;
  target_user: UserResponse;
  expires_at: string;
}

export interface ImpersonationLoginRequest {
  impersonation_token: string;
}

export interface VerifyMFARequest {
  code: string;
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
   * Get impersonation access token from localStorage
   */
  private getImpersonationAccessToken(): string | null {
    return localStorage.getItem('ligstream_impersonation_token');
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
      if (AuthManager.isImpersonating()) {
        const token = this.getImpersonationAccessToken();
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
      } else {
        const token = this.getAccessToken();
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
      }
    }

    const config: RequestInit = {
      ...options,
      headers: headers as HeadersInit,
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
 
      const response: Response = await fetch(url, config) as Response;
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
    mfa_enabled?: boolean;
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
   * Watch stream
   */
  watchStream(input_uid: string, tenant_id?: number)  {
    console.log("@input_uid#", input_uid, "tenant_id:", tenant_id);
    const params = new URLSearchParams({ input_uid: input_uid });
    if (tenant_id !== undefined) {
      params.append('tenant_id', tenant_id.toString());
    }
    this.fetch(`/streams/watch?${params.toString()}`, {
      method: 'POST',
    }, true); // Use authentication
  } 
  /**
   * Update stream
   */
  async updateStream(streamId: number, data: any): Promise<any> {
    return this.fetch(`/streams/${streamId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }, true); // Use authentication
  }

  /**
   * Delete stream
   */
  async deleteStream(streamId: number): Promise<void> {
    return this.fetch(`/streams/${streamId}`, {
      method: 'DELETE',
    }, true); // Use authentication
  }

  /**
   * Get user's streams
   */
  async getMyStreams(): Promise<any[]> {
    return this.fetch('/output-streams/my', {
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
   * Get stream by ID
   */
  async getStream(streamId: number): Promise<any> {
    return this.fetch(`/streams/${streamId}`, {
      method: 'GET',
    }, false); // Public endpoint for now
  }

  /**
   * Get tenant name for a stream
   */
  async getStreamTenant(streamId: number): Promise<{ tenant_name: string | null }> {
    return this.fetch(`/streams/${streamId}/tenant`, {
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
   * Get all tenants for the current tenant manager
   */
  async getMyTenants(): Promise<any[]> {
    return this.fetch('/tenants/my-tenants/ids', {
      method: 'GET',
    }, true);
  }

  /**
   * Get all users from tenants managed by the current user (tenant managers only)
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

  /**
   * Invite a user to a tenant (admin only)
   * @param data - Object containing user_id and tenant_id
   */
  async inviteUserToTenant(data: { user_id: number; tenant_id: number }): Promise<any> {
    return this.fetch('/user-tenants/invite', {
      method: 'POST',
      body: JSON.stringify(data),
    }, true);
  }

  /**
   * Get all tenant assignments for a specific user
   * @param userId - The user ID to get tenant assignments for
   */
  async getUserTenantAssignments(userId: number): Promise<{ id: number; tenant_id: number; name: string; slug: string; is_active: boolean }[]> {
    return this.fetch(`/user-tenants/user/${userId}/tenants`, {
      method: 'GET',
    }, true);
  }

  /**
   * Remove a user from a tenant (admin only)
   * @param userId - User ID to remove
   * @param tenantId - Tenant ID to remove from
   */
  async removeUserFromTenant(userId: number, tenantId: number): Promise<any> {
    return this.fetch('/user-tenants/remove', {
      method: 'DELETE',
      body: JSON.stringify({ user_id: userId, tenant_id: tenantId }),
    }, true);
  }

    /**
   * Get status for all streams (uses backend /streams/status endpoint)
   * This is a public endpoint that returns an array of stream objects with status information.
   */
    async getStreamsStatus(): Promise<any[]> {
      return this.fetch('/streams/status', {
        method: 'GET',
      }, false); // Public endpoint
    }
  // ============================================================================
  // INPUT STREAMS
  // ============================================================================

  /**
   * Get all input streams for current user/tenant
   */
  async getStreams(): Promise<any[]> {
    return this.fetch('/streams', {
      method: 'GET',
    }, true);
  }

  /**
   * Get output stream by tenant_id and input_uid
   */
  async getOutputStreamByTenantInput(tenantId: number, inputUid: string): Promise<any> {
    return this.fetch(`/output-streams/by-tenant-input/${tenantId}/${inputUid}`, {
      method: 'GET',
    }, true);
  }

  /**
   * Update output stream by ID
   */
  async updateOutputStream(outputId: number, data: any): Promise<any> {
    return this.fetch(`/output-streams/${outputId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }, true);
  }

  // ============================================================================
  // IMPERSONATION
  // ============================================================================

  /**
   * Create impersonation token for a target user
   */
  async createImpersonationToken(targetUserId: number): Promise<ImpersonationTokenResponse> {
    return this.fetch<ImpersonationTokenResponse>('/auth/impersonate', {
      method: 'POST',
      body: JSON.stringify({ target_user_id: targetUserId }),
    }, true); // Use authentication
  }

  /**
   * Login with impersonation token
   */
  async loginWithImpersonationToken(impersonationToken: string): Promise<TokenResponse> {
    return this.fetch<TokenResponse>('/auth/impersonate-login', {
      method: 'POST',
      body: JSON.stringify({ impersonation_token: impersonationToken }),
    }, false); // No auth needed for impersonation login
  }

  /**
   * Get QR code data
   */
  async getQRcodeDatta(): Promise<any> {
    return this.fetch('/mfa/setup', {
      method: 'POST',
    }, true); // Use authentication
  }

  /**
   * Verify MFA
   */
  async verifyMFA(code: string): Promise<any> {
    return this.fetch('/mfa/verify', {
      method: 'POST',
      body: JSON.stringify({ code: code }),
    }, true); // Use authentication
  }

  /**
   * confirm MFA
   */
  async confirmMFA(code: string): Promise<any> {
    const url = `${this.baseUrl}/mfa/confirm`;
    const tempToken = sessionStorage.getItem("temp_token");
    
    console.log(`🌐 API Request: POST ${url}`);
    console.log(`🔑 Using temp token: ${tempToken ? tempToken.substring(0, 20) + '...' : 'NONE'}`);
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (tempToken) {
      headers['Authorization'] = `Bearer ${tempToken}`;
    }
    
    const response = await fetch(url, {
      method: 'POST',
      headers: headers as HeadersInit,
      body: JSON.stringify({ code: code }),
    });
    
    console.log(`📥 Response status: ${response.status} ${response.statusText, response}`);
    
    if (response.status !== 200) {
      let errorMessage = 'An error occurred';
      try {
        const error: ApiError = await response.json();
        errorMessage = typeof error.detail === 'string'
          ? error.detail
          : error.detail[0]?.msg || 'An error occurred';
      } catch (e) {
        errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      }
      console.error(`❌ API Error (${response.status}):`, errorMessage);
      throw new Error(errorMessage);
    }
    
    const data = await response.json();
    console.log(`✅ API Success:`, data);
    return data;
  }

  

  /**
   * Disable MFA
   */
  async disableMFARequest(): Promise<any> {
    return this.fetch('/mfa/disable', {
      method: 'POST',
    }, true); // Use authentication
  }

  // ============================================================================
  // ADMIN SETTINGS
  // ============================================================================

  /**
   * Update admin password
   */
  async updateAdminPassword(password: string, email?: string): Promise<any> {
    const params = new URLSearchParams();
    params.append('password', password);
    if (email) {
      params.append('email', email);
    }
    
    return this.fetch(`/users/admin/password?${params.toString()}`, {
      method: 'PUT',
    }, true);
  }

  /**
   * Get Cloudflare settings
   */
  async getCloudflareSettings(): Promise<any> {
    return this.fetch('/users/admin/cloudflare-settings', {
      method: 'GET',
    }, true);
  }

  /**
   * Update Cloudflare settings
   */
  async updateCloudflareSettings(data: { api_token?: string; account_id?: string }): Promise<any> {
    return this.fetch('/users/admin/cloudflare-settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    }, true);
  }
}

export const api = new ApiService(API_BASE_URL);
