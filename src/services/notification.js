/**
 * Notification Service
 * 
 * This service handles all types of notifications for the FreshTrack app:
 * - Push notifications via Firebase Cloud Messaging
 * - In-app notifications
 * - Email notifications
 * - Scheduled notifications for expiring items
 */

import { messaging } from '../firebase/firebase';
import { getToken, onMessage } from 'firebase/messaging';

class NotificationService {
  constructor() {
    this.notifications = [];
    this.listeners = [];
    this.fcmToken = null;
    this.isSupported = 'Notification' in window && 'serviceWorker' in navigator;
  }

  // Initialize the notification service
  async initialize() {
    if (!this.isSupported) {
      console.warn('Notifications not supported in this browser');
      return { success: false, message: 'Notifications not supported' };
    }

    try {
      // Register service worker
      await this.registerServiceWorker();
      
      // Request notification permission
      const permissionResult = await this.requestPermission();
      
      if (permissionResult.success) {
        // Get FCM token
        await this.getFCMToken();
        
        // Setup foreground message listener
        this.setupForegroundListener();
      }
      
      return permissionResult;
    } catch (error) {
      console.error('Failed to initialize notifications:', error);
      return { success: false, message: error.message };
    }
  }

  // Register service worker for background notifications
  async registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
        console.log('Service Worker registered successfully:', registration);
        return registration;
      } catch (error) {
        console.error('Service Worker registration failed:', error);
        throw error;
      }
    }
  }

  // Request notification permission from user
  async requestPermission() {
    if (!('Notification' in window)) {
      return { success: false, message: 'Notifications not supported' };
    }

    let permission = Notification.permission;

    if (permission === 'default') {
      permission = await Notification.requestPermission();
    }

    if (permission === 'granted') {
      return { success: true, message: 'Notification permission granted' };
    } else if (permission === 'denied') {
      return { success: false, message: 'Notification permission denied' };
    } else {
      return { success: false, message: 'Notification permission dismissed' };
    }
  }

  // Get FCM token for push notifications
  async getFCMToken() {
    try {
      const token = await getToken(messaging, {
        vapidKey: process.env.REACT_APP_VAPID_KEY // You'll need to add this to your .env
      });
      
      if (token) {
        this.fcmToken = token;
        console.log('FCM token obtained:', token);
        // Here you would typically send this token to your server
        // to store it for sending push notifications
        await this.saveTokenToServer(token);
        return token;
      } else {
        console.log('No registration token available.');
        return null;
      }
    } catch (error) {
      console.error('An error occurred while retrieving token:', error);
      return null;
    }
  }

  // Setup listener for foreground messages
  setupForegroundListener() {
    onMessage(messaging, (payload) => {
      console.log('Message received in foreground:', payload);
      
      // Create in-app notification
      const notification = {
        id: Date.now().toString(),
        title: payload.notification?.title || 'FreshTrack Notification',
        message: payload.notification?.body || 'You have a new notification',
        type: payload.data?.type || 'info',
        timestamp: new Date().toISOString(),
        read: false,
        showAsSnackbar: true,
        data: payload.data || {}
      };

      this.addNotification(notification);
    });
  }

  // Add in-app notification
  addNotification(notification) {
    this.notifications.unshift(notification);
    this.notifyListeners();
  }

  // Get all notifications
  getNotifications() {
    return this.notifications;
  }

  // Mark notification as read
  markAsRead(notificationId) {
    const notification = this.notifications.find(n => n.id === notificationId);
    if (notification) {
      notification.read = true;
      this.notifyListeners();
    }
  }

  // Clear all notifications
  clearAll() {
    this.notifications = [];
    this.notifyListeners();
  }

  // Add listener for notification changes
  addListener(callback) {
    this.listeners.push(callback);
  }

  // Remove listener
  removeListener(callback) {
    this.listeners = this.listeners.filter(l => l !== callback);
  }

  // Notify all listeners of changes
  notifyListeners() {
    this.listeners.forEach(listener => listener(this.notifications));
  }

  // Schedule notification for expiring item
  async scheduleNotification(item) {
    console.log('Scheduling notification for item:', item.name);
    
    const daysUntilExpiry = this.calculateDaysUntilExpiry(item.expiryDate);
    
    // Create in-app notification based on expiry urgency
    let notificationType = 'info';
    let message = '';
    
    if (daysUntilExpiry <= 0) {
      notificationType = 'error';
      message = `${item.name} has expired! Consider removing it.`;
    } else if (daysUntilExpiry <= 2) {
      notificationType = 'warning';
      message = `${item.name} expires in ${daysUntilExpiry} day${daysUntilExpiry === 1 ? '' : 's'}!`;
    } else if (daysUntilExpiry <= 7) {
      notificationType = 'info';
      message = `${item.name} expires in ${daysUntilExpiry} days.`;
    }

    if (message) {
      const notification = {
        id: `${item.id}_${Date.now()}`,
        title: 'Expiry Alert',
        message,
        type: notificationType,
        timestamp: new Date().toISOString(),
        read: false,
        showAsSnackbar: daysUntilExpiry <= 2, // Only show snackbar for urgent items
        data: { itemId: item.id, itemName: item.name, expiryDate: item.expiryDate }
      };

      this.addNotification(notification);
      
      // Also show browser notification if permission granted
      if (Notification.permission === 'granted' && daysUntilExpiry <= 2) {
        new Notification(notification.title, {
          body: notification.message,
          icon: '/logo192.png',
          tag: `expiry_${item.id}`,
          data: notification.data
        });
      }
    }
    
    return { 
      success: true, 
      message: `Notification scheduled for ${item.name}`,
      daysUntilExpiry 
    };
  }

  // Calculate days until expiry
  calculateDaysUntilExpiry(expiryDate) {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry - today;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  // Check all items for expiry and send notifications
  async checkExpiringItems(items) {
    const notifications = [];
    
    for (const item of items) {
      const result = await this.scheduleNotification(item);
      if (result.daysUntilExpiry <= 7) { // Only include items expiring within a week
        notifications.push(result);
      }
    }
    
    return notifications;
  }

  // Send email notification (using EmailJS or similar service)
  async sendEmailNotification(email, subject, message, templateData = {}) {
    console.log('Sending email notification to:', email);
    
    try {
      // You would implement this with a service like EmailJS
      // For now, this is a placeholder
      
      // Example with EmailJS:
      // const result = await emailjs.send(
      //   'your_service_id',
      //   'your_template_id',
      //   {
      //     to_email: email,
      //     subject: subject,
      //     message: message,
      //     ...templateData
      //   },
      //   'your_public_key'
      // );
      
      // Mock implementation
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({ 
            success: true, 
            message: 'Email notification sent successfully' 
          });
        }, 1000);
      });
    } catch (error) {
      console.error('Failed to send email notification:', error);
      return { 
        success: false, 
        message: 'Failed to send email notification' 
      };
    }
  }

  // Save FCM token to server (implement based on your backend)
  async saveTokenToServer(token) {
    try {
      // This would be an API call to your server
      // For now, just store in localStorage
      localStorage.setItem('fcm_token', token);
      console.log('FCM token saved');
      return { success: true };
    } catch (error) {
      console.error('Failed to save FCM token:', error);
      return { success: false };
    }
  }

  // Register for push notifications
  async registerForPushNotifications() {
    console.log('Registering for push notifications');
    
    const initResult = await this.initialize();
    
    if (initResult.success) {
      return { 
        success: true, 
        message: 'Successfully registered for push notifications',
        token: this.fcmToken
      };
    } else {
      return initResult;
    }
  }

  // Create notification preferences
  getDefaultPreferences() {
    return {
      pushNotifications: true,
      emailNotifications: false,
      inAppNotifications: true,
      expiryAlerts: {
        enabled: true,
        daysBeforeExpiry: [1, 3, 7], // Alert 1, 3, and 7 days before expiry
      },
      quietHours: {
        enabled: false,
        start: '22:00',
        end: '08:00'
      }
    };
  }

  // Check if we're in quiet hours
  isQuietTime(preferences) {
    if (!preferences.quietHours.enabled) return false;
    
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    const { start, end } = preferences.quietHours;
    
    if (start <= end) {
      return currentTime >= start && currentTime <= end;
    } else {
      // Quiet hours span midnight
      return currentTime >= start || currentTime <= end;
    }
  }
}

// Create and export singleton instance
const notificationService = new NotificationService();

export default notificationService; 