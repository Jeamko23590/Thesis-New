import { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Text, TouchableOpacity, Alert } from 'react-native';
import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-react-native';

import ARScanner from './src/screens/ARScanner';
import ResultsScreen from './src/screens/ResultsScreen';
// import { MeasurementData } from './src/types/measurement';
import { requestPermissions } from './src/utils/permissions';

const Stack = createStackNavigator();

interface AppState {
  isReady: boolean;
  tfReady: boolean;
  permissionsGranted: boolean;
}

export default function App() {
  const [appState, setAppState] = useState<AppState>({
    isReady: false,
    tfReady: false,
    permissionsGranted: false,
  });

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Initialize TensorFlow.js
      await tf.ready();
      
      // Set the backend to 'rn-webgl' for React Native
      await tf.setBackend('rn-webgl');
      
      console.log('TensorFlow.js initialized with rn-webgl backend');
      
      // Request permissions
      const permissions = await requestPermissions();
      
      setAppState({
        isReady: true,
        tfReady: true,
        permissionsGranted: permissions,
      });
    } catch (error) {
      console.error('App initialization failed:', error);
      Alert.alert(
        'Initialization Error',
        'Failed to initialize the app. Please restart and try again.'
      );
    }
  };

  if (!appState.isReady) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Initializing AR Body Measurement...</Text>
        <Text style={styles.loadingSubtext}>
          {!appState.tfReady && 'Loading TensorFlow.js...'}
          {appState.tfReady && !appState.permissionsGranted && 'Requesting permissions...'}
        </Text>
      </View>
    );
  }

  if (!appState.permissionsGranted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionTitle}>Permissions Required</Text>
        <Text style={styles.permissionText}>
          This app requires camera and location permissions for AR body measurement.
        </Text>
        <TouchableOpacity
          style={styles.permissionButton}
          onPress={initializeApp}
        >
          <Text style={styles.permissionButtonText}>Grant Permissions</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      <Stack.Navigator
        initialRouteName="ARScanner"
        screenOptions={{
          headerStyle: {
            backgroundColor: '#2196F3',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      >
        <Stack.Screen
          name="ARScanner"
          component={ARScanner}
          options={{
            title: 'AR Body Scanner',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="Results"
          component={ResultsScreen}
          options={{
            title: 'Measurement Results',
            headerBackTitle: 'Back to Scanner',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  loadingSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  permissionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  permissionButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 8,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
