// TensorFlow.js removed - using native pose detection instead
import { PoseKeypoint, Point3D } from '../types/measurement';

/**
 * Pose Detection Manager
 * Handles pose detection using native AR modules (ARKit/ARCore)
 * Keypoints are provided directly from native modules in 3D world coordinates
 */
export class PoseDetectionManager {
  private isInitialized: boolean = false;

  /**
   * Initialize the pose detector
   * Note: Pose detection is handled by native AR modules
   */
  async initialize(): Promise<void> {
    try {
      // Native pose detection is handled by ARSessionManager
      this.isInitialized = true;
      console.log('Pose detector initialized (native AR modules)');
    } catch (error) {
      console.error('Failed to initialize pose detector:', error);
      throw error;
    }
  }

  /**
   * Detect poses in an image
   * Note: This is now handled by native AR modules
   */
  async detectPoses(_imageData: ImageData): Promise<PoseKeypoint[]> {
    if (!this.isInitialized) {
      throw new Error('Pose detector not initialized');
    }

    // Pose detection is now handled by native AR modules
    // This method is kept for compatibility but should not be used
    console.warn('detectPoses called - use native AR modules instead');
    return [];
  }

  /**
   * Convert 2D keypoints to 3D using depth data
   * Note: This is now handled by native AR modules
   */
  unprojectKeypoints(
    _keypoints2D: PoseKeypoint[],
    _depthMap: Float32Array,
    _width: number,
    _height: number,
    _intrinsics: any
  ): Point3D[] {
    // 3D unprojection is now handled by native AR modules
    console.warn('unprojectKeypoints called - use native AR modules instead');
    return [];
  }

  /**
   * Calculate pose confidence
   */
  calculatePoseConfidence(keypoints: PoseKeypoint[]): number {
    if (keypoints.length === 0) return 0;
    
    const totalScore = keypoints.reduce((sum, kp) => sum + kp.score, 0);
    return totalScore / keypoints.length;
  }

  /**
   * Check if pose is complete (has all essential keypoints)
   */
  isPoseComplete(keypoints: PoseKeypoint[]): boolean {
    const essentialKeypoints = [
      'left_shoulder', 'right_shoulder',
      'left_hip', 'right_hip',
      'left_knee', 'right_knee',
      'left_ankle', 'right_ankle'
    ];
    
    const keypointNames = keypoints.map(kp => kp.name);
    return essentialKeypoints.every(name => keypointNames.includes(name));
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.isInitialized = false;
    console.log('Pose detector cleaned up');
  }
}

/**
 * COCO pose keypoint mapping for native AR modules
 */
export const POSE_KEYPOINT_MAP = {
  NOSE: 'nose',
  LEFT_EYE: 'left_eye',
  RIGHT_EYE: 'right_eye',
  LEFT_EAR: 'left_ear',
  RIGHT_EAR: 'right_ear',
  LEFT_SHOULDER: 'left_shoulder',
  RIGHT_SHOULDER: 'right_shoulder',
  LEFT_ELBOW: 'left_elbow',
  RIGHT_ELBOW: 'right_elbow',
  LEFT_WRIST: 'left_wrist',
  RIGHT_WRIST: 'right_wrist',
  LEFT_HIP: 'left_hip',
  RIGHT_HIP: 'right_hip',
  LEFT_KNEE: 'left_knee',
  RIGHT_KNEE: 'right_knee',
  LEFT_ANKLE: 'left_ankle',
  RIGHT_ANKLE: 'right_ankle',
} as const;

/**
 * Get keypoint by name
 */
export function getKeypointByName(
  keypoints: PoseKeypoint[], 
  name: string
): PoseKeypoint | null {
  return keypoints.find(kp => kp.name === name) || null;
}

/**
 * Get multiple keypoints by names
 */
export function getKeypointsByNames(
  keypoints: PoseKeypoint[], 
  names: string[]
): (PoseKeypoint | null)[] {
  return names.map(name => getKeypointByName(keypoints, name));
}