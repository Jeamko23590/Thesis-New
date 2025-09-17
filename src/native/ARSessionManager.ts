import { NativeModules, NativeEventEmitter } from 'react-native';
import { Pose3D, DepthFrame, CameraIntrinsics } from '../types/measurement';

/**
 * AR Session Manager - Bridge between React Native and native AR implementations
 * This class provides a unified interface for AR functionality across iOS and Android
 */
export class ARSessionManager {
  private nativeModule: any;
  private eventEmitter: NativeEventEmitter | null = null;
  private isInitialized: boolean = false;

  constructor() {
    // Initialize the appropriate native module based on platform
    if (NativeModules.ARSessionManager) {
      this.nativeModule = NativeModules.ARSessionManager;
      this.eventEmitter = new NativeEventEmitter(this.nativeModule);
    } else {
      throw new Error('ARSessionManager native module not found. This app requires native AR modules to function. Please ensure you are running on a device with ARCore (Android) or ARKit (iOS) support.');
    }
  }

  /**
   * Initialize the AR session
   */
  async initialize(): Promise<void> {
    try {
      if (this.nativeModule.initialize) {
        await this.nativeModule.initialize();
      }
      this.isInitialized = true;
      console.log('AR Session initialized successfully');
    } catch (error) {
      console.error('Failed to initialize AR session:', error);
      throw error;
    }
  }

  /**
   * Start the AR session
   */
  async startSession(): Promise<void> {
    if (!this.isInitialized) {
      throw new Error('AR session not initialized');
    }

    try {
      if (this.nativeModule.startSession) {
        await this.nativeModule.startSession();
      }
      console.log('AR Session started');
    } catch (error) {
      console.error('Failed to start AR session:', error);
      throw error;
    }
  }

  /**
   * Stop the AR session
   */
  async stopSession(): Promise<void> {
    try {
      if (this.nativeModule.stopSession) {
        await this.nativeModule.stopSession();
      }
      console.log('AR Session stopped');
    } catch (error) {
      console.error('Failed to stop AR session:', error);
      throw error;
    }
  }

  /**
   * Capture a frame with pose estimation and depth data
   */
  async captureFrame(): Promise<Pose3D | null> {
    if (!this.isInitialized) {
      throw new Error('AR session not initialized');
    }

    try {
      if (this.nativeModule.captureFrame) {
        const frameData = await this.nativeModule.captureFrame();
        return this.parseFrameData(frameData);
      }
      return null;
    } catch (error) {
      console.error('Failed to capture frame:', error);
      return null;
    }
  }

  /**
   * Get current depth frame
   */
  async getDepthFrame(): Promise<DepthFrame | null> {
    if (!this.isInitialized) {
      throw new Error('AR session not initialized');
    }

    try {
      if (this.nativeModule.getDepthFrame) {
        const depthData = await this.nativeModule.getDepthFrame();
        return this.parseDepthData(depthData);
      }
      return null;
    } catch (error) {
      console.error('Failed to get depth frame:', error);
      return null;
    }
  }

  /**
   * Get camera intrinsics
   */
  async getCameraIntrinsics(): Promise<CameraIntrinsics | null> {
    if (!this.isInitialized) {
      throw new Error('AR session not initialized');
    }

    try {
      if (this.nativeModule.getCameraIntrinsics) {
        const intrinsicsData = await this.nativeModule.getCameraIntrinsics();
        return this.parseIntrinsicsData(intrinsicsData);
      }
      return null;
    } catch (error) {
      console.error('Failed to get camera intrinsics:', error);
      return null;
    }
  }

  /**
   * Check if depth sensing is available
   */
  async isDepthSensingAvailable(): Promise<boolean> {
    try {
      if (this.nativeModule.isDepthSensingAvailable) {
        return await this.nativeModule.isDepthSensingAvailable();
      }
      return false;
    } catch (error) {
      console.error('Failed to check depth sensing availability:', error);
      return false;
    }
  }

  /**
   * Check if LiDAR is available (iOS only)
   */
  async isLiDARAvailable(): Promise<boolean> {
    try {
      if (this.nativeModule.isLiDARAvailable) {
        return await this.nativeModule.isLiDARAvailable();
      }
      return false;
    } catch (error) {
      console.error('Failed to check LiDAR availability:', error);
      return false;
    }
  }

  /**
   * Get device capabilities
   */
  async getDeviceCapabilities(): Promise<{
    hasDepth: boolean;
    hasLiDAR: boolean;
    hasBodyTracking: boolean;
    maxDepthRange: number;
  }> {
    try {
      if (this.nativeModule.getDeviceCapabilities) {
        return await this.nativeModule.getDeviceCapabilities();
      }
      return {
        hasDepth: false,
        hasLiDAR: false,
        hasBodyTracking: false,
        maxDepthRange: 0,
      };
    } catch (error) {
      console.error('Failed to get device capabilities:', error);
      return {
        hasDepth: false,
        hasLiDAR: false,
        hasBodyTracking: false,
        maxDepthRange: 0,
      };
    }
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    if (this.eventEmitter) {
      this.eventEmitter.removeAllListeners('ARFrameUpdate');
    }
    this.isInitialized = false;
  }

  /**
   * Parse frame data from native module
   */
  private parseFrameData(frameData: any): Pose3D | null {
    if (!frameData || !frameData.keypoints) {
      return null;
    }

    return {
      keypoints: frameData.keypoints.map((kp: any) => ({
        x: kp.x,
        y: kp.y,
        z: kp.z,
      })),
      confidence: frameData.confidence || 0,
      timestamp: frameData.timestamp || Date.now(),
    };
  }

  /**
   * Parse depth data from native module
   */
  private parseDepthData(depthData: any): DepthFrame | null {
    if (!depthData || !depthData.depthMap) {
      return null;
    }

    return {
      depthMap: new Float32Array(depthData.depthMap),
      width: depthData.width,
      height: depthData.height,
      timestamp: depthData.timestamp || Date.now(),
      intrinsics: depthData.intrinsics,
    };
  }

  /**
   * Parse camera intrinsics data
   */
  private parseIntrinsicsData(intrinsicsData: any): CameraIntrinsics | null {
    if (!intrinsicsData) {
      return null;
    }

    return {
      fx: intrinsicsData.fx,
      fy: intrinsicsData.fy,
      cx: intrinsicsData.cx,
      cy: intrinsicsData.cy,
      width: intrinsicsData.width,
      height: intrinsicsData.height,
    };
  }
}

