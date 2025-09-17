import { Alert } from 'react-native';
import * as Camera from 'expo-camera';
import * as Location from 'expo-location';

export interface PermissionStatus {
  camera: boolean;
  location: boolean;
  motion: boolean;
}

export async function requestPermissions(): Promise<boolean> {
  try {
    const permissions: PermissionStatus = {
      camera: false,
      location: false,
      motion: false,
    };

    // Request camera permission
    const cameraResult = await Camera.requestCameraPermissionsAsync();
    permissions.camera = cameraResult.status === 'granted';

    // Request location permission (needed for AR world tracking)
    const locationResult = await Location.requestForegroundPermissionsAsync();
    permissions.location = locationResult.status === 'granted';

    // Motion permission is typically granted automatically on iOS
    permissions.motion = true;

    const allGranted = permissions.camera && permissions.location && permissions.motion;

    if (!allGranted) {
      Alert.alert(
        'Permissions Required',
        'This app requires camera and location permissions for AR body measurement. Please grant these permissions in your device settings.',
        [
          { text: 'OK', style: 'default' }
        ]
      );
    }

    return allGranted;
  } catch (error) {
    console.error('Error requesting permissions:', error);
    return false;
  }
}

export async function checkPermissions(): Promise<PermissionStatus> {
  try {
    const cameraResult = await Camera.getCameraPermissionsAsync();
    const locationResult = await Location.getForegroundPermissionsAsync();

    return {
      camera: cameraResult.status === 'granted',
      location: locationResult.status === 'granted',
      motion: true, // Motion permission is typically always available
    };
  } catch (error) {
    console.error('Error checking permissions:', error);
    return {
      camera: false,
      location: false,
      motion: false,
    };
  }
}
