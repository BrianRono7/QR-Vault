import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider, CssBaseline, Box } from '@mui/material';
import theme from './theme/muiTheme';
import { FileProvider } from './context/FileContext';
import Header from './components/common/Header';
import DashboardPage from './pages/DashboardPage';
import SharePage from './pages/SharePage';
import SharedWithMePage from './pages/SharedWithMePage';
import AccessPage from './pages/AccessPage';

const App: React.FC = () => {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <FileProvider>
        <Router>
          <Box
            sx={{
              minHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
              bgcolor: 'background.default',
            }}
          >
            <Header />
            <Box component="main" sx={{ flexGrow: 1 }}>
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/share" element={<SharePage />} />
                <Route path="/shared-with-me" element={<SharedWithMePage />} />
                <Route path="/share/:shortCode" element={<AccessPage />} />
              </Routes>
            </Box>
          </Box>
        </Router>
      </FileProvider>
    </ThemeProvider>
  );
};

export default App;
