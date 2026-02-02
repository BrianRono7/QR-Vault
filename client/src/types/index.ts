export interface FileItem {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  preview?: string;
  uploadProgress: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
}

export interface ShareRestrictions {
  passwordEnabled: boolean;
  password: string;
  downloadLimitEnabled: boolean;
  downloadLimit: number;
  expiryEnabled: boolean;
  expiryDate: string;
  viewOnlyEnabled: boolean;
  oneTimeLink: boolean;
}

export interface ShareLink {
  id: string;
  url: string;
  shortCode: string;
  files: FileItem[];
  restrictions: ShareRestrictions;
  createdAt: string;
  downloadCount: number;
}

export interface FileContextType {
  files: FileItem[];
  addFiles: (files: File[]) => void;
  removeFile: (id: string) => void;
  clearFiles: () => void;
  shareLink: ShareLink | null;
  setShareLink: (link: ShareLink | null) => void;
  restrictions: ShareRestrictions;
  updateRestrictions: (restrictions: Partial<ShareRestrictions>) => void;
  generateShareLink: () => void;
  isGenerating: boolean;
}

export const DEFAULT_RESTRICTIONS: ShareRestrictions = {
  passwordEnabled: false,
  password: '',
  downloadLimitEnabled: false,
  downloadLimit: 5,
  expiryEnabled: false,
  expiryDate: '',
  viewOnlyEnabled: false,
  oneTimeLink: false,
};

export const ACCEPTED_FILE_TYPES = {
  'image/*': ['.jpg', '.jpeg', '.png', '.gif', '.webp'],
  'video/*': ['.mp4', '.webm', '.mov', '.avi'],
  'application/pdf': ['.pdf'],
};

export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
