import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Box, Typography, Paper, IconButton, Tooltip, Snackbar, Alert } from '@mui/material';
import { Download, ContentCopy, Check } from '@mui/icons-material';
import { useFileContext } from '../../context/FileContext';

const QRCodeDisplay: React.FC = () => {
  const { shareLink } = useFileContext();
  const qrRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = React.useState(false);
  const [downloaded, setDownloaded] = React.useState(false);

  if (!shareLink) {
    return null;
  }

  const handleDownloadQR = () => {
    if (!qrRef.current) return;

    const svg = qrRef.current.querySelector('svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width * 2;
      canvas.height = img.height * 2;
      ctx?.scale(2, 2);
      ctx?.drawImage(img, 0, 0);

      const pngFile = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = `shareview-qr-${shareLink.shortCode}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
      setDownloaded(true);
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareLink.url);
      setCopied(true);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <>
      <Paper
        elevation={0}
        sx={{
          p: 3,
          textAlign: 'center',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 3,
        }}
      >
        <Typography variant="h6" fontWeight={600} gutterBottom>
          Your Share Link is Ready!
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Scan this QR code or share the link below
        </Typography>

        <Box
          ref={qrRef}
          sx={{
            display: 'inline-block',
            p: 3,
            bgcolor: 'white',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'grey.200',
            mb: 3,
          }}
        >
          <QRCodeSVG
            value={shareLink.url}
            size={180}
            level="H"
            includeMargin={false}
            bgColor="#ffffff"
            fgColor="#1e293b"
          />
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
            p: 1.5,
            bgcolor: 'grey.50',
            borderRadius: 2,
            mb: 2,
          }}
        >
          <Typography
            variant="body2"
            sx={{
              fontFamily: 'monospace',
              fontSize: '0.85rem',
              color: 'text.secondary',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: 250,
            }}
          >
            {shareLink.url}
          </Typography>

          <Tooltip title="Copy link">
            <IconButton size="small" onClick={handleCopyLink}>
              {copied ? <Check color="success" fontSize="small" /> : <ContentCopy fontSize="small" />}
            </IconButton>
          </Tooltip>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
          <Tooltip title="Download QR Code">
            <IconButton
              onClick={handleDownloadQR}
              sx={{
                bgcolor: 'primary.main',
                color: 'white',
                '&:hover': { bgcolor: 'primary.dark' },
              }}
            >
              <Download />
            </IconButton>
          </Tooltip>
        </Box>
      </Paper>

      <Snackbar
        open={copied}
        autoHideDuration={2000}
        onClose={() => setCopied(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled">
          Link copied to clipboard!
        </Alert>
      </Snackbar>

      <Snackbar
        open={downloaded}
        autoHideDuration={2000}
        onClose={() => setDownloaded(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled">
          QR code downloaded!
        </Alert>
      </Snackbar>
    </>
  );
};

export default QRCodeDisplay;
