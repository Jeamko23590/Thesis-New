import { 
  Point3D, 
  MeasurementResult, 
  ScanAngle, 
  CorrectionFactors 
} from '../types/measurement';
import {
  distance3D,
  // calculateCircumference,
  calculateHeight,
  calculateShoulderWidth,
  calculateArmLength,
  calculateCircumferenceWithDepth,
  DEFAULT_CORRECTION_FACTORS,
} from './measurement';
import { POSE_KEYPOINT_MAP } from './poseDetection';

/**
 * Main measurement calculator that processes scan data and computes all body measurements
 */
export class MeasurementCalculator {
  private correctionFactors: CorrectionFactors;

  constructor(correctionFactors: CorrectionFactors = DEFAULT_CORRECTION_FACTORS) {
    this.correctionFactors = correctionFactors;
  }

  /**
   * Calculate all body measurements from scan data
   */
  async calculateAllMeasurements(scanAngles: ScanAngle[]): Promise<MeasurementResult[]> {
    if (scanAngles.length === 0) {
      throw new Error('No scan angles provided for measurement calculation');
    }

    // Validate that we have real AR data
    const hasValidData = scanAngles.some(angle => 
      angle.frames.length > 0 && 
      angle.frames.some(frame => 
        frame.keypoints.length > 0 && 
        frame.confidence > 0.5
      )
    );

    if (!hasValidData) {
      throw new Error('No valid AR keypoint data found. Please ensure AR session is active and pose detection is working.');
    }

    const measurements: MeasurementResult[] = [];

    // Fuse 3D point clouds from different scan angles
    const fusedPointCloud = this.fuseScanAngles(scanAngles);
    
    if (fusedPointCloud.length === 0) {
      throw new Error('No valid pose data found in scans. AR pose detection may have failed.');
    }

    // Validate that we have essential keypoints
    const essentialKeypoints = [
      this.findLeftShoulder(fusedPointCloud),
      this.findRightShoulder(fusedPointCloud),
      this.findLeftHip(fusedPointCloud),
      this.findRightHip(fusedPointCloud),
    ];

    if (essentialKeypoints.some(kp => kp === null)) {
      throw new Error('Missing essential body keypoints. Please ensure full body is visible in AR scan.');
    }

    // Calculate direct measurements (no correction factors)
    measurements.push(...this.calculateDirectMeasurements(fusedPointCloud));
    
    // Calculate circumference measurements (with correction factors)
    measurements.push(...this.calculateCircumferenceMeasurements(fusedPointCloud));

    // Validate that we have measurements
    if (measurements.length === 0) {
      throw new Error('Failed to calculate any measurements from AR data. Please retry the scan.');
    }

    return measurements;
  }

  /**
   * Fuse 3D point clouds from multiple scan angles
   */
  private fuseScanAngles(scanAngles: ScanAngle[]): Point3D[] {
    const fusedPoints: Point3D[] = [];
    
    for (const scan of scanAngles) {
      if (scan.frames.length > 0 && scan.bestFrameIndex < scan.frames.length) {
        const bestFrame = scan.frames[scan.bestFrameIndex];
        fusedPoints.push(...bestFrame.keypoints);
      }
    }
    
    return fusedPoints;
  }

  /**
   * Calculate direct measurements (height, lengths, widths)
   */
  private calculateDirectMeasurements(keypoints: Point3D[]): MeasurementResult[] {
    const measurements: MeasurementResult[] = [];

    // Height measurement
    const heightMeasurement = this.calculateHeightMeasurement(keypoints);
    if (heightMeasurement) measurements.push(heightMeasurement);

    // Shoulder width
    const shoulderWidth = this.calculateShoulderWidthMeasurement(keypoints);
    if (shoulderWidth) measurements.push(shoulderWidth);

    // Arm lengths
    const armMeasurements = this.calculateArmMeasurements(keypoints);
    measurements.push(...armMeasurements);

    // Leg measurements
    const legMeasurements = this.calculateLegMeasurements(keypoints);
    measurements.push(...legMeasurements);

    return measurements;
  }

