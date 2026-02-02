export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const getFileIcon = (type: string): string => {
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/')) return 'video';
  if (type === 'application/pdf') return 'pdf';
  return 'file';
};

export const isImageFile = (type: string): boolean => {
  return type.startsWith('image/');
};

export const isVideoFile = (type: string): boolean => {
  return type.startsWith('video/');
};

export const isPdfFile = (type: string): boolean => {
  return type === 'application/pdf';
};

export const generatePreviewUrl = (file: File): string | undefined => {
  if (isImageFile(file.type) || isVideoFile(file.type)) {
    return URL.createObjectURL(file);
  }
  return undefined;
};

export const revokePreviewUrl = (url: string | undefined): void => {
  if (url) {
    URL.revokeObjectURL(url);
  }
};
