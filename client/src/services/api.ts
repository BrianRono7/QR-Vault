/**
 * ShareView API Service
 * Connects frontend to Catalyst backend
 */

// API base URL - update this to your Catalyst function URL
const API_BASE_URL = process.env.REACT_APP_API_URL || '/server/shareview_function';

interface ApiResponse<T = unknown> {
  success: boolean;
  error?: string;
  [key: string]: unknown;
}

interface CreateShareRequest {
  files: Array<{
    name: string;
    size: number;
    type: string;
  }>;
  password?: string;
  downloadLimit?: number;
  expiresAt?: string;
  viewOnly?: boolean;
  oneTime?: boolean;
}

interface CreateShareResponse {
  shareId: number;
  shortCode: string;
  url: string;
  files: number;
  restrictions: {
    passwordEnabled: boolean;
    downloadLimit: number | null;
    expiresAt: string | null;
    viewOnly: boolean;
    oneTime: boolean;
  };
}

interface ShareDetails {
  shortCode: string;
  createdAt: string;
  requiresPassword: boolean;
  viewOnly: boolean;
  downloadCount: number;
  downloadLimit: number | null;
  expiresAt: string | null;
}

interface FileInfo {
  id: number;
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
}

/**
 * Generic fetch wrapper with error handling
 */
async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const response = await fetch(url, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok || data.success === false) {
    throw new Error(data.error || `API error: ${response.status}`);
  }

  return data;
}

/**
 * Create a new share link
 */
export async function createShare(
  request: CreateShareRequest
): Promise<CreateShareResponse> {
  const response = await fetchApi<ApiResponse & CreateShareResponse>(
    '/api/shares',
    {
      method: 'POST',
      body: JSON.stringify(request),
    }
  );

  return {
    shareId: response.shareId as number,
    shortCode: response.shortCode as string,
    url: response.url as string,
    files: response.files as number,
    restrictions: response.restrictions as CreateShareResponse['restrictions'],
  };
}

/**
 * Get share details by short code
 */
export async function getShare(shortCode: string): Promise<ShareDetails> {
  const response = await fetchApi<ApiResponse & ShareDetails>(
    `/api/shares/${shortCode}`
  );

  return {
    shortCode: response.shortCode as string,
    createdAt: response.createdAt as string,
    requiresPassword: response.requiresPassword as boolean,
    viewOnly: response.viewOnly as boolean,
    downloadCount: response.downloadCount as number,
    downloadLimit: response.downloadLimit as number | null,
    expiresAt: response.expiresAt as string | null,
  };
}

/**
 * Verify password for a share
 */
export async function verifyPassword(
  shortCode: string,
  password: string
): Promise<boolean> {
  try {
    const response = await fetchApi<ApiResponse & { verified: boolean }>(
      `/api/shares/${shortCode}/verify`,
      {
        method: 'POST',
        body: JSON.stringify({ password }),
      }
    );
    return response.verified;
  } catch {
    return false;
  }
}

/**
 * Get files for a share
 */
export async function getShareFiles(shortCode: string): Promise<FileInfo[]> {
  const response = await fetchApi<ApiResponse & { files: FileInfo[] }>(
    `/api/shares/${shortCode}/files`
  );
  return response.files;
}

/**
 * Upload files to a share
 */
export async function uploadFiles(
  shortCode: string,
  files: File[],
  onProgress?: (progress: number) => void
): Promise<FileInfo[]> {
  const formData = new FormData();

  files.forEach((file) => {
    formData.append('files', file, file.name);
  });

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && onProgress) {
        const progress = Math.round((event.loaded / event.total) * 100);
        onProgress(progress);
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          if (response.success) {
            resolve(response.files);
          } else {
            reject(new Error(response.error || 'Upload failed'));
          }
        } catch {
          reject(new Error('Invalid response'));
        }
      } else {
        reject(new Error(`Upload failed: ${xhr.status}`));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Upload failed'));
    });

    xhr.open('POST', `${API_BASE_URL}/api/upload/${shortCode}`);
    xhr.send(formData);
  });
}

/**
 * Get download URL for a file
 */
export function getDownloadUrl(fileId: number, shareCode?: string): string {
  const params = shareCode ? `?shareCode=${shareCode}` : '';
  return `${API_BASE_URL}/api/download/${fileId}${params}`;
}

/**
 * Get preview URL for a file (doesn't count as download, allowed in view-only)
 */
export function getPreviewUrl(fileId: number, shareCode?: string): string {
  const params = shareCode ? `?shareCode=${shareCode}&preview=true` : '?preview=true';
  return `${API_BASE_URL}/api/download/${fileId}${params}`;
}

/**
 * Deactivate a share
 */
export async function deleteShare(shortCode: string): Promise<void> {
  await fetchApi(`/api/shares/${shortCode}`, {
    method: 'DELETE',
  });
}

/**
 * Health check
 */
export async function healthCheck(): Promise<boolean> {
  try {
    const response = await fetchApi<ApiResponse>('/health');
    return response.success;
  } catch {
    return false;
  }
}

export default {
  createShare,
  getShare,
  verifyPassword,
  getShareFiles,
  uploadFiles,
  getDownloadUrl,
  deleteShare,
  healthCheck,
};
