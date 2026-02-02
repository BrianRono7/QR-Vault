import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  IconButton,
  Divider,
  Button,
  Chip,
  TextField,
  InputAdornment,
} from '@mui/material';
import {
  Link as LinkIcon,
  Delete,
  OpenInNew,
  FolderShared,
  Search,
  Add,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

interface AccessedLink {
  shortCode: string;
  url: string;
  accessedAt: string;
  fileCount?: number;
}

const SharedWithMePage: React.FC = () => {
  const navigate = useNavigate();
  const [accessedLinks, setAccessedLinks] = useState<AccessedLink[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [newLinkInput, setNewLinkInput] = useState('');

  useEffect(() => {
    // Load accessed links from localStorage
    const saved = JSON.parse(localStorage.getItem('shareview_accessed_links') || '[]');
    setAccessedLinks(saved.reverse()); // Most recent first
  }, []);

  const handleDeleteLink = (shortCode: string) => {
    const updated = accessedLinks.filter((link) => link.shortCode !== shortCode);
    setAccessedLinks(updated);
    localStorage.setItem('shareview_accessed_links', JSON.stringify(updated.reverse()));
  };

  const handleOpenLink = (url: string) => {
    window.open(url, '_blank');
  };

  const handleAddLink = () => {
    if (!newLinkInput.trim()) return;

    // Extract shortCode from URL or use as-is
    let shortCode = newLinkInput.trim();
    if (shortCode.includes('/share/')) {
      shortCode = shortCode.split('/share/').pop() || shortCode;
    }

    const url = `${window.location.origin}/share/${shortCode}`;

    // Check if already exists
    if (accessedLinks.some((link) => link.shortCode === shortCode)) {
      navigate(`/share/${shortCode}`);
      return;
    }

    const newLink: AccessedLink = {
      shortCode,
      url,
      accessedAt: new Date().toISOString(),
    };

    const updated = [newLink, ...accessedLinks];
    setAccessedLinks(updated);
    localStorage.setItem('shareview_accessed_links', JSON.stringify(updated.reverse()));
    setNewLinkInput('');

    // Navigate to the link
    navigate(`/share/${shortCode}`);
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

  const filteredLinks = accessedLinks.filter((link) =>
    link.shortCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
    link.url.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight={700}>
          Shared With Me
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Links you've accessed or saved
        </Typography>
      </Box>

      {/* Add Link Input */}
      <Paper
        elevation={0}
        sx={{
          p: 3,
          mb: 3,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
        }}
      >
        <Typography variant="subtitle2" fontWeight={600} gutterBottom>
          Access a Share Link
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Enter share code or full URL"
            value={newLinkInput}
            onChange={(e) => setNewLinkInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAddLink()}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LinkIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
            }}
          />
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={handleAddLink}
            disabled={!newLinkInput.trim()}
          >
            Open
          </Button>
        </Box>
      </Paper>

      {/* Search */}
      {accessedLinks.length > 0 && (
        <TextField
          fullWidth
          size="small"
          placeholder="Search links..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          sx={{ mb: 3 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search fontSize="small" color="action" />
              </InputAdornment>
            ),
          }}
        />
      )}

      {/* Links List */}
      <Paper
        elevation={0}
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle1" fontWeight={600}>
            Recent Links ({filteredLinks.length})
          </Typography>
        </Box>

        {filteredLinks.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <FolderShared sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
            <Typography variant="body1" color="text.secondary" gutterBottom>
              {searchQuery ? 'No links match your search' : 'No links accessed yet'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {searchQuery
                ? 'Try a different search term'
                : 'Enter a share code above to access shared files'}
            </Typography>
          </Box>
        ) : (
          <List sx={{ py: 0 }}>
            {filteredLinks.map((link, index) => (
              <React.Fragment key={link.shortCode}>
                {index > 0 && <Divider />}
                <ListItem
                  disablePadding
                  secondaryAction={
                    <Box>
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenLink(link.url);
                        }}
                      >
                        <OpenInNew fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteLink(link.shortCode);
                        }}
                        color="error"
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Box>
                  }
                >
                  <ListItemButton
                    onClick={() => navigate(`/share/${link.shortCode}`)}
                    sx={{ py: 2 }}
                  >
                    <ListItemIcon>
                      <LinkIcon color="primary" />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body1" fontWeight={500}>
                            {link.shortCode}
                          </Typography>
                          {link.fileCount && (
                            <Chip
                              size="small"
                              label={`${link.fileCount} file${link.fileCount !== 1 ? 's' : ''}`}
                              variant="outlined"
                            />
                          )}
                        </Box>
                      }
                      secondary={
                        <Typography variant="caption" color="text.secondary">
                          Accessed {formatDate(link.accessedAt)}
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
    </Container>
  );
};

export default SharedWithMePage;