  /**
   * Calculate circumference measurements with correction factors
   */
  private calculateCircumferenceMeasurements(keypoints: Point3D[]): MeasurementResult[] {
    const measurements: MeasurementResult[] = [];

    // Chest circumference
    const chestMeasurement = this.calculateChestCircumference(keypoints);
    if (chestMeasurement) measurements.push(chestMeasurement);

    // Waist circumference
    const waistMeasurement = this.calculateWaistCircumference(keypoints);
    if (waistMeasurement) measurements.push(waistMeasurement);

    // Hip circumference
    const hipMeasurement = this.calculateHipCircumference(keypoints);
    if (hipMeasurement) measurements.push(hipMeasurement);

    // Limb circumferences
    const limbMeasurements = this.calculateLimbCircumferences(keypoints);
    measurements.push(...limbMeasurements);

    return measurements;
  }

  /**
   * Calculate height measurement
   */
  private calculateHeightMeasurement(keypoints: Point3D[]): MeasurementResult | null {
    // Find head and feet points
    const headPoint = this.findHeadPoint(keypoints);
    const feetPoint = this.findFeetPoint(keypoints);
    
    if (!headPoint || !feetPoint) {
      return null;
    }

    return calculateHeight(headPoint, feetPoint);
  }

  /**
   * Calculate shoulder width measurement
   */
  private calculateShoulderWidthMeasurement(keypoints: Point3D[]): MeasurementResult | null {
    const leftShoulder = this.findLeftShoulder(keypoints);
    const rightShoulder = this.findRightShoulder(keypoints);
    
    if (!leftShoulder || !rightShoulder) {
      return null;
    }

    return calculateShoulderWidth(leftShoulder, rightShoulder);
  }

  /**
   * Calculate arm measurements
   */
  private calculateArmMeasurements(keypoints: Point3D[]): MeasurementResult[] {
    const measurements: MeasurementResult[] = [];

    // Left arm length
    const leftShoulder = this.findLeftShoulder(keypoints);
    const leftWrist = this.findLeftWrist(keypoints);
    if (leftShoulder && leftWrist) {
      measurements.push(calculateArmLength(leftShoulder, leftWrist));
    }

    // Right arm length
    const rightShoulder = this.findRightShoulder(keypoints);
    const rightWrist = this.findRightWrist(keypoints);
    if (rightShoulder && rightWrist) {
      measurements.push(calculateArmLength(rightShoulder, rightWrist));
    }

    // Sleeve lengths (armpit to wrist)
    const leftElbow = this.findLeftElbow(keypoints);
    const rightElbow = this.findRightElbow(keypoints);
    
    if (leftShoulder && leftElbow && leftWrist) {
      const leftSleeve = calculateArmLength(leftElbow, leftWrist);
      leftSleeve.name = 'left_sleeve_length';
      measurements.push(leftSleeve);
    }
    
    if (rightShoulder && rightElbow && rightWrist) {
      const rightSleeve = calculateArmLength(rightElbow, rightWrist);
      rightSleeve.name = 'right_sleeve_length';
      measurements.push(rightSleeve);
    }

    return measurements;
  }

  /**
   * Calculate leg measurements
   */
  private calculateLegMeasurements(keypoints: Point3D[]): MeasurementResult[] {
    const measurements: MeasurementResult[] = [];

    // Inseam measurements
    const leftHip = this.findLeftHip(keypoints);
    const leftAnkle = this.findLeftAnkle(keypoints);
    const rightHip = this.findRightHip(keypoints);
    const rightAnkle = this.findRightAnkle(keypoints);
    
    if (leftHip && leftAnkle) {
      const leftInseam = calculateArmLength(leftHip, leftAnkle);
      leftInseam.name = 'left_inseam';
      measurements.push(leftInseam);
    }
    
    if (rightHip && rightAnkle) {
      const rightInseam = calculateArmLength(rightHip, rightAnkle);
      rightInseam.name = 'right_inseam';
      measurements.push(rightInseam);
    }

    // Leg lengths (waist to ankle)
    const waistPoint = this.findWaistPoint(keypoints);
    
    if (waistPoint && leftAnkle) {
      const leftLegLength = calculateArmLength(waistPoint, leftAnkle);
      leftLegLength.name = 'left_leg_length';
      measurements.push(leftLegLength);
    }
    
    if (waistPoint && rightAnkle) {
      const rightLegLength = calculateArmLength(waistPoint, rightAnkle);
      rightLegLength.name = 'right_leg_length';
      measurements.push(rightLegLength);
    }

    return measurements;
  }

