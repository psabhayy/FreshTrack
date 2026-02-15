import React, { useState, useEffect } from 'react';
import { 
  Snackbar, 
  Alert, 
  IconButton, 
  Badge,
  Popover,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Typography,
  Box,
  Chip
} from '@mui/material';
import { 
  Notifications as NotificationsIcon, 
  Warning as WarningIcon,
  Info as InfoIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon,
  Close as CloseIcon
} from '@mui/icons-material';

const InAppNotifications = ({ notifications = [], onMarkAsRead, onClearAll }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [snackbarNotification, setSnackbarNotification] = useState(null);

  const unreadCount = notifications.filter(n => !n.read).length;
  const open = Boolean(anchorEl);

  // Show snackbar for new notifications
  useEffect(() => {
    const latestUnread = notifications
      .filter(n => !n.read && n.showAsSnackbar)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];
    
    if (latestUnread) {
      setSnackbarNotification(latestUnread);
    }
  }, [notifications]);

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleSnackbarClose = () => {
    setSnackbarNotification(null);
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'warning':
        return <WarningIcon color="warning" />;
      case 'error':
        return <ErrorIcon color="error" />;
      case 'success':
        return <SuccessIcon color="success" />;
      default:
        return <InfoIcon color="info" />;
    }
  };

  const getNotificationSeverity = (type) => {
    switch (type) {
      case 'warning':
        return 'warning';
      case 'error':
        return 'error';
      case 'success':
        return 'success';
      default:
        return 'info';
    }
  };

  const formatTimestamp = (timestamp) => {
    const now = new Date();
    const notificationTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now - notificationTime) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  return (
    <>
      {/* Notification Bell Icon */}
      <IconButton 
        color="inherit" 
        onClick={handleClick}
        aria-label={`${unreadCount} unread notifications`}
      >
        <Badge badgeContent={unreadCount} color="error">
          <NotificationsIcon />
        </Badge>
      </IconButton>

      {/* Notifications Popover */}
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        PaperProps={{
          sx: { width: 350, maxHeight: 400 }
        }}
      >
        <Box sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Typography variant="h6">Notifications</Typography>
            {notifications.length > 0 && (
              <Chip 
                label="Clear All" 
                size="small" 
                onClick={onClearAll}
                variant="outlined"
              />
            )}
          </Box>
          
          {notifications.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
              No notifications
            </Typography>
          ) : (
            <List sx={{ maxHeight: 300, overflow: 'auto' }}>
              {notifications.map((notification) => (
                <ListItem 
                  key={notification.id}
                  sx={{ 
                    borderLeft: !notification.read ? '3px solid #1976d2' : 'none',
                    backgroundColor: !notification.read ? 'rgba(25, 118, 210, 0.04)' : 'transparent',
                    cursor: 'pointer'
                  }}
                  onClick={() => onMarkAsRead(notification.id)}
                >
                  <ListItemIcon>
                    {getNotificationIcon(notification.type)}
                  </ListItemIcon>
                  <ListItemText
                    primary={notification.title}
                    secondary={
                      <Box>
                        <Typography variant="body2" color="text.secondary">
                          {notification.message}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatTimestamp(notification.timestamp)}
                        </Typography>
                      </Box>
                    }
                  />
                </ListItem>
              ))}
            </List>
          )}
        </Box>
      </Popover>

      {/* Snackbar for new notifications */}
      {snackbarNotification && (
        <Snackbar
          open={Boolean(snackbarNotification)}
          autoHideDuration={6000}
          onClose={handleSnackbarClose}
          action={
            <IconButton
              size="small"
              aria-label="close"
              color="inherit"
              onClick={handleSnackbarClose}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          }
        >
          <Alert 
            onClose={handleSnackbarClose} 
            severity={getNotificationSeverity(snackbarNotification.type)}
            variant="filled"
          >
            <Typography variant="body2" fontWeight="bold">
              {snackbarNotification.title}
            </Typography>
            <Typography variant="body2">
              {snackbarNotification.message}
            </Typography>
          </Alert>
        </Snackbar>
      )}
    </>
  );
};

export default InAppNotifications;
