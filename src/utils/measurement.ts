import { 
  Point3D, 
  Point2D, 
  CameraIntrinsics, 
  Pose3D, 
  MeasurementResult, 
  CorrectionFactors,
  // DepthFrame 
} from '../types/measurement';

/**
 * Unprojects a 2D pixel coordinate to 3D world space using depth and camera intrinsics
 */
export function unproject(
  pixel: Point2D, 
  depth: number, 
  intrinsics: CameraIntrinsics
): Point3D {
  const x = (pixel.x - intrinsics.cx) * depth / intrinsics.fx;
  const y = (pixel.y - intrinsics.cy) * depth / intrinsics.fy;
  const z = depth;
  
  return { x, y, z };
}

/**
 * Projects a 3D world point to 2D pixel coordinates
 */
export function project(
  point: Point3D, 
  intrinsics: CameraIntrinsics
): Point2D {
  const x = (point.x * intrinsics.fx / point.z) + intrinsics.cx;
  const y = (point.y * intrinsics.fy / point.z) + intrinsics.cy;
  
  return { x, y };
}

/**
 * Calculates the distance between two 3D points
 */
export function distance3D(point1: Point3D, point2: Point3D): number {
  const dx = point1.x - point2.x;
  const dy = point1.y - point2.y;
  const dz = point1.z - point2.z;
  
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Calculates the distance between two 2D points
 */
export function distance2D(point1: Point2D, point2: Point2D): number {
  const dx = point1.x - point2.x;
  const dy = point1.y - point2.y;
  
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Ramanujan approximation for ellipse circumference
 * More accurate than the simple 2π√((a²+b²)/2) formula
 */
export function ellipseCircumference(semiMajorAxis: number, semiMinorAxis: number): number {
  const a = Math.max(semiMajorAxis, semiMinorAxis);
  const b = Math.min(semiMajorAxis, semiMinorAxis);
  
  // Ramanujan approximation
  const h = Math.pow((a - b) / (a + b), 2);
  const circumference = Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
  
  return circumference;
}

/**
 * Alternative ellipse circumference using the more accurate formula from the requirements
 */
export function ellipseCircumferenceRamanujan(a: number, b: number): number {
  return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
}

/**
 * Calculates circumference from width and depth measurements using ellipse approximation
 */
export function calculateCircumference(
  width: number, 
  depth: number, 
  correctionFactor: number = 1.0
): number {
  const semiMajorAxis = width / 2;
  const semiMinorAxis = depth / 2;
  
  const circumference = ellipseCircumferenceRamanujan(semiMajorAxis, semiMinorAxis);
  return circumference * correctionFactor;
}

/**
 * Finds the closest point in a 3D point cloud to a given point
 */
export function findClosestPoint(
  targetPoint: Point3D, 
  pointCloud: Point3D[], 
  maxDistance: number = Infinity
): Point3D | null {
  let closestPoint: Point3D | null = null;
  let minDistance = maxDistance;
  
  for (const point of pointCloud) {
    const dist = distance3D(targetPoint, point);
    if (dist < minDistance) {
      minDistance = dist;
      closestPoint = point;
    }
  }
  
  return closestPoint;
}

/**
 * Calculates the centroid of a set of 3D points
 */
export function calculateCentroid(points: Point3D[]): Point3D {
  if (points.length === 0) {
    return { x: 0, y: 0, z: 0 };
  }
  
  const sum = points.reduce(
    (acc, point) => ({
      x: acc.x + point.x,
      y: acc.y + point.y,
      z: acc.z + point.z,
    }),
    { x: 0, y: 0, z: 0 }
  );
  
  return {
    x: sum.x / points.length,
    y: sum.y / points.length,
    z: sum.z / points.length,
  };
}

/**
 * Calculates the average confidence of a set of poses
 */
export function calculateAverageConfidence(poses: Pose3D[]): number {
  if (poses.length === 0) return 0;
  
  const totalConfidence = poses.reduce((sum, pose) => sum + pose.confidence, 0);
  return totalConfidence / poses.length;
}

/**
 * Filters poses by confidence threshold
 */
export function filterPosesByConfidence(
  poses: Pose3D[], 
  minConfidence: number
): Pose3D[] {
  return poses.filter(pose => pose.confidence >= minConfidence);
}

/**
 * Calculates height measurement from head to feet
 */
export function calculateHeight(
  headPoint: Point3D, 
  feetPoint: Point3D, 
  floorPlane?: Point3D
): MeasurementResult {
  let height: number;
  
  if (floorPlane) {
    // Project feet to floor plane for more accurate measurement
    const feetOnFloor = {
      x: feetPoint.x,
      y: feetPoint.y,
      z: floorPlane.z,
    };
    height = distance3D(headPoint, feetOnFloor);
  } else {
    height = distance3D(headPoint, feetPoint);
  }
  
  return {
    name: 'height',
    value: height * 100, // Convert to centimeters
    confidence: 0.9, // High confidence for height measurements
    method: 'direct',
    keypoints: [headPoint, feetPoint],
  };
}

/**
 * Calculates shoulder width measurement
 */
export function calculateShoulderWidth(
  leftShoulder: Point3D, 
  rightShoulder: Point3D
): MeasurementResult {
  const width = distance3D(leftShoulder, rightShoulder);
  
  return {
    name: 'shoulder_width',
    value: width * 100, // Convert to centimeters
    confidence: 0.85,
    method: 'direct',
    keypoints: [leftShoulder, rightShoulder],
  };
}

/**
 * Calculates arm length from shoulder to wrist
 */
export function calculateArmLength(
  shoulder: Point3D, 
  wrist: Point3D
): MeasurementResult {
  const length = distance3D(shoulder, wrist);
  
  return {
    name: 'arm_length',
    value: length * 100, // Convert to centimeters
    confidence: 0.8,
    method: 'direct',
    keypoints: [shoulder, wrist],
  };
}

/**
 * Calculates circumference measurement using depth data
 */
export function calculateCircumferenceWithDepth(
  frontPoint: Point3D,
  backPoint: Point3D,
  leftPoint: Point3D,
  rightPoint: Point3D,
  measurementName: string,
  correctionFactor: number
): MeasurementResult {
  const width = distance3D(leftPoint, rightPoint);
  const depth = distance3D(frontPoint, backPoint);
  
  const circumference = calculateCircumference(width, depth, correctionFactor);
  
  return {
    name: measurementName,
    value: circumference * 100, // Convert to centimeters
    confidence: 0.75, // Lower confidence due to depth estimation complexity
    method: 'circumference',
    keypoints: [frontPoint, backPoint, leftPoint, rightPoint],
  };
}

/**
 * Smooths a series of measurements using moving average
 */
export function smoothMeasurements(
  measurements: MeasurementResult[], 
  windowSize: number = 3
): MeasurementResult[] {
  if (measurements.length <= windowSize) {
    return measurements;
  }
  
  const smoothed: MeasurementResult[] = [];
  
  for (let i = 0; i < measurements.length; i++) {
    const start = Math.max(0, i - Math.floor(windowSize / 2));
    const end = Math.min(measurements.length, start + windowSize);
    const window = measurements.slice(start, end);
    
    const avgValue = window.reduce((sum, m) => sum + m.value, 0) / window.length;
    const avgConfidence = window.reduce((sum, m) => sum + m.confidence, 0) / window.length;
    
    smoothed.push({
      ...measurements[i],
      value: avgValue,
      confidence: avgConfidence,
    });
  }
  
  return smoothed;
}

/**
 * Validates measurement against ground truth
 */
export function validateMeasurement(
  measured: number, 
  groundTruth: number
): { error: number; percentError: number; withinTolerance: boolean } {
  const error = Math.abs(measured - groundTruth);
  const percentError = (error / groundTruth) * 100;
  const withinTolerance = error <= 2.0; // 2cm tolerance
  
  return { error, percentError, withinTolerance };
}

/**
 * Calculates error metrics for a set of measurements
 */
export function calculateErrorMetrics(
  measurements: Array<{ measured: number; groundTruth: number }>
): {
  mae: number;
  rmse: number;
  bias: number;
  within1cm: number;
  within2cm: number;
  within5cm: number;
} {
  if (measurements.length === 0) {
    return {
      mae: 0,
      rmse: 0,
      bias: 0,
      within1cm: 0,
      within2cm: 0,
      within5cm: 0,
    };
  }
  
  const errors = measurements.map(m => m.measured - m.groundTruth);
  const absoluteErrors = errors.map(e => Math.abs(e));
  
  const mae = absoluteErrors.reduce((sum, e) => sum + e, 0) / absoluteErrors.length;
  const rmse = Math.sqrt(
    errors.reduce((sum, e) => sum + e * e, 0) / errors.length
  );
  const bias = errors.reduce((sum, e) => sum + e, 0) / errors.length;
  
  const within1cm = absoluteErrors.filter(e => e <= 1.0).length / absoluteErrors.length;
  const within2cm = absoluteErrors.filter(e => e <= 2.0).length / absoluteErrors.length;
  const within5cm = absoluteErrors.filter(e => e <= 5.0).length / absoluteErrors.length;
  
  return { mae, rmse, bias, within1cm, within2cm, within5cm };
}

/**
 * Default correction factors for different body regions
 * These MUST be tuned with ground-truth dataset
 */
export const DEFAULT_CORRECTION_FACTORS: CorrectionFactors = {
  chest: 1.00,
  waist: 1.02,
  hips: 1.01,
  thigh: 1.04,
  calf: 1.03,
  neck: 1.00,
  wrist: 1.00,
  ankle: 1.00,
};

/**
 * Loads correction factors from configuration
 */
export function loadCorrectionFactors(): CorrectionFactors {
  // In a real implementation, this would load from a config file
  // For now, return the default factors
  return DEFAULT_CORRECTION_FACTORS;
}

/**
 * Saves correction factors to configuration
 */
export function saveCorrectionFactors(factors: CorrectionFactors): void {
  // In a real implementation, this would save to a config file
  console.log('Saving correction factors:', factors);
}
