import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Button,
  IconButton,
  Chip,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  Divider,
} from '@mui/material';
import {
  Add,
  Link as LinkIcon,
  ContentCopy,
  Delete,
  QrCode2,
  Lock,
  Visibility,
  Schedule,
  Download,
  FolderOpen,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';

interface SavedShare {
  id: string;
  shortCode: string;
  url: string;
  files: Array<{ name: string; size: number; type: string }>;
  restrictions: {
    passwordEnabled: boolean;
    downloadLimitEnabled: boolean;
    downloadLimit: number;
    expiryEnabled: boolean;
    expiryDate: string;
    viewOnlyEnabled: boolean;
    oneTimeLink: boolean;
  };
  createdAt: string;
  downloadCount: number;
}

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [myShares, setMyShares] = useState<SavedShare[]>([]);
  const [selectedShare, setSelectedShare] = useState<SavedShare | null>(null);
  const [copySuccess, setCopySuccess] = useState<string | null>(null);

  useEffect(() => {
    // Load shares from localStorage
    const savedLinks = JSON.parse(localStorage.getItem('shareview_links') || '[]');
    setMyShares(savedLinks.reverse()); // Most recent first
  }, []);

  const handleCopyLink = (url: string, shortCode: string) => {
    navigator.clipboard.writeText(url);
    setCopySuccess(shortCode);
    setTimeout(() => setCopySuccess(null), 2000);
  };

  const handleDeleteShare = (id: string) => {
    const updatedShares = myShares.filter((share) => share.id !== id);
    setMyShares(updatedShares);
    localStorage.setItem('shareview_links', JSON.stringify(updatedShares.reverse()));
    if (selectedShare?.id === id) {
      setSelectedShare(null);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your shared files and links
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => navigate('/share')}
          sx={{ px: 3 }}
        >
          Share New Files
        </Button>
      </Box>

      {/* Stats Cards */}
      <Box sx={{ display: 'flex', gap: 3, mb: 4, flexWrap: 'wrap' }}>
        <Paper
          elevation={0}
          sx={{
            p: 3,
            flex: '1 1 200px',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
          }}
        >
          <Typography variant="h3" fontWeight={700} color="primary.main">
            {myShares.length}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Total Shares
          </Typography>
        </Paper>
        <Paper
          elevation={0}
          sx={{
            p: 3,
            flex: '1 1 200px',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
          }}
        >
          <Typography variant="h3" fontWeight={700} color="success.main">
            {myShares.reduce((acc, share) => acc + share.files.length, 0)}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Files Shared
          </Typography>
        </Paper>
        <Paper
          elevation={0}
          sx={{
            p: 3,
            flex: '1 1 200px',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
          }}
        >
          <Typography variant="h3" fontWeight={700} color="info.main">
            {myShares.filter((s) => s.restrictions.passwordEnabled).length}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Password Protected
          </Typography>
        </Paper>
      </Box>

      <Box sx={{ display: 'flex', gap: 3, flexDirection: { xs: 'column', md: 'row' } }}>
        {/* Shares List */}
        <Paper
          elevation={0}
          sx={{
            flex: { xs: '1', md: '1 1 55%' },
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            overflow: 'hidden',
          }}
        >
          <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Typography variant="subtitle1" fontWeight={600}>
              My Shares
            </Typography>
          </Box>

          {myShares.length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <FolderOpen sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
              <Typography variant="body1" color="text.secondary" gutterBottom>
                No shares yet
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Upload files and generate share links to see them here
              </Typography>
              <Button variant="outlined" startIcon={<Add />} onClick={() => navigate('/share')}>
                Create Your First Share
              </Button>
            </Box>
          ) : (
            <List sx={{ py: 0 }}>
              {myShares.map((share, index) => (
                <React.Fragment key={share.id}>
                  {index > 0 && <Divider />}
                  <ListItem
                    disablePadding
                    secondaryAction={
                      <Box>
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyLink(share.url, share.shortCode);
                          }}
                          color={copySuccess === share.shortCode ? 'success' : 'default'}
                        >
                          {copySuccess === share.shortCode ? <Chip label="Copied!" size="small" color="success" /> : <ContentCopy fontSize="small" />}
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteShare(share.id);
                          }}
                          color="error"
                        >
                          <Delete fontSize="small" />
                        </IconButton>
                      </Box>
                    }
                  >
                    <ListItemButton
                      selected={selectedShare?.id === share.id}
                      onClick={() => setSelectedShare(share)}
                      sx={{ py: 2 }}
                    >
                      <ListItemIcon>
                        <QrCode2 color={selectedShare?.id === share.id ? 'primary' : 'action'} />
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="body1" fontWeight={500}>
                              {share.files.length} file{share.files.length !== 1 ? 's' : ''}
                            </Typography>
                            {share.restrictions.passwordEnabled && (
                              <Lock sx={{ fontSize: 16, color: 'warning.main' }} />
                            )}
                            {share.restrictions.viewOnlyEnabled && (
                              <Visibility sx={{ fontSize: 16, color: 'info.main' }} />
                            )}
                          </Box>
                        }
                        secondary={
                          <Typography variant="caption" color="text.secondary">
                            {formatDate(share.createdAt)} &bull; {share.shortCode}
                          </Typography>
                        }
                      />
                    </ListItemButton>
                  </ListItem>
                </React.Fragment>
              ))}
            </List>
          )}
        </Paper>

        {/* Share Details */}
        <Paper
          elevation={0}
          sx={{
            flex: { xs: '1', md: '1 1 45%' },
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            overflow: 'hidden',
          }}
        >
          <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Typography variant="subtitle1" fontWeight={600}>
              Share Details
            </Typography>
          </Box>

          {selectedShare ? (
            <Box sx={{ p: 3 }}>
              {/* QR Code */}
              <Box sx={{ textAlign: 'center', mb: 3 }}>
                <Box
                  sx={{
                    display: 'inline-block',
                    p: 2,
                    bgcolor: 'white',
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <QRCodeSVG value={selectedShare.url} size={150} />
                </Box>
              </Box>

              {/* Link */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="caption" color="text.secondary" gutterBottom>
                  Share Link
                </Typography>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    p: 1.5,
                    bgcolor: 'grey.50',
                    borderRadius: 1,
                  }}
                >
                  <LinkIcon fontSize="small" color="action" />
                  <Typography
                    variant="body2"
                    sx={{
                      flex: 1,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {selectedShare.url}
                  </Typography>
                  <IconButton
                    size="small"
                    onClick={() => handleCopyLink(selectedShare.url, selectedShare.shortCode)}
                  >
                    <ContentCopy fontSize="small" />
                  </IconButton>
                </Box>
              </Box>

              {/* Files */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="caption" color="text.secondary" gutterBottom>
                  Files ({selectedShare.files.length})
                </Typography>
                <Box sx={{ mt: 1 }}>
                  {selectedShare.files.map((file, idx) => (
                    <Chip
                      key={idx}
                      label={`${file.name} (${formatFileSize(file.size)})`}
                      size="small"
                      sx={{ mr: 0.5, mb: 0.5 }}
                    />
                  ))}
                </Box>
              </Box>

              {/* Restrictions */}
              <Box>
                <Typography variant="caption" color="text.secondary" gutterBottom>
                  Restrictions
                </Typography>
                <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                  {selectedShare.restrictions.passwordEnabled && (
                    <Chip icon={<Lock />} label="Password Protected" size="small" color="warning" variant="outlined" />
                  )}
                  {selectedShare.restrictions.viewOnlyEnabled && (
                    <Chip icon={<Visibility />} label="View Only" size="small" color="info" variant="outlined" />
                  )}
                  {selectedShare.restrictions.downloadLimitEnabled && (
                    <Chip icon={<Download />} label={`${selectedShare.restrictions.downloadLimit} downloads max`} size="small" variant="outlined" />
                  )}
                  {selectedShare.restrictions.expiryEnabled && (
                    <Chip icon={<Schedule />} label={`Expires ${formatDate(selectedShare.restrictions.expiryDate)}`} size="small" variant="outlined" />
                  )}
                  {selectedShare.restrictions.oneTimeLink && (
                    <Chip label="One-time link" size="small" color="error" variant="outlined" />
                  )}
                  {!selectedShare.restrictions.passwordEnabled &&
                    !selectedShare.restrictions.viewOnlyEnabled &&
                    !selectedShare.restrictions.downloadLimitEnabled &&
                    !selectedShare.restrictions.expiryEnabled &&
                    !selectedShare.restrictions.oneTimeLink && (
                      <Typography variant="body2" color="text.secondary">
                        No restrictions
                      </Typography>
                    )}
                </Box>
              </Box>
            </Box>
          ) : (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <QrCode2 sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
              <Typography variant="body2" color="text.secondary">
                Select a share to view details
              </Typography>
            </Box>
          )}
        </Paper>
      </Box>
    </Container>
  );
};

export default DashboardPage;
