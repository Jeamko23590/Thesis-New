export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface CameraIntrinsics {
  fx: number;
  fy: number;
  cx: number;
  cy: number;
  width: number;
  height: number;
}

export interface PoseKeypoint {
  x: number;
  y: number;
  score: number;
  name: string;
}

export interface Pose3D {
  keypoints: Point3D[];
  confidence: number;
  timestamp: number;
}

export interface DepthFrame {
  depthMap: Float32Array;
  width: number;
  height: number;
  timestamp: number;
  intrinsics: CameraIntrinsics;
}

export interface MeasurementResult {
  name: string;
  value: number; // in centimeters
  confidence: number; // 0-1
  method: 'direct' | 'circumference' | 'length';
  keypoints?: Point3D[];
  notes?: string;
}

export interface MeasurementData {
  id: string;
  timestamp: number;
  deviceModel: string;
  measurements: MeasurementResult[];
  scanAngles: ScanAngle[];
  validationData?: ValidationData;
}

export interface ScanAngle {
  angle: 'front' | 'side' | 'left_45' | 'right_45';
  frames: Pose3D[];
  bestFrameIndex: number;
  confidence: number;
}

export interface ValidationData {
  groundTruth?: Record<string, number>;
  errorMetrics?: {
    mae: number;
    rmse: number;
    bias: number;
    within1cm: number;
    within2cm: number;
    within5cm: number;
  };
}

export interface CorrectionFactors {
  chest: number;
  waist: number;
  hips: number;
  thigh: number;
  calf: number;
  neck: number;
  wrist: number;
  ankle: number;
}

export interface ARSessionConfig {
  enableDepth: boolean;
  enableMesh: boolean;
  enableBodyTracking: boolean;
  scanDuration: number; // seconds
  minConfidence: number;
  maxMotionBlur: number;
}

export interface MeasurementConfig {
  correctionFactors: CorrectionFactors;
  arConfig: ARSessionConfig;
  validationMode: boolean;
}