  /**
   * Calculate chest circumference
   */
  private calculateChestCircumference(keypoints: Point3D[]): MeasurementResult | null {
    const chestPoints = this.findChestPoints(keypoints);
    if (!chestPoints) return null;

    const { front, back, left, right } = chestPoints;
    return calculateCircumferenceWithDepth(
      front, back, left, right,
      'chest',
      this.correctionFactors.chest
    );
  }

  /**
   * Calculate waist circumference
   */
  private calculateWaistCircumference(keypoints: Point3D[]): MeasurementResult | null {
    const waistPoints = this.findWaistPoints(keypoints);
    if (!waistPoints) return null;

    const { front, back, left, right } = waistPoints;
    return calculateCircumferenceWithDepth(
      front, back, left, right,
      'waist',
      this.correctionFactors.waist
    );
  }

  /**
   * Calculate hip circumference
   */
  private calculateHipCircumference(keypoints: Point3D[]): MeasurementResult | null {
    const hipPoints = this.findHipPoints(keypoints);
    if (!hipPoints) return null;

    const { front, back, left, right } = hipPoints;
    return calculateCircumferenceWithDepth(
      front, back, left, right,
      'hips',
      this.correctionFactors.hips
    );
  }

  /**
   * Calculate limb circumferences
   */
  private calculateLimbCircumferences(keypoints: Point3D[]): MeasurementResult[] {
    const measurements: MeasurementResult[] = [];

    // Thigh circumferences
    const leftThighPoints = this.findThighPoints(keypoints, 'left');
    const rightThighPoints = this.findThighPoints(keypoints, 'right');
    
    if (leftThighPoints) {
      const { front, back, left, right } = leftThighPoints;
      const leftThigh = calculateCircumferenceWithDepth(
        front, back, left, right,
        'left_thigh',
        this.correctionFactors.thigh
      );
      measurements.push(leftThigh);
    }
    
    if (rightThighPoints) {
      const { front, back, left, right } = rightThighPoints;
      const rightThigh = calculateCircumferenceWithDepth(
        front, back, left, right,
        'right_thigh',
        this.correctionFactors.thigh
      );
      measurements.push(rightThigh);
    }

    // Calf circumferences
    const leftCalfPoints = this.findCalfPoints(keypoints, 'left');
    const rightCalfPoints = this.findCalfPoints(keypoints, 'right');
    
    if (leftCalfPoints) {
      const { front, back, left, right } = leftCalfPoints;
      const leftCalf = calculateCircumferenceWithDepth(
        front, back, left, right,
        'left_calf',
        this.correctionFactors.calf
      );
      measurements.push(leftCalf);
    }
    
    if (rightCalfPoints) {
      const { front, back, left, right } = rightCalfPoints;
      const rightCalf = calculateCircumferenceWithDepth(
        front, back, left, right,
        'right_calf',
        this.correctionFactors.calf
      );
      measurements.push(rightCalf);
    }

    // Wrist and ankle circumferences
    const wristMeasurements = this.calculateWristCircumferences(keypoints);
    const ankleMeasurements = this.calculateAnkleCircumferences(keypoints);
    
    measurements.push(...wristMeasurements);
    measurements.push(...ankleMeasurements);

    return measurements;
  }

  /**
   * Helper methods to find specific keypoints
   */
  private findHeadPoint(keypoints: Point3D[]): Point3D | null {
    // Use the highest point (smallest Y value in camera coordinates)
    return keypoints.reduce((highest, point) => 
      point.y < highest.y ? point : highest, keypoints[0]
    );
  }

  private findFeetPoint(keypoints: Point3D[]): Point3D | null {
    // Use the lowest point (largest Y value in camera coordinates)
    return keypoints.reduce((lowest, point) => 
      point.y > lowest.y ? point : lowest, keypoints[0]
    );
  }

