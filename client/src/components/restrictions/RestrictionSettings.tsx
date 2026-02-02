import React from 'react';
import {
  Box,
  Paper,
  Typography,
  Switch,
  TextField,
  FormControlLabel,
  Divider,
  Slider,
  Collapse,
  InputAdornment,
  IconButton,
} from '@mui/material';
import {
  Lock,
  Download,
  Schedule,
  Visibility,
  LinkOff,
  Visibility as VisibilityIcon,
  VisibilityOff,
} from '@mui/icons-material';
import { useFileContext } from '../../context/FileContext';

const RestrictionSettings: React.FC = () => {
  const { restrictions, updateRestrictions, shareLink } = useFileContext();
  const [showPassword, setShowPassword] = React.useState(false);

  const isDisabled = !!shareLink;

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
        opacity: isDisabled ? 0.7 : 1,
      }}
    >
      <Typography variant="h6" fontWeight={600} gutterBottom>
        Access Restrictions
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Control how recipients can access your shared files
      </Typography>

      {/* Password Protection */}
      <Box sx={{ mb: 2 }}>
        <FormControlLabel
          control={
            <Switch
              checked={restrictions.passwordEnabled}
              onChange={(e) => updateRestrictions({ passwordEnabled: e.target.checked })}
              disabled={isDisabled}
            />
          }
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Lock fontSize="small" color="action" />
              <Typography variant="body2" fontWeight={500}>
                Password Protection
              </Typography>
            </Box>
          }
        />
        <Collapse in={restrictions.passwordEnabled}>
          <TextField
            fullWidth
            size="small"
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter password"
            value={restrictions.password}
            onChange={(e) => updateRestrictions({ password: e.target.value })}
            disabled={isDisabled}
            sx={{ mt: 1, ml: 4 }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isDisabled}
                  >
                    {showPassword ? <VisibilityOff fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        </Collapse>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Download Limit */}
      <Box sx={{ mb: 2 }}>
        <FormControlLabel
          control={
            <Switch
              checked={restrictions.downloadLimitEnabled}
              onChange={(e) => updateRestrictions({ downloadLimitEnabled: e.target.checked })}
              disabled={isDisabled}
            />
          }
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Download fontSize="small" color="action" />
              <Typography variant="body2" fontWeight={500}>
                Download Limit
              </Typography>
            </Box>
          }
        />
        <Collapse in={restrictions.downloadLimitEnabled}>
          <Box sx={{ ml: 4, mr: 2, mt: 1 }}>
            <Typography variant="caption" color="text.secondary">
              Maximum downloads: {restrictions.downloadLimit}
            </Typography>
            <Slider
              value={restrictions.downloadLimit}
              onChange={(_, value) => updateRestrictions({ downloadLimit: value as number })}
              min={1}
              max={100}
              step={1}
              disabled={isDisabled}
              marks={[
                { value: 1, label: '1' },
                { value: 25, label: '25' },
                { value: 50, label: '50' },
                { value: 100, label: '100' },
              ]}
            />
          </Box>
        </Collapse>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* Expiry Date */}
      <Box sx={{ mb: 2 }}>
        <FormControlLabel
          control={
            <Switch
              checked={restrictions.expiryEnabled}
              onChange={(e) => updateRestrictions({ expiryEnabled: e.target.checked })}
              disabled={isDisabled}
            />
          }
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Schedule fontSize="small" color="action" />
              <Typography variant="body2" fontWeight={500}>
                Expiry Date
              </Typography>
            </Box>
          }
        />
        <Collapse in={restrictions.expiryEnabled}>
          <TextField
            fullWidth
            size="small"
            type="datetime-local"
            value={restrictions.expiryDate}
            onChange={(e) => updateRestrictions({ expiryDate: e.target.value })}
            disabled={isDisabled}
            sx={{ mt: 1, ml: 4 }}
            inputProps={{
              min: new Date().toISOString().slice(0, 16),
            }}
          />
        </Collapse>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* View Only Mode */}
      <Box sx={{ mb: 2 }}>
        <FormControlLabel
          control={
            <Switch
              checked={restrictions.viewOnlyEnabled}
              onChange={(e) => updateRestrictions({ viewOnlyEnabled: e.target.checked })}
              disabled={isDisabled}
            />
          }
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Visibility fontSize="small" color="action" />
              <Typography variant="body2" fontWeight={500}>
                View Only (No Downloads)
              </Typography>
            </Box>
          }
        />
        <Typography variant="caption" color="text.secondary" sx={{ ml: 4, display: 'block' }}>
          Recipients can preview files but cannot download them
        </Typography>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* One-time Link */}
      <Box>
        <FormControlLabel
          control={
            <Switch
              checked={restrictions.oneTimeLink}
              onChange={(e) => updateRestrictions({ oneTimeLink: e.target.checked })}
              disabled={isDisabled}
            />
          }
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <LinkOff fontSize="small" color="action" />
              <Typography variant="body2" fontWeight={500}>
                One-time Link
              </Typography>
            </Box>
          }
        />
        <Typography variant="caption" color="text.secondary" sx={{ ml: 4, display: 'block' }}>
          Link becomes invalid after first access
        </Typography>
      </Box>
    </Paper>
  );
};

export default RestrictionSettings;
