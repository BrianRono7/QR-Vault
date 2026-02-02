import React from 'react';
import { Box, Typography, IconButton, LinearProgress, Paper, Chip } from '@mui/material';
import { Close, Image, VideoFile, PictureAsPdf, InsertDriveFile } from '@mui/icons-material';
import { FileItem } from '../../types';
import { formatFileSize, isImageFile, isVideoFile, isPdfFile } from '../../utils/fileUtils';

interface FilePreviewProps {
  file: FileItem;
  onRemove: (id: string) => void;
  disabled?: boolean;
}

const FilePreview: React.FC<FilePreviewProps> = ({ file, onRemove, disabled }) => {
  const getFileIcon = () => {
    if (isImageFile(file.type)) return <Image sx={{ color: 'primary.main' }} />;
    if (isVideoFile(file.type)) return <VideoFile sx={{ color: 'secondary.main' }} />;
    if (isPdfFile(file.type)) return <PictureAsPdf sx={{ color: 'error.main' }} />;
    return <InsertDriveFile sx={{ color: 'grey.500' }} />;
  };

  const getFileTypeLabel = () => {
    if (isImageFile(file.type)) return 'Image';
    if (isVideoFile(file.type)) return 'Video';
    if (isPdfFile(file.type)) return 'PDF';
    return 'File';
  };

  const renderPreview = () => {
    if (isImageFile(file.type) && file.preview) {
      return (
        <Box
          component="img"
          src={file.preview}
          alt={file.name}
          sx={{
            width: 48,
            height: 48,
            objectFit: 'cover',
            borderRadius: 1,
          }}
        />
      );
    }

    if (isVideoFile(file.type) && file.preview) {
      return (
        <Box
          component="video"
          src={file.preview}
          sx={{
            width: 48,
            height: 48,
            objectFit: 'cover',
            borderRadius: 1,
          }}
        />
      );
    }

    return (
      <Box
        sx={{
          width: 48,
          height: 48,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'grey.100',
          borderRadius: 1,
        }}
      >
        {getFileIcon()}
      </Box>
    );
  };

  return (
    <Paper
      elevation={0}
      sx={{
        display: 'flex',
        alignItems: 'center',
        p: 1.5,
        gap: 2,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        transition: 'all 0.2s',
        '&:hover': {
          borderColor: 'primary.light',
          bgcolor: 'grey.50',
        },
      }}
    >
      {renderPreview()}

      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography
          variant="body2"
          sx={{
            fontWeight: 500,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {file.name}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
          <Chip
            label={getFileTypeLabel()}
            size="small"
            sx={{
              height: 20,
              fontSize: '0.7rem',
              bgcolor: 'grey.100',
            }}
          />
          <Typography variant="caption" color="text.secondary">
            {formatFileSize(file.size)}
          </Typography>
        </Box>

        {file.status === 'uploading' && (
          <LinearProgress
            variant="determinate"
            value={file.uploadProgress}
            sx={{ mt: 1, borderRadius: 1 }}
          />
        )}
      </Box>

      <IconButton
        size="small"
        onClick={() => onRemove(file.id)}
        disabled={disabled}
        sx={{
          color: 'grey.400',
          '&:hover': {
            color: 'error.main',
            bgcolor: 'error.lighter',
          },
        }}
      >
        <Close fontSize="small" />
      </IconButton>
    </Paper>
  );
};

export default FilePreview;
