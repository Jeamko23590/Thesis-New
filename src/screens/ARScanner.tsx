import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  // Dimensions,
  SafeAreaView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
// import { ViroARScene, ViroARSceneNavigator, ViroText, ViroBox } from 'react-native-viro';
// import * as tf from '@tensorflow/tfjs';
// import '@tensorflow/tfjs-react-native';

import { MeasurementData, ScanAngle, Pose3D } from '../types/measurement';
import { calculateAverageConfidence, filterPosesByConfidence } from '../utils/measurement';
import { MeasurementCalculator } from '../utils/measurementCalculator';
import { ARSessionManager } from '../native/ARSessionManager';

// const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface ARScannerState {
  isScanning: boolean;
  currentAngle: 'front' | 'side' | 'left_45' | 'right_45' | null;
  scanProgress: number;
  capturedFrames: Pose3D[];
  scanAngles: ScanAngle[];
  isProcessing: boolean;
}

const ARScanner: React.FC = () => {
  const navigation = useNavigation();
  const [state, setState] = useState<ARScannerState>({
    isScanning: false,
    currentAngle: null,
    scanProgress: 0,
    capturedFrames: [],
    scanAngles: [],
    isProcessing: false,
  });

  const arSessionRef = useRef<ARSessionManager | null>(null);
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    initializeARSession();
    return () => {
      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current);
      }
      if (arSessionRef.current) {
        arSessionRef.current.cleanup();
      }
    };
  }, []);

  const initializeARSession = async () => {
    try {
      arSessionRef.current = new ARSessionManager();
      await arSessionRef.current.initialize();
      console.log('AR Session initialized successfully');
    } catch (error) {
      console.error('Failed to initialize AR session:', error);
      Alert.alert(
        'AR Initialization Error',
        'Failed to initialize AR session. Please ensure your device supports AR and try again.'
      );
    }
  };

  const startScan = async (angle: 'front' | 'side' | 'left_45' | 'right_45') => {
    if (!arSessionRef.current) {
      Alert.alert('Error', 'AR session not initialized');
      return;
    }

    setState(prev => ({
      ...prev,
      isScanning: true,
      currentAngle: angle,
      scanProgress: 0,
      capturedFrames: [],
    }));

    // Start capturing frames for the specified duration
    const scanDuration = 5000; // 5 seconds
    const frameInterval = 100; // Capture frame every 100ms
    const totalFrames = scanDuration / frameInterval;
    let frameCount = 0;

    scanIntervalRef.current = setInterval(async () => {
      try {
        const frame = await arSessionRef.current!.captureFrame();
        if (frame) {
          setState(prev => ({
            ...prev,
            capturedFrames: [...prev.capturedFrames, frame],
            scanProgress: (frameCount / totalFrames) * 100,
          }));
        }
        frameCount++;

        if (frameCount >= totalFrames) {
          completeScan(angle);
        }
      } catch (error) {
        console.error('Error capturing frame:', error);
      }
    }, frameInterval);
  };

  const completeScan = (angle: 'front' | 'side' | 'left_45' | 'right_45') => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }

    const { capturedFrames } = state;
    
    // Filter frames by confidence and select best frame
    const filteredFrames = filterPosesByConfidence(capturedFrames, 0.7);
    const bestFrameIndex = findBestFrame(filteredFrames);
    const averageConfidence = calculateAverageConfidence(filteredFrames);

    const scanAngle: ScanAngle = {
      angle,
      frames: filteredFrames,
      bestFrameIndex,
      confidence: averageConfidence,
    };

    setState(prev => ({
      ...prev,
      isScanning: false,
      currentAngle: null,
      scanProgress: 0,
      capturedFrames: [],
      scanAngles: [...prev.scanAngles, scanAngle],
    }));

    // Show completion message
    Alert.alert(
      'Scan Complete',
      `${angle} scan completed with ${filteredFrames.length} valid frames. Confidence: ${(averageConfidence * 100).toFixed(1)}%`,
      [{ text: 'OK' }]
    );
  };

  const findBestFrame = (frames: Pose3D[]): number => {
    if (frames.length === 0) return 0;
    
    let bestIndex = 0;
    let bestScore = 0;
    
    for (let i = 0; i < frames.length; i++) {
      const frame = frames[i];
      // Score based on confidence and keypoint completeness
      const score = frame.confidence * frame.keypoints.length;
      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }
    
    return bestIndex;
  };

  const processMeasurements = async () => {
    if (state.scanAngles.length < 2) {
      Alert.alert(
        'Insufficient Data',
        'Please complete at least front and side scans before processing measurements.'
      );
      return;
    }

    setState(prev => ({ ...prev, isProcessing: true }));

    try {
      // Create measurement data
      const measurementData: MeasurementData = {
        id: `measurement_${Date.now()}`,
        timestamp: Date.now(),
        deviceModel: 'Unknown', // Would be populated from device info
        measurements: [],
        scanAngles: state.scanAngles,
      };

      // Process measurements using the captured data
      // This would integrate with the measurement calculation functions
      const measurements = await calculateAllMeasurements(state.scanAngles);
      measurementData.measurements = measurements;

      // Navigate to results screen
      (navigation as any).navigate('Results', { measurementData });
    } catch (error) {
      console.error('Error processing measurements:', error);
      Alert.alert(
        'Processing Error',
        'Failed to process measurements. Please try scanning again.'
      );
    } finally {
      setState(prev => ({ ...prev, isProcessing: false }));
    }
  };

  const calculateAllMeasurements = async (scanAngles: ScanAngle[]): Promise<any[]> => {
    // Use the real measurement calculator
    const calculator = new MeasurementCalculator();
    return await calculator.calculateAllMeasurements(scanAngles);
  };

  const resetScan = () => {
    setState({
      isScanning: false,
      currentAngle: null,
      scanProgress: 0,
      capturedFrames: [],
      scanAngles: [],
      isProcessing: false,
    });
  };

  const renderScanningOverlay = () => {
    if (!state.isScanning) return null;

    return (
      <View style={styles.scanningOverlay}>
        <View style={styles.scanningContent}>
          <Text style={styles.scanningTitle}>
            Scanning {state.currentAngle} view...
          </Text>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { width: `${state.scanProgress}%` }
              ]} 
            />
          </View>
          <Text style={styles.progressText}>
            {Math.round(state.scanProgress)}% complete
          </Text>
          <Text style={styles.scanningInstructions}>
            Please stand still and maintain the pose
          </Text>
        </View>
      </View>
    );
  };

  const renderControlPanel = () => {
    const hasFrontScan = state.scanAngles.some(scan => scan.angle === 'front');
    const hasSideScan = state.scanAngles.some(scan => scan.angle === 'side');

    return (
      <View style={styles.controlPanel}>
        <Text style={styles.controlTitle}>Body Measurement Scanner</Text>
        
        <View style={styles.scanButtons}>
          <TouchableOpacity
            style={[
              styles.scanButton,
              state.scanAngles.some(s => s.angle === 'front') && styles.scanButtonCompleted
            ]}
            onPress={() => startScan('front')}
            disabled={state.isScanning}
          >
            <Text style={styles.scanButtonText}>
              {hasFrontScan ? '✓ Front Scan' : 'Front Scan'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.scanButton,
              state.scanAngles.some(s => s.angle === 'side') && styles.scanButtonCompleted
            ]}
            onPress={() => startScan('side')}
            disabled={state.isScanning}
          >
            <Text style={styles.scanButtonText}>
              {hasSideScan ? '✓ Side Scan' : 'Side Scan'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.scanButton,
              state.scanAngles.some(s => s.angle === 'left_45') && styles.scanButtonCompleted
            ]}
            onPress={() => startScan('left_45')}
            disabled={state.isScanning}
          >
            <Text style={styles.scanButtonText}>
              {state.scanAngles.some(s => s.angle === 'left_45') ? '✓ Left 45°' : 'Left 45°'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.scanButton,
              state.scanAngles.some(s => s.angle === 'right_45') && styles.scanButtonCompleted
            ]}
            onPress={() => startScan('right_45')}
            disabled={state.isScanning}
          >
            <Text style={styles.scanButtonText}>
              {state.scanAngles.some(s => s.angle === 'right_45') ? '✓ Right 45°' : 'Right 45°'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.processButton,
              (!hasFrontScan || !hasSideScan) && styles.disabledButton
            ]}
            onPress={processMeasurements}
            disabled={!hasFrontScan || !hasSideScan || state.isProcessing}
          >
            <Text style={styles.actionButtonText}>
              {state.isProcessing ? 'Processing...' : 'Process Measurements'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.resetButton]}
            onPress={resetScan}
            disabled={state.isScanning}
          >
            <Text style={styles.actionButtonText}>Reset Scan</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.instructions}>
          Complete at least front and side scans for basic measurements.
          Additional angles improve accuracy.
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.arContainer}>
        {/* AR View would be rendered here using ViroReact or native AR implementation */}
        <View style={styles.arCameraContainer}>
          {arSessionRef.current ? (
            <View style={styles.arCameraView}>
              <Text style={styles.arStatusText}>
                AR Session Active - {state.isScanning ? 'Scanning...' : 'Ready'}
              </Text>
              {state.isScanning && (
                <View style={styles.arScanningOverlay}>
                  <Text style={styles.arScanningText}>
                    Scanning {state.currentAngle} view...
                  </Text>
                  <View style={styles.arProgressBar}>
                    <View 
                      style={[
                        styles.arProgressFill, 
                        { width: `${state.scanProgress}%` }
                      ]} 
                    />
                  </View>
                </View>
              )}
            </View>
          ) : (
            <View style={styles.arErrorContainer}>
              <Text style={styles.arErrorText}>AR Session Not Available</Text>
              <Text style={styles.arErrorSubtext}>
                This device may not support AR or AR services are unavailable.
                Please ensure you have a compatible device with ARCore (Android) or ARKit (iOS).
              </Text>
            </View>
          )}
        </View>
      </View>

      {renderScanningOverlay()}
      {renderControlPanel()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  arContainer: {
    flex: 1,
  },
  arCameraContainer: {
    flex: 1,
    backgroundColor: '#000',
    margin: 16,
    borderRadius: 8,
    overflow: 'hidden',
  },
  arCameraView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  arStatusText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#00ff00',
    marginBottom: 20,
  },
  arErrorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2a1a1a',
    padding: 20,
  },
  arErrorText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ff4444',
    marginBottom: 12,
    textAlign: 'center',
  },
  arErrorSubtext: {
    fontSize: 14,
    color: '#ffaaaa',
    textAlign: 'center',
    lineHeight: 20,
  },
  scanningOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanningContent: {
    backgroundColor: '#fff',
    padding: 30,
    borderRadius: 15,
    alignItems: 'center',
    minWidth: 250,
  },
  scanningTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textTransform: 'capitalize',
  },
  progressBar: {
    width: 200,
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 4,
  },
  // Additional styles for AR camera view
  arScanningOverlay: {
    position: 'absolute',
    top: 20,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 16,
    borderRadius: 8,
  },
  arScanningText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 12,
  },
  arProgressBar: {
    height: 4,
    backgroundColor: '#333',
    borderRadius: 2,
    overflow: 'hidden',
  },
  arProgressFill: {
    height: '100%',
    backgroundColor: '#00ff00',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
  },
  scanningInstructions: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  controlPanel: {
    backgroundColor: '#fff',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  controlTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  scanButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  scanButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 10,
    minWidth: '48%',
  },
  scanButtonCompleted: {
    backgroundColor: '#4CAF50',
  },
  scanButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 8,
    marginHorizontal: 5,
  },
  processButton: {
    backgroundColor: '#FF9800',
  },
  resetButton: {
    backgroundColor: '#757575',
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  instructions: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default ARScanner;
