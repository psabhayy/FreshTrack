import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  Typography,
  Switch,
  FormControlLabel,
  FormGroup,
  Divider,
  Box,
  TextField,
  Chip,
  Button,
  Alert,
  Snackbar
} from '@mui/material';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import notificationService from '../services/notification';

const NotificationSettings = () => {
  const [preferences, setPreferences] = useState(notificationService.getDefaultPreferences());
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [alertSeverity, setAlertSeverity] = useState('success');

  const handleSwitchChange = (path) => (event) => {
    const keys = path.split('.');
    const newPreferences = { ...preferences };
    
    let current = newPreferences;
    for (let i = 0; i < keys.length - 1; i++) {
      current = current[keys[i]];
    }
    current[keys[keys.length - 1]] = event.target.checked;
    
    setPreferences(newPreferences);
  };

  const handleTimeChange = (field) => (newValue) => {
    const timeString = newValue ? `${newValue.getHours().toString().padStart(2, '0')}:${newValue.getMinutes().toString().padStart(2, '0')}` : '';
    
    setPreferences(prev => ({
      ...prev,
      quietHours: {
        ...prev.quietHours,
        [field]: timeString
      }
    }));
  };

  const handleExpiryDaysChange = (newDays) => {
    setPreferences(prev => ({
      ...prev,
      expiryAlerts: {
        ...prev.expiryAlerts,
        daysBeforeExpiry: newDays
      }
    }));
  };

  const addExpiryDay = (day) => {
    if (!preferences.expiryAlerts.daysBeforeExpiry.includes(day)) {
      const newDays = [...preferences.expiryAlerts.daysBeforeExpiry, day].sort((a, b) => a - b);
      handleExpiryDaysChange(newDays);
    }
  };

  const removeExpiryDay = (day) => {
    const newDays = preferences.expiryAlerts.daysBeforeExpiry.filter(d => d !== day);
    handleExpiryDaysChange(newDays);
  };

  const handleTestNotification = async () => {
    const testNotification = {
      id: `test_${Date.now()}`,
      title: 'Test Notification',
      message: 'This is a test notification from FreshTrack!',
      type: 'info',
      timestamp: new Date().toISOString(),
      read: false,
      showAsSnackbar: true,
      data: {}
    };

    notificationService.addNotification(testNotification);
    
    if (Notification.permission === 'granted') {
      new Notification(testNotification.title, {
        body: testNotification.message,
        icon: '/logo192.png'
      });
    }

    setAlertMessage('Test notification sent!');
    setAlertSeverity('success');
    setAlertOpen(true);
  };

  const handleRequestPermission = async () => {
    const result = await notificationService.requestPermission();
    
    setAlertMessage(result.message);
    setAlertSeverity(result.success ? 'success' : 'warning');
    setAlertOpen(true);
  };

  const savePreferences = () => {
    // In a real app, you would save these to your backend or local storage
    localStorage.setItem('notification_preferences', JSON.stringify(preferences));
    setAlertMessage('Notification preferences saved!');
    setAlertSeverity('success');
    setAlertOpen(true);
  };

  // Load preferences on component mount
  useEffect(() => {
    const saved = localStorage.getItem('notification_preferences');
    if (saved) {
      try {
        const savedPreferences = JSON.parse(saved);
        setPreferences({ ...notificationService.getDefaultPreferences(), ...savedPreferences });
      } catch (error) {
        console.error('Failed to load notification preferences:', error);
      }
    }
  }, []);

  const parseTime = (timeString) => {
    if (!timeString) return null;
    const [hours, minutes] = timeString.split(':');
    const date = new Date();
    date.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    return date;
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Card>
        <CardHeader title="Notification Settings" />
        <CardContent>
          <FormGroup>
            <Typography variant="h6" gutterBottom>
              Notification Types
            </Typography>
            
            <FormControlLabel
              control={
                <Switch
                  checked={preferences.inAppNotifications}
                  onChange={handleSwitchChange('inAppNotifications')}
                />
              }
              label="In-app notifications"
            />
            
            <FormControlLabel
              control={
                <Switch
                  checked={preferences.pushNotifications}
                  onChange={handleSwitchChange('pushNotifications')}
                />
              }
              label="Push notifications"
            />
            
            <FormControlLabel
              control={
                <Switch
                  checked={preferences.emailNotifications}
                  onChange={handleSwitchChange('emailNotifications')}
                />
              }
              label="Email notifications"
            />

            <Divider sx={{ my: 2 }} />

            <Typography variant="h6" gutterBottom>
              Expiry Alerts
            </Typography>
            
            <FormControlLabel
              control={
                <Switch
                  checked={preferences.expiryAlerts.enabled}
                  onChange={handleSwitchChange('expiryAlerts.enabled')}
                />
              }
              label="Enable expiry alerts"
            />

            {preferences.expiryAlerts.enabled && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" gutterBottom>
                  Alert me when items expire in:
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                  {preferences.expiryAlerts.daysBeforeExpiry.map(day => (
                    <Chip
                      key={day}
                      label={`${day} day${day === 1 ? '' : 's'}`}
                      onDelete={() => removeExpiryDay(day)}
                      color="primary"
                      variant="outlined"
                    />
                  ))}
                </Box>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {[1, 2, 3, 5, 7, 14].filter(day => 
                    !preferences.expiryAlerts.daysBeforeExpiry.includes(day)
                  ).map(day => (
                    <Chip
                      key={day}
                      label={`${day} day${day === 1 ? '' : 's'}`}
                      onClick={() => addExpiryDay(day)}
                      variant="outlined"
                    />
                  ))}
                </Box>
              </Box>
            )}

            <Divider sx={{ my: 2 }} />

            <Typography variant="h6" gutterBottom>
              Quiet Hours
            </Typography>
            
            <FormControlLabel
              control={
                <Switch
                  checked={preferences.quietHours.enabled}
                  onChange={handleSwitchChange('quietHours.enabled')}
                />
              }
              label="Enable quiet hours"
            />

            {preferences.quietHours.enabled && (
              <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                <TimePicker
                  label="Start time"
                  value={parseTime(preferences.quietHours.start)}
                  onChange={handleTimeChange('start')}
                  renderInput={(params) => <TextField {...params} />}
                />
                <TimePicker
                  label="End time"
                  value={parseTime(preferences.quietHours.end)}
                  onChange={handleTimeChange('end')}
                  renderInput={(params) => <TextField {...params} />}
                />
              </Box>
            )}

            <Divider sx={{ my: 2 }} />

            <Typography variant="h6" gutterBottom>
              Actions
            </Typography>

            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                onClick={handleTestNotification}
              >
                Test Notification
              </Button>
              
              {Notification.permission !== 'granted' && (
                <Button
                  variant="outlined"
                  onClick={handleRequestPermission}
                >
                  Request Permission
                </Button>
              )}
              
              <Button
                variant="contained"
                onClick={savePreferences}
              >
                Save Settings
              </Button>
            </Box>

            {Notification.permission === 'denied' && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                Notifications are blocked. Please enable them in your browser settings.
              </Alert>
            )}
          </FormGroup>
        </CardContent>
      </Card>

      <Snackbar
        open={alertOpen}
        autoHideDuration={6000}
        onClose={() => setAlertOpen(false)}
      >
        <Alert severity={alertSeverity} onClose={() => setAlertOpen(false)}>
          {alertMessage}
        </Alert>
      </Snackbar>
    </LocalizationProvider>
  );
};

export default NotificationSettings;
