import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
  FileItem,
  ShareLink,
  ShareRestrictions,
  FileContextType,
  DEFAULT_RESTRICTIONS,
} from '../types';
import { generatePreviewUrl, revokePreviewUrl } from '../utils/fileUtils';
import * as api from '../services/api';

const FileContext = createContext<FileContextType | undefined>(undefined);

export const useFileContext = (): FileContextType => {
  const context = useContext(FileContext);
  if (!context) {
    throw new Error('useFileContext must be used within a FileProvider');
  }
  return context;
};

interface FileProviderProps {
  children: ReactNode;
}

export const FileProvider: React.FC<FileProviderProps> = ({ children }) => {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [shareLink, setShareLink] = useState<ShareLink | null>(null);
  const [restrictions, setRestrictions] = useState<ShareRestrictions>(DEFAULT_RESTRICTIONS);
  const [isGenerating, setIsGenerating] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const addFiles = useCallback((newFiles: File[]) => {
    const fileItems: FileItem[] = newFiles.map((file) => ({
      id: uuidv4(),
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      preview: generatePreviewUrl(file),
      uploadProgress: 0,
      status: 'pending' as const,
    }));
    setFiles((prev) => [...prev, ...fileItems]);
  }, []);

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => {
      const file = prev.find((f) => f.id === id);
      if (file?.preview) {
        revokePreviewUrl(file.preview);
      }
      return prev.filter((f) => f.id !== id);
    });
  }, []);

  const clearFiles = useCallback(() => {
    files.forEach((file) => {
      if (file.preview) {
        revokePreviewUrl(file.preview);
      }
    });
    setFiles([]);
    setShareLink(null);
    setUploadProgress(0);
  }, [files]);

  const updateRestrictions = useCallback((updates: Partial<ShareRestrictions>) => {
    setRestrictions((prev) => ({ ...prev, ...updates }));
  }, []);

  const generateShareLink = useCallback(async () => {
    if (files.length === 0) return;

    setIsGenerating(true);
    setUploadProgress(0);

    try {
      // Step 1: Create share record in backend
      const createResponse = await api.createShare({
        files: files.map((f) => ({
          name: f.name,
          size: f.size,
          type: f.type,
        })),
        password: restrictions.passwordEnabled ? restrictions.password : undefined,
        downloadLimit: restrictions.downloadLimitEnabled ? restrictions.downloadLimit : undefined,
        expiresAt: restrictions.expiryEnabled ? restrictions.expiryDate : undefined,
        viewOnly: restrictions.viewOnlyEnabled,
        oneTime: restrictions.oneTimeLink,
      });

      // Step 2: Upload actual files
      const filesToUpload = files.map((f) => f.file);
      await api.uploadFiles(createResponse.shortCode, filesToUpload, (progress) => {
        setUploadProgress(progress);
        // Update individual file progress
        setFiles((prev) =>
          prev.map((f) => ({
            ...f,
            uploadProgress: progress,
            status: progress === 100 ? 'completed' : 'uploading',
          }))
        );
      });

      // Step 3: Create share link object
      const newShareLink: ShareLink = {
        id: String(createResponse.shareId),
        url: `${window.location.origin}/share/${createResponse.shortCode}`,
        shortCode: createResponse.shortCode,
        files: files.map((f) => ({
          ...f,
          status: 'completed' as const,
          uploadProgress: 100,
        })),
        restrictions: { ...restrictions },
        createdAt: new Date().toISOString(),
        downloadCount: 0,
      };

      setShareLink(newShareLink);

      // Also save to localStorage for the AccessPage demo
      const savedLinks = JSON.parse(localStorage.getItem('shareview_links') || '[]');
      savedLinks.push({
        ...newShareLink,
        files: newShareLink.files.map(({ file, preview, ...rest }) => rest),
      });
      localStorage.setItem('shareview_links', JSON.stringify(savedLinks));
    } catch (error) {
      console.error('Failed to create share:', error);
      // Fallback to local-only mode if API fails
      const shortCode = uuidv4().slice(0, 8);
      const newShareLink: ShareLink = {
        id: uuidv4(),
        url: `${window.location.origin}/share/${shortCode}`,
        shortCode,
        files: files.map((f) => ({ ...f, status: 'completed' as const, uploadProgress: 100 })),
        restrictions: { ...restrictions },
        createdAt: new Date().toISOString(),
        downloadCount: 0,
      };

      setShareLink(newShareLink);

      // Save to localStorage for demo
      const savedLinks = JSON.parse(localStorage.getItem('shareview_links') || '[]');
      savedLinks.push({
        ...newShareLink,
        files: newShareLink.files.map(({ file, preview, ...rest }) => rest),
      });
      localStorage.setItem('shareview_links', JSON.stringify(savedLinks));
    } finally {
      setIsGenerating(false);
    }
  }, [files, restrictions]);

  const value: FileContextType = {
    files,
    addFiles,
    removeFile,
    clearFiles,
    shareLink,
    setShareLink,
    restrictions,
    updateRestrictions,
    generateShareLink,
    isGenerating,
  };

  return <FileContext.Provider value={value}>{children}</FileContext.Provider>;
};
