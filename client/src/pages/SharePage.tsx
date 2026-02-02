import React from 'react';
import { Box, Container, Typography, Button, CircularProgress } from '@mui/material';
import { Send, Refresh } from '@mui/icons-material';
import { useFileContext } from '../context/FileContext';
import DropZone from '../components/upload/DropZone';
import FileList from '../components/upload/FileList';
import QRCodeDisplay from '../components/share/QRCodeDisplay';
import ShareOptions from '../components/share/ShareOptions';
import RestrictionSettings from '../components/restrictions/RestrictionSettings';

const SharePage: React.FC = () => {
  const { files, shareLink, generateShareLink, clearFiles, isGenerating } = useFileContext();

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <Typography variant="h4" fontWeight={700} gutterBottom>
          Share Files Securely
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto' }}>
          Upload your files, generate a QR code, and share with anyone.
          Add password protection, download limits, and expiry dates for extra security.
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: 4,
        }}
      >
        {/* Left Column - Upload & Files */}
        <Box sx={{ flex: { xs: '1 1 auto', md: '1 1 58%' } }}>
          <DropZone />
          <FileList />

          {files.length > 0 && !shareLink && (
            <Box sx={{ mt: 3 }}>
              <Button
                variant="contained"
                size="large"
                fullWidth
                startIcon={isGenerating ? <CircularProgress size={20} color="inherit" /> : <Send />}
                onClick={generateShareLink}
                disabled={isGenerating}
                sx={{ py: 1.5 }}
              >
                {isGenerating ? 'Generating Link...' : 'Generate Share Link'}
              </Button>
            </Box>
          )}

          {shareLink && (
            <Box sx={{ mt: 3 }}>
              <Button
                variant="outlined"
                size="large"
                fullWidth
                startIcon={<Refresh />}
                onClick={clearFiles}
                sx={{ py: 1.5 }}
              >
                Share New Files
              </Button>
            </Box>
          )}
        </Box>

        {/* Right Column - Settings & QR */}
        <Box sx={{ flex: { xs: '1 1 auto', md: '1 1 42%' } }}>
          {!shareLink ? (
            <RestrictionSettings />
          ) : (
            <>
              <QRCodeDisplay />
              <ShareOptions />

              {/* Show applied restrictions */}
              <Box sx={{ mt: 3, p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                  Applied Restrictions
                </Typography>
                <Box component="ul" sx={{ m: 0, pl: 2, '& li': { mb: 0.5 } }}>
                  {shareLink.restrictions.passwordEnabled && (
                    <Typography component="li" variant="body2" color="text.secondary">
                      Password protected
                    </Typography>
                  )}
                  {shareLink.restrictions.downloadLimitEnabled && (
                    <Typography component="li" variant="body2" color="text.secondary">
                      Max {shareLink.restrictions.downloadLimit} downloads
                    </Typography>
                  )}
                  {shareLink.restrictions.expiryEnabled && (
                    <Typography component="li" variant="body2" color="text.secondary">
                      Expires: {new Date(shareLink.restrictions.expiryDate).toLocaleString()}
                    </Typography>
                  )}
                  {shareLink.restrictions.viewOnlyEnabled && (
                    <Typography component="li" variant="body2" color="text.secondary">
                      View only (no downloads)
                    </Typography>
                  )}
                  {shareLink.restrictions.oneTimeLink && (
                    <Typography component="li" variant="body2" color="text.secondary">
                      One-time link (expires after first access)
                    </Typography>
                  )}
                  {!shareLink.restrictions.passwordEnabled &&
                    !shareLink.restrictions.downloadLimitEnabled &&
                    !shareLink.restrictions.expiryEnabled &&
                    !shareLink.restrictions.viewOnlyEnabled &&
                    !shareLink.restrictions.oneTimeLink && (
                      <Typography component="li" variant="body2" color="text.secondary">
                        No restrictions applied
                      </Typography>
                    )}
                </Box>
              </Box>
            </>
          )}
        </Box>
      </Box>
    </Container>
  );
};

export default SharePage;