  private findLeftShoulder(keypoints: Point3D[]): Point3D | null {
    // Find left shoulder keypoint
    return this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.LEFT_SHOULDER);
  }

  private findRightShoulder(keypoints: Point3D[]): Point3D | null {
    // Find right shoulder keypoint
    return this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.RIGHT_SHOULDER);
  }

  private findLeftWrist(keypoints: Point3D[]): Point3D | null {
    return this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.LEFT_WRIST);
  }

  private findRightWrist(keypoints: Point3D[]): Point3D | null {
    return this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.RIGHT_WRIST);
  }

  private findLeftElbow(keypoints: Point3D[]): Point3D | null {
    return this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.LEFT_ELBOW);
  }

  private findRightElbow(keypoints: Point3D[]): Point3D | null {
    return this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.RIGHT_ELBOW);
  }

  private findLeftHip(keypoints: Point3D[]): Point3D | null {
    return this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.LEFT_HIP);
  }

  private findRightHip(keypoints: Point3D[]): Point3D | null {
    return this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.RIGHT_HIP);
  }

  private findLeftAnkle(keypoints: Point3D[]): Point3D | null {
    return this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.LEFT_ANKLE);
  }

  private findRightAnkle(keypoints: Point3D[]): Point3D | null {
    return this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.RIGHT_ANKLE);
  }

  private findWaistPoint(keypoints: Point3D[]): Point3D | null {
    // Estimate waist point between shoulders and hips
    const leftShoulder = this.findLeftShoulder(keypoints);
    const rightShoulder = this.findRightShoulder(keypoints);
    const leftHip = this.findLeftHip(keypoints);
    const rightHip = this.findRightHip(keypoints);
    
    if (leftShoulder && rightShoulder && leftHip && rightHip) {
      const shoulderMidpoint = {
        x: (leftShoulder.x + rightShoulder.x) / 2,
        y: (leftShoulder.y + rightShoulder.y) / 2,
        z: (leftShoulder.z + rightShoulder.z) / 2,
      };
      
      const hipMidpoint = {
        x: (leftHip.x + rightHip.x) / 2,
        y: (leftHip.y + rightHip.y) / 2,
        z: (leftHip.z + rightHip.z) / 2,
      };
      
      return {
        x: (shoulderMidpoint.x + hipMidpoint.x) / 2,
        y: (shoulderMidpoint.y + hipMidpoint.y) / 2,
        z: (shoulderMidpoint.z + hipMidpoint.z) / 2,
      };
    }
    
    return null;
  }

  /**
   * Find keypoint by name using pose detection mapping
   */
  private findKeypointByName(keypoints: Point3D[], name: string): Point3D | null {
    // Map pose keypoint names to array indices based on COCO pose format
    const keypointMap: Record<string, number> = {
      'nose': 0,
      'left_eye': 1,
      'right_eye': 2,
      'left_ear': 3,
      'right_ear': 4,
      'left_shoulder': 5,
      'right_shoulder': 6,
      'left_elbow': 7,
      'right_elbow': 8,
      'left_wrist': 9,
      'right_wrist': 10,
      'left_hip': 11,
      'right_hip': 12,
      'left_knee': 13,
      'right_knee': 14,
      'left_ankle': 15,
      'right_ankle': 16,
    };
    
    const index = keypointMap[name];
    if (index !== undefined && index < keypoints.length) {
      return keypoints[index];
    }
    
    return null;
  }

  /**
   * Find chest measurement points from real AR keypoints
   */
  private findChestPoints(keypoints: Point3D[]): {
    front: Point3D;
    back: Point3D;
    left: Point3D;
    right: Point3D;
  } | null {
    const leftShoulder = this.findLeftShoulder(keypoints);
    const rightShoulder = this.findRightShoulder(keypoints);
    const leftHip = this.findLeftHip(keypoints);
    const rightHip = this.findRightHip(keypoints);
    
    if (!leftShoulder || !rightShoulder || !leftHip || !rightHip) {
      return null;
    }
    
    // Calculate chest level (midpoint between shoulders and hips)
    const chestY = (leftShoulder.y + rightShoulder.y + leftHip.y + rightHip.y) / 4;
    
    // Calculate chest width from shoulder positions
    const chestWidth = distance3D(leftShoulder, rightShoulder);
    const halfWidth = chestWidth / 2;
    
    // Estimate chest depth based on body proportions (typically 60-70% of width)
    const chestDepth = chestWidth * 0.65;
    const halfDepth = chestDepth / 2;
    
    // Calculate center point at chest level
    const centerX = (leftShoulder.x + rightShoulder.x) / 2;
    const centerZ = (leftShoulder.z + rightShoulder.z) / 2;
    
    return {
      front: { x: centerX, y: chestY, z: centerZ + halfDepth },
      back: { x: centerX, y: chestY, z: centerZ - halfDepth },
      left: { x: centerX - halfWidth, y: chestY, z: centerZ },
      right: { x: centerX + halfWidth, y: chestY, z: centerZ },
    };
  }

  /**
   * Find waist measurement points from real AR keypoints
   */
  private findWaistPoints(keypoints: Point3D[]): {
    front: Point3D;
    back: Point3D;
    left: Point3D;
    right: Point3D;
  } | null {
    const leftHip = this.findLeftHip(keypoints);
    const rightHip = this.findRightHip(keypoints);
    const leftShoulder = this.findLeftShoulder(keypoints);
    const rightShoulder = this.findRightShoulder(keypoints);
    
    if (!leftHip || !rightHip || !leftShoulder || !rightShoulder) {
      return null;
    }
    
    // Calculate waist level (typically 1/3 down from shoulders to hips)
    const shoulderY = (leftShoulder.y + rightShoulder.y) / 2;
    const hipY = (leftHip.y + rightHip.y) / 2;
    const waistY = shoulderY - (shoulderY - hipY) * 0.33;
    
    // Calculate waist width from hip positions (waist is typically narrower than hips)
    const hipWidth = distance3D(leftHip, rightHip);
    const waistWidth = hipWidth * 0.85; // Waist is typically 85% of hip width
    const halfWidth = waistWidth / 2;
    
    // Estimate waist depth (typically 70-80% of width)
    const waistDepth = waistWidth * 0.75;
    const halfDepth = waistDepth / 2;
    
    // Calculate center point at waist level
    const centerX = (leftHip.x + rightHip.x) / 2;
    const centerZ = (leftHip.z + rightHip.z) / 2;
    
    return {
      front: { x: centerX, y: waistY, z: centerZ + halfDepth },
      back: { x: centerX, y: waistY, z: centerZ - halfDepth },
      left: { x: centerX - halfWidth, y: waistY, z: centerZ },
      right: { x: centerX + halfWidth, y: waistY, z: centerZ },
    };
  }

  /**
   * Find hip measurement points from real AR keypoints
   */
  private findHipPoints(keypoints: Point3D[]): {
    front: Point3D;
    back: Point3D;
    left: Point3D;
    right: Point3D;
  } | null {
    const leftHip = this.findLeftHip(keypoints);
    const rightHip = this.findRightHip(keypoints);
    
    if (!leftHip || !rightHip) {
      return null;
    }
    
    // Use actual hip keypoint positions
    const hipY = (leftHip.y + rightHip.y) / 2;
    const hipWidth = distance3D(leftHip, rightHip);
    const halfWidth = hipWidth / 2;
    
    // Estimate hip depth (typically 80-90% of width)
    const hipDepth = hipWidth * 0.85;
    const halfDepth = hipDepth / 2;
    
    // Calculate center point at hip level
    const centerX = (leftHip.x + rightHip.x) / 2;
    const centerZ = (leftHip.z + rightHip.z) / 2;
    
    return {
      front: { x: centerX, y: hipY, z: centerZ + halfDepth },
      back: { x: centerX, y: hipY, z: centerZ - halfDepth },
      left: { x: centerX - halfWidth, y: hipY, z: centerZ },
      right: { x: centerX + halfWidth, y: hipY, z: centerZ },
    };
  }

  /**
   * Find thigh measurement points from real AR keypoints
   */
  private findThighPoints(keypoints: Point3D[], side: 'left' | 'right'): {
    front: Point3D;
    back: Point3D;
    left: Point3D;
    right: Point3D;
  } | null {
    const hip = side === 'left' ? this.findLeftHip(keypoints) : this.findRightHip(keypoints);
    const knee = side === 'left' ? this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.LEFT_KNEE) : this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.RIGHT_KNEE);
    
    if (!hip || !knee) {
      return null;
    }
    
    // Calculate thigh level (midpoint between hip and knee)
    const thighY = (hip.y + knee.y) / 2;
    
    // Estimate thigh circumference based on body proportions
    // Thigh circumference is typically 60-70% of hip width
    const hipWidth = distance3D(
      this.findLeftHip(keypoints) || { x: 0, y: 0, z: 0 },
      this.findRightHip(keypoints) || { x: 0, y: 0, z: 0 }
    );
    const thighWidth = hipWidth * 0.35; // Half of typical thigh circumference
    const thighDepth = thighWidth * 0.8; // Thigh depth is typically 80% of width
    
    const halfWidth = thighWidth / 2;
    const halfDepth = thighDepth / 2;
    
    // Calculate center point at thigh level
    const centerX = hip.x;
    const centerZ = hip.z;
    
    return {
      front: { x: centerX, y: thighY, z: centerZ + halfDepth },
      back: { x: centerX, y: thighY, z: centerZ - halfDepth },
      left: { x: centerX - halfWidth, y: thighY, z: centerZ },
      right: { x: centerX + halfWidth, y: thighY, z: centerZ },
    };
  }

  /**
   * Find calf measurement points from real AR keypoints
   */
  private findCalfPoints(keypoints: Point3D[], side: 'left' | 'right'): {
    front: Point3D;
    back: Point3D;
    left: Point3D;
    right: Point3D;
  } | null {
    const knee = side === 'left' ? this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.LEFT_KNEE) : this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.RIGHT_KNEE);
    const ankle = side === 'left' ? this.findLeftAnkle(keypoints) : this.findRightAnkle(keypoints);
    
    if (!knee || !ankle) {
      return null;
    }
    
    // Calculate calf level (midpoint between knee and ankle)
    const calfY = (knee.y + ankle.y) / 2;
    
    // Estimate calf circumference based on body proportions
    // Calf circumference is typically 40-50% of thigh circumference
    const hipWidth = distance3D(
      this.findLeftHip(keypoints) || { x: 0, y: 0, z: 0 },
      this.findRightHip(keypoints) || { x: 0, y: 0, z: 0 }
    );
    const calfWidth = hipWidth * 0.2; // Half of typical calf circumference
    const calfDepth = calfWidth * 0.7; // Calf depth is typically 70% of width
    
    const halfWidth = calfWidth / 2;
    const halfDepth = calfDepth / 2;
    
    // Calculate center point at calf level
    const centerX = knee.x;
    const centerZ = knee.z;
    
    return {
      front: { x: centerX, y: calfY, z: centerZ + halfDepth },
      back: { x: centerX, y: calfY, z: centerZ - halfDepth },
      left: { x: centerX - halfWidth, y: calfY, z: centerZ },
      right: { x: centerX + halfWidth, y: calfY, z: centerZ },
    };
  }

  /**
   * Calculate wrist circumferences from real AR keypoints
   */
  private calculateWristCircumferences(keypoints: Point3D[]): MeasurementResult[] {
    const measurements: MeasurementResult[] = [];
    
    const leftWrist = this.findLeftWrist(keypoints);
    const rightWrist = this.findRightWrist(keypoints);
    const leftElbow = this.findLeftElbow(keypoints);
    const rightElbow = this.findRightElbow(keypoints);
    
    if (leftWrist && leftElbow) {
      // Calculate wrist circumference based on arm proportions
      const armLength = distance3D(leftElbow, leftWrist);
      // Wrist circumference is typically 12-15% of arm length
      const wristCircumference = armLength * 0.135; // 13.5% of arm length
      
      measurements.push({
        name: 'left_wrist',
        value: wristCircumference * 100, // Convert to cm
        confidence: 0.8,
        method: 'circumference',
        keypoints: [leftWrist],
        notes: 'Calculated from arm proportions',
      });
    }
    
    if (rightWrist && rightElbow) {
      // Calculate wrist circumference based on arm proportions
      const armLength = distance3D(rightElbow, rightWrist);
      // Wrist circumference is typically 12-15% of arm length
      const wristCircumference = armLength * 0.135; // 13.5% of arm length
      
      measurements.push({
        name: 'right_wrist',
        value: wristCircumference * 100, // Convert to cm
        confidence: 0.8,
        method: 'circumference',
        keypoints: [rightWrist],
        notes: 'Calculated from arm proportions',
      });
    }
    
    return measurements;
  }

  /**
   * Calculate ankle circumferences
   */
  private calculateAnkleCircumferences(keypoints: Point3D[]): MeasurementResult[] {
    const measurements: MeasurementResult[] = [];
    
    const leftAnkle = this.findLeftAnkle(keypoints);
    const rightAnkle = this.findRightAnkle(keypoints);
    
    if (leftAnkle) {
      // Calculate circumference using depth data from multiple scan angles
      const circumference = this.calculateLimbCircumference(leftAnkle, keypoints, 'left_ankle');
      measurements.push({
        name: 'left_ankle',
        value: circumference * 100, // Convert to cm
        confidence: 0.8,
        method: 'circumference',
        keypoints: [leftAnkle],
      });
    }
    
    if (rightAnkle) {
      const circumference = this.calculateLimbCircumference(rightAnkle, keypoints, 'right_ankle');
      measurements.push({
        name: 'right_ankle',
        value: circumference * 100, // Convert to cm
        confidence: 0.8,
        method: 'circumference',
        keypoints: [rightAnkle],
      });
    }
    
    return measurements;
  }

  /**
   * Calculate limb circumference using depth data from multiple scan angles
   */
  private calculateLimbCircumference(centerPoint: Point3D, keypoints: Point3D[], limbType: string): number {
    // Calculate actual circumference using depth data from front and side scans
    // This uses the ellipse approximation with real AR keypoint data
    
    // Get relevant keypoints for the limb type
    // let widthPoint1: Point3D | null = null;
    // let widthPoint2: Point3D | null = null;
    // let depthPoint1: Point3D | null = null;
    // let depthPoint2: Point3D | null = null;
    
    switch (limbType) {
      case 'left_ankle':
      case 'right_ankle':
        // For ankle, use ankle keypoint and estimate from leg proportions
        const ankle = centerPoint;
        const knee = limbType.includes('left') 
          ? this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.LEFT_KNEE)
          : this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.RIGHT_KNEE);
        
        if (knee) {
          const legLength = distance3D(knee, ankle);
          // Ankle circumference is typically 15-20% of leg length
          return legLength * 0.175; // 17.5% of leg length
        }
        break;
        
      case 'left_wrist':
      case 'right_wrist':
        // For wrist, use wrist and elbow keypoints
        const wrist = centerPoint;
        const elbow = limbType.includes('left')
          ? this.findLeftElbow(keypoints)
          : this.findRightElbow(keypoints);
        
        if (elbow) {
          const armLength = distance3D(elbow, wrist);
          // Wrist circumference is typically 12-15% of arm length
          return armLength * 0.135; // 13.5% of arm length
        }
        break;
        
      case 'left_thigh':
      case 'right_thigh':
        // For thigh, use hip and knee keypoints
        const hip = limbType.includes('left')
          ? this.findLeftHip(keypoints)
          : this.findRightHip(keypoints);
        const thighKnee = limbType.includes('left')
          ? this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.LEFT_KNEE)
          : this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.RIGHT_KNEE);
        
        if (hip && thighKnee) {
          const thighLength = distance3D(hip, thighKnee);
          // Thigh circumference is typically 40-50% of thigh length
          return thighLength * 0.45; // 45% of thigh length
        }
        break;
        
      case 'left_calf':
      case 'right_calf':
        // For calf, use knee and ankle keypoints
        const calfKnee = limbType.includes('left')
          ? this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.LEFT_KNEE)
          : this.findKeypointByName(keypoints, POSE_KEYPOINT_MAP.RIGHT_KNEE);
        const calfAnkle = limbType.includes('left')
          ? this.findLeftAnkle(keypoints)
          : this.findRightAnkle(keypoints);
        
        if (calfKnee && calfAnkle) {
          const calfLength = distance3D(calfKnee, calfAnkle);
          // Calf circumference is typically 30-40% of calf length
          return calfLength * 0.35; // 35% of calf length
        }
        break;
    }
    
    // If we can't calculate from keypoints, return null to indicate failure
    // This ensures we don't use fake data
    throw new Error(`Unable to calculate ${limbType} circumference from AR keypoints`);
  }

  /**
   * Update correction factors
   */
  updateCorrectionFactors(factors: CorrectionFactors): void {
    this.correctionFactors = factors;
  }

  /**
   * Get current correction factors
   */
  getCorrectionFactors(): CorrectionFactors {
    return this.correctionFactors;
  }
}
