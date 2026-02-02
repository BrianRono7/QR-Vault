import React from 'react';
import { Box, Typography, Button, Stack } from '@mui/material';
import { Delete } from '@mui/icons-material';
import { useFileContext } from '../../context/FileContext';
import FilePreview from './FilePreview';
import { formatFileSize } from '../../utils/fileUtils';

const FileList: React.FC = () => {
  const { files, removeFile, clearFiles, shareLink } = useFileContext();

  if (files.length === 0) {
    return null;
  }

  const totalSize = files.reduce((acc, file) => acc + file.size, 0);

  return (
    <Box sx={{ mt: 3 }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 2,
        }}
      >
        <Box>
          <Typography variant="subtitle1" fontWeight={600}>
            Uploaded Files ({files.length})
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Total size: {formatFileSize(totalSize)}
          </Typography>
        </Box>

        <Button
          size="small"
          color="error"
          startIcon={<Delete />}
          onClick={clearFiles}
          sx={{ textTransform: 'none' }}
        >
          Clear all
        </Button>
      </Box>

      <Stack spacing={1}>
        {files.map((file) => (
          <FilePreview
            key={file.id}
            file={file}
            onRemove={removeFile}
            disabled={!!shareLink}
          />
        ))}
      </Stack>
    </Box>
  );
};

export default FileList;
