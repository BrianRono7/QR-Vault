import React, { useCallback } from 'react';
import { useDropzone, FileRejection } from 'react-dropzone';
import { Box, Typography, Paper } from '@mui/material';
import { CloudUpload, InsertDriveFile, Image, VideoFile, PictureAsPdf } from '@mui/icons-material';
import { ACCEPTED_FILE_TYPES, MAX_FILE_SIZE } from '../../types';
import { useFileContext } from '../../context/FileContext';

const DropZone: React.FC = () => {
  const { addFiles, shareLink } = useFileContext();

  const onDrop = useCallback(
    (acceptedFiles: File[], rejectedFiles: FileRejection[]) => {
      if (acceptedFiles.length > 0) {
        addFiles(acceptedFiles);
      }
      if (rejectedFiles.length > 0) {
        console.error('Rejected files:', rejectedFiles);
      }
    },
    [addFiles]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: ACCEPTED_FILE_TYPES,
    maxSize: MAX_FILE_SIZE,
    disabled: !!shareLink,
  });

  const getBorderColor = () => {
    if (shareLink) return 'grey.300';
    if (isDragReject) return 'error.main';
    if (isDragActive) return 'primary.main';
    return 'grey.300';
  };

  const getBackgroundColor = () => {
    if (shareLink) return 'grey.50';
    if (isDragReject) return 'error.lighter';
    if (isDragActive) return 'primary.lighter';
    return 'background.paper';
  };

  return (
    <Paper
      {...getRootProps()}
      elevation={0}
      sx={{
        border: '2px dashed',
        borderColor: getBorderColor(),
        borderRadius: 3,
        p: 6,
        textAlign: 'center',
        cursor: shareLink ? 'not-allowed' : 'pointer',
        bgcolor: getBackgroundColor(),
        transition: 'all 0.2s ease-in-out',
        opacity: shareLink ? 0.6 : 1,
        '&:hover': {
          borderColor: shareLink ? 'grey.300' : 'primary.main',
          bgcolor: shareLink ? 'grey.50' : 'primary.lighter',
        },
      }}
    >
      <input {...getInputProps()} />

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          gap: 1,
          mb: 2,
        }}
      >
        <Image sx={{ fontSize: 32, color: 'primary.light' }} />
        <VideoFile sx={{ fontSize: 32, color: 'secondary.light' }} />
        <PictureAsPdf sx={{ fontSize: 32, color: 'error.light' }} />
        <InsertDriveFile sx={{ fontSize: 32, color: 'grey.400' }} />
      </Box>

      <CloudUpload
        sx={{
          fontSize: 48,
          color: isDragActive ? 'primary.main' : 'grey.400',
          mb: 2,
        }}
      />

      <Typography variant="h6" color="text.primary" gutterBottom>
        {isDragActive
          ? 'Drop your files here'
          : shareLink
          ? 'Link generated - clear to upload new files'
          : 'Drag & drop files here'}
      </Typography>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        or click to browse from your computer
      </Typography>

      <Typography variant="caption" color="text.secondary">
        Supported: Images (JPG, PNG, GIF, WebP), Videos (MP4, WebM, MOV), PDFs
      </Typography>

      <Typography variant="caption" display="block" color="text.secondary">
        Max file size: 100MB
      </Typography>
    </Paper>
  );
};

export default DropZone;
