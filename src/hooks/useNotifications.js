import { useState, useEffect } from 'react';
import notificationService from '../services/notification';

export const useNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    // Initialize notification service
    const initializeNotifications = async () => {
      try {
        await notificationService.initialize();
        setIsInitialized(true);
      } catch (error) {
        console.error('Failed to initialize notifications:', error);
      }
    };

    initializeNotifications();

    // Set up listener for notification changes
    const handleNotificationChange = (updatedNotifications) => {
      setNotifications(updatedNotifications);
    };

    notificationService.addListener(handleNotificationChange);

    // Initial load of notifications
    setNotifications(notificationService.getNotifications());

    // Cleanup
    return () => {
      notificationService.removeListener(handleNotificationChange);
    };
  }, []);

  const markAsRead = (notificationId) => {
    notificationService.markAsRead(notificationId);
  };

  const clearAll = () => {
    notificationService.clearAll();
  };

  const scheduleNotification = async (item) => {
    return await notificationService.scheduleNotification(item);
  };

  const checkExpiringItems = async (items) => {
    return await notificationService.checkExpiringItems(items);
  };

  const sendEmailNotification = async (email, subject, message, templateData) => {
    return await notificationService.sendEmailNotification(email, subject, message, templateData);
  };

  const registerForPushNotifications = async () => {
    return await notificationService.registerForPushNotifications();
  };

  return {
    notifications,
    isInitialized,
    markAsRead,
    clearAll,
    scheduleNotification,
    checkExpiringItems,
    sendEmailNotification,
    registerForPushNotifications
  };
};

export default useNotifications;
