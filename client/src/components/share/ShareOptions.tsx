import React, { useState } from 'react';
import {
  Box,
  Button,
  Stack,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Snackbar,
  Alert,
} from '@mui/material';
import {
  Download,
  Email,
  ContentCopy,
  WhatsApp,
  Telegram,
  Share,
} from '@mui/icons-material';
import { useFileContext } from '../../context/FileContext';

const ShareOptions: React.FC = () => {
  const { shareLink } = useFileContext();
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  if (!shareLink) {
    return null;
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareLink.url);
      setSnackbar({ open: true, message: 'Link copied to clipboard!', severity: 'success' });
    } catch (err) {
      setSnackbar({ open: true, message: 'Failed to copy link', severity: 'error' });
    }
  };

  const handleDownloadQR = () => {
    // This functionality is in QRCodeDisplay, but we can trigger it from here
    const downloadEvent = new CustomEvent('downloadQR');
    window.dispatchEvent(downloadEvent);
  };

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(`Check out these files I shared with you: ${shareLink.url}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const handleTelegramShare = () => {
    const text = encodeURIComponent(`Check out these files I shared with you: ${shareLink.url}`);
    window.open(`https://t.me/share/url?url=${encodeURIComponent(shareLink.url)}&text=${text}`, '_blank');
  };

  const handleEmailSend = () => {
    const subject = encodeURIComponent('Files shared via ShareView');
    const body = encodeURIComponent(
      `Hi,\n\nI've shared some files with you via ShareView.\n\nAccess them here: ${shareLink.url}\n\nBest regards`
    );
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    setEmailDialogOpen(false);
    setEmail('');
    setSnackbar({ open: true, message: 'Email client opened!', severity: 'success' });
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'ShareView - Shared Files',
          text: 'Check out these files I shared with you',
          url: shareLink.url,
        });
      } catch (err) {
        // User cancelled share
      }
    }
  };

  return (
    <>
      <Box sx={{ mt: 3 }}>
        <Typography variant="subtitle1" fontWeight={600} gutterBottom>
          Share Options
        </Typography>

        <Stack spacing={1.5}>
          <Button
            variant="contained"
            startIcon={<ContentCopy />}
            onClick={handleCopyLink}
            fullWidth
          >
            Copy Link
          </Button>

          <Button
            variant="outlined"
            startIcon={<Email />}
            onClick={() => setEmailDialogOpen(true)}
            fullWidth
          >
            Send via Email
          </Button>

          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="outlined"
              startIcon={<WhatsApp />}
              onClick={handleWhatsAppShare}
              sx={{
                flex: 1,
                color: '#25D366',
                borderColor: '#25D366',
                '&:hover': {
                  borderColor: '#25D366',
                  bgcolor: 'rgba(37, 211, 102, 0.08)',
                },
              }}
            >
              WhatsApp
            </Button>

            <Button
              variant="outlined"
              startIcon={<Telegram />}
              onClick={handleTelegramShare}
              sx={{
                flex: 1,
                color: '#0088cc',
                borderColor: '#0088cc',
                '&:hover': {
                  borderColor: '#0088cc',
                  bgcolor: 'rgba(0, 136, 204, 0.08)',
                },
              }}
            >
              Telegram
            </Button>
          </Box>

          {'share' in navigator && (
            <Button
              variant="outlined"
              startIcon={<Share />}
              onClick={handleNativeShare}
              fullWidth
            >
              More Options...
            </Button>
          )}
        </Stack>
      </Box>

      {/* Email Dialog */}
      <Dialog open={emailDialogOpen} onClose={() => setEmailDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Send via Email</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Enter the recipient's email address to share the link.
          </Typography>
          <TextField
            autoFocus
            fullWidth
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="recipient@example.com"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEmailDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleEmailSend}
            disabled={!email || !email.includes('@')}
          >
            Open Email Client
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
};

export default ShareOptions;
