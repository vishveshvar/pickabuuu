-- Add FCM token columns for push notifications
ALTER TABLE profiles 
ADD COLUMN fcm_token VARCHAR(255) DEFAULT NULL,
ADD COLUMN device_platform VARCHAR(50) DEFAULT NULL;
