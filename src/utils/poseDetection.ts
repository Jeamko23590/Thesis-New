import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-react-native';
import * as poseDetection from '@tensorflow-models/pose-detection';
import { PoseKeypoint, Point3D } from '../types/measurement';

/**
 * Pose Detection Manager
 * Handles 2D pose detection using TensorFlow.js
 * Keypoints are later unprojected to 3D using depth data
 */
export class PoseDetectionManager {
  private detector: poseDetection.PoseDetector | null = null;
  private isInitialized: boolean = false;

  /**
   * Initialize the pose detector
   */
  async initialize(): Promise<void> {
    try {
      // Initialize TensorFlow.js
      await tf.ready();
      
      // Create pose detector
      const model = poseDetection.SupportedModels.MoveNet;
      const detectorConfig: poseDetection.MoveNetModelConfig = {
        modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
      };
      
      this.detector = await poseDetection.createDetector(model, detectorConfig);
      this.isInitialized = true;
      
      console.log('Pose detector initialized successfully');
    } catch (error) {
      console.error('Failed to initialize pose detector:', error);
      throw error;
    }
  }

  /**
   * Detect poses in an image
   */
  async detectPoses(imageData: ImageData): Promise<PoseKeypoint[]> {
    if (!this.detector || !this.isInitialized) {
      throw new Error('Pose detector not initialized');
    }

    try {
      const poses = await this.detector.estimatePoses(imageData);
      
      if (poses.length === 0) {
        return [];
      }

      // Convert to our keypoint format
      const keypoints = poses[0].keypoints.map(keypoint => ({
        x: keypoint.x,
        y: keypoint.y,
        score: keypoint.score || 0,
        name: keypoint.name || 'unknown',
      }));

      return keypoints;
    } catch (error) {
      console.error('Error detecting poses:', error);
      return [];
    }
  }

  /**
   * Convert 2D keypoints to 3D using depth data
   */
  unprojectKeypoints(
    keypoints2D: PoseKeypoint[],
    depthMap: Float32Array,
    width: number,
    height: number,
    intrinsics: any
  ): Point3D[] {
    const keypoints3D: Point3D[] = [];

    for (const keypoint of keypoints2D) {
      // Convert pixel coordinates to depth map coordinates
      const depthX = Math.floor(keypoint.x);
      const depthY = Math.floor(keypoint.y);
      
      // Ensure coordinates are within bounds
      if (depthX >= 0 && depthX < width && depthY >= 0 && depthY < height) {
        const depthIndex = depthY * width + depthX;
        const depth = depthMap[depthIndex];
        
        if (depth > 0 && depth < 10.0) { // Valid depth range
          // Unproject to 3D world coordinates
          const x = (keypoint.x - intrinsics.cx) * depth / intrinsics.fx;
          const y = (keypoint.y - intrinsics.cy) * depth / intrinsics.fy;
          const z = depth;
          
          keypoints3D.push({ x, y, z });
        } else {
          // Invalid depth, use estimated depth
          keypoints3D.push({ x: 0, y: 0, z: 1.0 });
        }
      } else {
        // Out of bounds, use estimated depth
        keypoints3D.push({ x: 0, y: 0, z: 1.0 });
      }
    }

    return keypoints3D;
  }

  /**
   * Get pose detection confidence
   */
  calculatePoseConfidence(keypoints: PoseKeypoint[]): number {
    if (keypoints.length === 0) return 0;
    
    const validKeypoints = keypoints.filter(kp => kp.score > 0.3);
    const averageScore = validKeypoints.reduce((sum, kp) => sum + kp.score, 0) / validKeypoints.length;
    
    return averageScore;
  }

  /**
   * Check if pose is complete (has all required keypoints)
   */
  isPoseComplete(keypoints: PoseKeypoint[]): boolean {
    const requiredKeypoints = [
      'nose', 'left_eye', 'right_eye', 'left_ear', 'right_ear',
      'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
      'left_wrist', 'right_wrist', 'left_hip', 'right_hip',
      'left_knee', 'right_knee', 'left_ankle', 'right_ankle'
    ];
    
    const detectedKeypoints = keypoints.map(kp => kp.name);
    const hasRequiredKeypoints = requiredKeypoints.every(name => 
      detectedKeypoints.includes(name)
    );
    
    return hasRequiredKeypoints && keypoints.length >= 12;
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    if (this.detector) {
      this.detector.dispose();
      this.detector = null;
    }
    this.isInitialized = false;
  }
}

/**
 * Pose keypoint mapping for body measurements
 */
export const POSE_KEYPOINT_MAP = {
  // Head and neck
  NOSE: 'nose',
  LEFT_EYE: 'left_eye',
  RIGHT_EYE: 'right_eye',
  LEFT_EAR: 'left_ear',
  RIGHT_EAR: 'right_ear',
  
  // Upper body
  LEFT_SHOULDER: 'left_shoulder',
  RIGHT_SHOULDER: 'right_shoulder',
  LEFT_ELBOW: 'left_elbow',
  RIGHT_ELBOW: 'right_elbow',
  LEFT_WRIST: 'left_wrist',
  RIGHT_WRIST: 'right_wrist',
  
  // Lower body
  LEFT_HIP: 'left_hip',
  RIGHT_HIP: 'right_hip',
  LEFT_KNEE: 'left_knee',
  RIGHT_KNEE: 'right_knee',
  LEFT_ANKLE: 'left_ankle',
  RIGHT_ANKLE: 'right_ankle',
} as const;

/**
 * Get keypoint by name from pose data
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
