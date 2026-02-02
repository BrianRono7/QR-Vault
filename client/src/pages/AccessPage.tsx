import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  Alert,
  IconButton,
  Chip,
  CircularProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Dialog,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import {
  Lock,
  Download,
  Visibility,
  Image,
  VideoFile,
  PictureAsPdf,
  InsertDriveFile,
  Warning,
  CheckCircle,
  Close,
  RemoveRedEye,
} from '@mui/icons-material';
import { useParams } from 'react-router-dom';
import * as api from '../services/api';

interface SharedFile {
  id: number;
  name: string;
  size: number;
  type: string;
}

interface ShareInfo {
  shortCode: string;
  createdAt: string;
  requiresPassword: boolean;
  viewOnly: boolean;
  downloadCount: number;
  downloadLimit: number | null;
  expiresAt: string | null;
}

const AccessPage: React.FC = () => {
  const { shortCode } = useParams<{ shortCode: string }>();
  const [shareInfo, setShareInfo] = useState<ShareInfo | null>(null);
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [passwordVerified, setPasswordVerified] = useState(false);
  const [passwordError, setPasswordError] = useState(false);
  const [downloadingFile, setDownloadingFile] = useState<number | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<SharedFile | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Save to accessed links history for "Shared With Me" page
  const saveToAccessedLinks = (code: string, fileCount: number) => {
    try {
      const accessedLinks = JSON.parse(localStorage.getItem('shareview_accessed_links') || '[]');

      // Check if already exists
      const existingIndex = accessedLinks.findIndex((link: any) => link.shortCode === code);
      if (existingIndex !== -1) {
        // Update existing entry
        accessedLinks[existingIndex].accessedAt = new Date().toISOString();
        accessedLinks[existingIndex].fileCount = fileCount;
      } else {
        // Add new entry
        accessedLinks.push({
          shortCode: code,
          url: `${window.location.origin}/share/${code}`,
          accessedAt: new Date().toISOString(),
          fileCount,
        });
      }

      localStorage.setItem('shareview_accessed_links', JSON.stringify(accessedLinks));
    } catch (e) {
      // Ignore localStorage errors
    }
  };

  useEffect(() => {
    const loadShareData = async () => {
      if (!shortCode) {
        setError('Invalid share link');
        setLoading(false);
        return;
      }

      try {
        // Get share info from backend
        const shareData = await api.getShare(shortCode);
        setShareInfo(shareData);
        setPasswordVerified(!shareData.requiresPassword);

        // If no password required, load files immediately
        if (!shareData.requiresPassword) {
          const filesData = await api.getShareFiles(shortCode);
          setFiles(filesData);

          // Save to accessed links history
          saveToAccessedLinks(shortCode, filesData.length);
        }

        setLoading(false);
      } catch (err: any) {
        console.error('Failed to load share:', err);
        // Fallback to localStorage for demo
        try {
          const savedLinks = JSON.parse(localStorage.getItem('shareview_links') || '[]');
          const link = savedLinks.find((l: any) => l.shortCode === shortCode);

          if (link) {
            setShareInfo({
              shortCode: link.shortCode,
              createdAt: link.createdAt,
              requiresPassword: link.restrictions.passwordEnabled,
              viewOnly: link.restrictions.viewOnlyEnabled,
              downloadCount: link.downloadCount || 0,
              downloadLimit: link.restrictions.downloadLimitEnabled ? link.restrictions.downloadLimit : null,
              expiresAt: link.restrictions.expiryEnabled ? link.restrictions.expiryDate : null,
            });
            setFiles(link.files.map((f: any, idx: number) => ({
              id: idx,
              name: f.name,
              size: f.size,
              type: f.type,
            })));
            setPasswordVerified(!link.restrictions.passwordEnabled);
            setLoading(false);

            // Save to accessed links if no password required
            if (!link.restrictions.passwordEnabled) {
              saveToAccessedLinks(shortCode, link.files.length);
            }
            return;
          }
        } catch (e) {
          // ignore localStorage errors
        }

        setError(err.message || 'Share link not found or has expired');
        setLoading(false);
      }
    };

    loadShareData();
  }, [shortCode]);

  const handlePasswordSubmit = async () => {
    if (!password || !shortCode) {
      setPasswordError(true);
      return;
    }

    try {
      const verified = await api.verifyPassword(shortCode, password);
      if (verified) {
        setPasswordVerified(true);
        setPasswordError(false);

        // Load files after password verification
        const filesData = await api.getShareFiles(shortCode);
        setFiles(filesData);

        // Save to accessed links history
        saveToAccessedLinks(shortCode, filesData.length);
      } else {
        setPasswordError(true);
      }
    } catch (err) {
      // Fallback for demo mode
      if (password.length > 0) {
        setPasswordVerified(true);
        setPasswordError(false);

        // Load from localStorage
        const savedLinks = JSON.parse(localStorage.getItem('shareview_links') || '[]');
        const link = savedLinks.find((l: any) => l.shortCode === shortCode);
        if (link) {
          setFiles(link.files.map((f: any, idx: number) => ({
            id: idx,
            name: f.name,
            size: f.size,
            type: f.type,
          })));

          // Save to accessed links history
          saveToAccessedLinks(shortCode!, link.files.length);
        }
      } else {
        setPasswordError(true);
      }
    }
  };

  const handleDownload = async (file: SharedFile) => {
    if (shareInfo?.viewOnly) {
      return;
    }

    setDownloadingFile(file.id);
    setDownloadError(null);

    try {
      const downloadUrl = api.getDownloadUrl(file.id, shortCode);

      // Use fetch to handle errors gracefully
      const response = await fetch(downloadUrl);

      if (!response.ok) {
        // Try to parse error message from JSON response
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Download failed');
        }
        throw new Error(`Download failed: ${response.status}`);
      }

      // Download successful - create blob and trigger download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      // Update local download count
      if (shareInfo) {
        setShareInfo({
          ...shareInfo,
          downloadCount: shareInfo.downloadCount + 1,
        });
      }
    } catch (err: any) {
      console.error('Download failed:', err);
      setDownloadError(err.message || 'Download failed');
    } finally {
      setDownloadingFile(null);
    }
  };

  const canPreview = (type: string) => {
    return (
      type.startsWith('image/') ||
      type.startsWith('video/') ||
      type === 'application/pdf'
    );
  };

  const handlePreview = async (file: SharedFile) => {
    setPreviewFile(file);
    setPreviewLoading(true);

    try {
      const previewUrl = api.getPreviewUrl(file.id, shortCode);
      const response = await fetch(previewUrl);

      if (!response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Preview failed');
        }
        throw new Error(`Preview failed: ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      setPreviewUrl(url);
    } catch (err: any) {
      console.error('Preview failed:', err);
      setDownloadError(err.message || 'Preview failed');
      setPreviewFile(null);
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    if (previewUrl) {
      window.URL.revokeObjectURL(previewUrl);
    }
    setPreviewFile(null);
    setPreviewUrl(null);
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <Image color="primary" />;
    if (type.startsWith('video/')) return <VideoFile color="secondary" />;
    if (type === 'application/pdf') return <PictureAsPdf color="error" />;
    return <InsertDriveFile color="action" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ py: 8, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Loading shared files...
        </Typography>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Alert severity="error" icon={<Warning />} sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button variant="contained" href="/">
          Go to ShareView
        </Button>
      </Container>
    );
  }

  if (!passwordVerified && shareInfo?.requiresPassword) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Paper elevation={0} sx={{ p: 4, textAlign: 'center', border: '1px solid', borderColor: 'divider' }}>
          <Lock sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
          <Typography variant="h5" fontWeight={600} gutterBottom>
            Password Protected
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            This content is protected. Please enter the password to access.
          </Typography>

          <TextField
            fullWidth
            type="password"
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handlePasswordSubmit()}
            error={passwordError}
            helperText={passwordError ? 'Incorrect password' : ''}
            sx={{ mb: 2 }}
          />

          <Button variant="contained" fullWidth onClick={handlePasswordSubmit}>
            Unlock Files
          </Button>
        </Paper>
      </Container>
    );
  }

  const remainingDownloads = shareInfo?.downloadLimit
    ? shareInfo.downloadLimit - shareInfo.downloadCount
    : null;

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Paper elevation={0} sx={{ p: 4, border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <CheckCircle sx={{ fontSize: 48, color: 'success.main', mb: 1 }} />
          <Typography variant="h5" fontWeight={600}>
            Shared Files
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {files.length} file(s) available
          </Typography>
        </Box>

        {shareInfo?.viewOnly && (
          <Alert severity="info" icon={<Visibility />} sx={{ mb: 3 }}>
            These files are view-only. Downloads are disabled.
          </Alert>
        )}

        {remainingDownloads !== null && !shareInfo?.viewOnly && (
          <Box sx={{ mb: 2 }}>
            <Chip
              size="small"
              label={`${remainingDownloads} downloads remaining`}
              color={remainingDownloads > 0 ? 'primary' : 'error'}
              variant="outlined"
            />
          </Box>
        )}

        {downloadError && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setDownloadError(null)}>
            {downloadError}
          </Alert>
        )}

        <List>
          {files.map((file, index) => (
            <React.Fragment key={file.id}>
              {index > 0 && <Divider />}
              <ListItem
                secondaryAction={
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    {canPreview(file.type) && (
                      <IconButton
                        onClick={() => handlePreview(file)}
                        color="info"
                        disabled={previewLoading && previewFile?.id === file.id}
                      >
                        {previewLoading && previewFile?.id === file.id ? (
                          <CircularProgress size={24} />
                        ) : (
                          <RemoveRedEye />
                        )}
                      </IconButton>
                    )}
                    {!shareInfo?.viewOnly && (
                      <IconButton
                        onClick={() => handleDownload(file)}
                        color="primary"
                        disabled={downloadingFile === file.id || (remainingDownloads !== null && remainingDownloads <= 0)}
                      >
                        {downloadingFile === file.id ? (
                          <CircularProgress size={24} />
                        ) : (
                          <Download />
                        )}
                      </IconButton>
                    )}
                  </Box>
                }
              >
                <ListItemIcon>{getFileIcon(file.type)}</ListItemIcon>
                <ListItemText
                  primary={file.name}
                  secondary={formatFileSize(file.size)}
                  primaryTypographyProps={{ fontWeight: 500 }}
                />
              </ListItem>
            </React.Fragment>
          ))}
        </List>

        <Box sx={{ mt: 4, pt: 3, borderTop: '1px solid', borderColor: 'divider', textAlign: 'center' }}>
          <Typography variant="caption" color="text.secondary">
            Shared via ShareView
          </Typography>
        </Box>
      </Paper>

      {/* Preview Dialog */}
      <Dialog
        open={!!previewFile && !!previewUrl}
        onClose={closePreview}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6" noWrap sx={{ flex: 1 }}>
            {previewFile?.name}
          </Typography>
          <IconButton onClick={closePreview} size="small">
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400, bgcolor: 'grey.100' }}>
          {previewUrl && previewFile && (
            <>
              {previewFile.type.startsWith('image/') && (
                <Box
                  component="img"
                  src={previewUrl}
                  alt={previewFile.name}
                  sx={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }}
                />
              )}
              {previewFile.type.startsWith('video/') && (
                <Box
                  component="video"
                  src={previewUrl}
                  controls
                  autoPlay
                  sx={{ maxWidth: '100%', maxHeight: '70vh' }}
                />
              )}
              {previewFile.type === 'application/pdf' && (
                <Box
                  component="iframe"
                  src={previewUrl}
                  sx={{ width: '100%', height: '70vh', border: 'none' }}
                />
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </Container>
  );
};

export default AccessPage;
