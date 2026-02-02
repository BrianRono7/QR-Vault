import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  IconButton,
  Tooltip,
  Button,
} from '@mui/material';
import {
  CloudUpload,
  GitHub,
  DarkMode,
  Dashboard,
  Share,
  FolderShared,
} from '@mui/icons-material';
import { Link, useLocation } from 'react-router-dom';

const Header: React.FC = () => {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: <Dashboard fontSize="small" /> },
    { path: '/share', label: 'Share', icon: <Share fontSize="small" /> },
    { path: '/shared-with-me', label: 'Shared With Me', icon: <FolderShared fontSize="small" /> },
  ];

  return (
    <AppBar
      position="static"
      color="transparent"
      elevation={0}
      sx={{
        borderBottom: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Toolbar>
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
          <CloudUpload sx={{ color: 'primary.main', mr: 1.5, fontSize: 28 }} />
          <Typography
            variant="h6"
            component="span"
            sx={{
              fontWeight: 700,
              color: 'text.primary',
              letterSpacing: '-0.5px',
            }}
          >
            ShareView
          </Typography>
        </Link>

        {/* Navigation */}
        <Box sx={{ display: 'flex', gap: 1, ml: 4 }}>
          {navItems.map((item) => (
            <Button
              key={item.path}
              component={Link}
              to={item.path}
              startIcon={item.icon}
              sx={{
                color: location.pathname === item.path ? 'primary.main' : 'text.secondary',
                fontWeight: location.pathname === item.path ? 600 : 400,
                bgcolor: location.pathname === item.path ? 'primary.50' : 'transparent',
                '&:hover': {
                  bgcolor: location.pathname === item.path ? 'primary.100' : 'grey.100',
                },
              }}
            >
              {item.label}
            </Button>
          ))}
        </Box>

        <Box sx={{ flexGrow: 1 }} />

        <Tooltip title="Toggle dark mode">
          <IconButton size="small" sx={{ mr: 1 }}>
            <DarkMode />
          </IconButton>
        </Tooltip>

        <Tooltip title="View on GitHub">
          <IconButton
            size="small"
            component="a"
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            <GitHub />
          </IconButton>
        </Tooltip>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
