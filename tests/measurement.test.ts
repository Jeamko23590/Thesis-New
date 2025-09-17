import {
  unproject,
  project,
  distance3D,
  distance2D,
  ellipseCircumference,
  ellipseCircumferenceRamanujan,
  calculateCircumference,
  findClosestPoint,
  calculateCentroid,
  calculateAverageConfidence,
  filterPosesByConfidence,
  calculateHeight,
  calculateShoulderWidth,
  calculateArmLength,
  calculateCircumferenceWithDepth,
  smoothMeasurements,
  validateMeasurement,
  calculateErrorMetrics,
  DEFAULT_CORRECTION_FACTORS,
} from '../src/utils/measurement';
import { Point3D, Point2D, CameraIntrinsics, Pose3D, MeasurementResult } from '../src/types/measurement';

describe('Measurement Utils', () => {
  const mockIntrinsics: CameraIntrinsics = {
    fx: 500,
    fy: 500,
    cx: 320,
    cy: 240,
    width: 640,
    height: 480,
  };

  describe('unproject', () => {
    it('should correctly unproject 2D pixel to 3D world coordinates', () => {
      const pixel: Point2D = { x: 320, y: 240 };
      const depth = 1.0;
      
      const result = unproject(pixel, depth, mockIntrinsics);
      
      expect(result.x).toBeCloseTo(0, 5);
      expect(result.y).toBeCloseTo(0, 5);
      expect(result.z).toBe(1.0);
    });

    it('should handle off-center pixels correctly', () => {
      const pixel: Point2D = { x: 420, y: 340 };
      const depth = 2.0;
      
      const result = unproject(pixel, depth, mockIntrinsics);
      
      expect(result.x).toBeCloseTo(0.4, 5); // (420-320) * 2 / 500
      expect(result.y).toBeCloseTo(0.4, 5); // (340-240) * 2 / 500
      expect(result.z).toBe(2.0);
    });
  });

  describe('project', () => {
    it('should correctly project 3D world point to 2D pixel coordinates', () => {
      const point: Point3D = { x: 0, y: 0, z: 1.0 };
      
      const result = project(point, mockIntrinsics);
      
      expect(result.x).toBeCloseTo(320, 5);
      expect(result.y).toBeCloseTo(240, 5);
    });

    it('should handle off-center 3D points correctly', () => {
      const point: Point3D = { x: 0.2, y: 0.2, z: 1.0 };
      
      const result = project(point, mockIntrinsics);
      
      expect(result.x).toBeCloseTo(420, 5); // 0.2 * 500 / 1.0 + 320
      expect(result.y).toBeCloseTo(340, 5); // 0.2 * 500 / 1.0 + 240
    });
  });

  describe('distance3D', () => {
    it('should calculate correct 3D distance', () => {
      const point1: Point3D = { x: 0, y: 0, z: 0 };
      const point2: Point3D = { x: 3, y: 4, z: 0 };
      
      const distance = distance3D(point1, point2);
      
      expect(distance).toBe(5);
    });

    it('should handle 3D distance with z component', () => {
      const point1: Point3D = { x: 0, y: 0, z: 0 };
      const point2: Point3D = { x: 0, y: 0, z: 5 };
      
      const distance = distance3D(point1, point2);
      
      expect(distance).toBe(5);
    });
  });

  describe('distance2D', () => {
    it('should calculate correct 2D distance', () => {
      const point1: Point2D = { x: 0, y: 0 };
      const point2: Point2D = { x: 3, y: 4 };
      
      const distance = distance2D(point1, point2);
      
      expect(distance).toBe(5);
    });
  });

  describe('ellipseCircumference', () => {
    it('should calculate ellipse circumference correctly', () => {
      const circumference = ellipseCircumference(5, 3);
      
      // Expected value for ellipse with semi-major axis 5, semi-minor axis 3
      expect(circumference).toBeCloseTo(25.526, 2);
    });

    it('should handle circle (equal axes)', () => {
      const circumference = ellipseCircumference(5, 5);
      
      // Should be close to 2πr = 2π * 5 = 31.416
      expect(circumference).toBeCloseTo(31.416, 2);
    });
  });

  describe('ellipseCircumferenceRamanujan', () => {
    it('should calculate ellipse circumference using Ramanujan approximation', () => {
      const circumference = ellipseCircumferenceRamanujan(5, 3);
      
      // Expected value using Ramanujan approximation
      expect(circumference).toBeCloseTo(25.526, 2);
    });

    it('should match ellipseCircumference for same inputs', () => {
      const a = 5, b = 3;
      const ramanujan = ellipseCircumferenceRamanujan(a, b);
      const standard = ellipseCircumference(a, b);
      
      expect(ramanujan).toBeCloseTo(standard, 1);
    });
  });

  describe('calculateCircumference', () => {
    it('should calculate circumference with correction factor', () => {
      const width = 10;
      const depth = 6;
      const correctionFactor = 1.02;
      
      const circumference = calculateCircumference(width, depth, correctionFactor);
      
      // Should be approximately 2π * sqrt((a²+b²)/2) * correctionFactor
      expect(circumference).toBeCloseTo(25.526 * correctionFactor, 1);
    });

    it('should use default correction factor of 1.0', () => {
      const width = 10;
      const depth = 6;
      
      const circumference = calculateCircumference(width, depth);
      
      expect(circumference).toBeCloseTo(25.526, 1);
    });
  });

  describe('findClosestPoint', () => {
    it('should find closest point in point cloud', () => {
      const targetPoint: Point3D = { x: 0, y: 0, z: 0 };
      const pointCloud: Point3D[] = [
        { x: 5, y: 0, z: 0 },
        { x: 1, y: 1, z: 1 },
        { x: 10, y: 0, z: 0 },
      ];
      
      const closest = findClosestPoint(targetPoint, pointCloud);
      
      expect(closest).toEqual({ x: 1, y: 1, z: 1 });
    });

    it('should return null when no points within max distance', () => {
      const targetPoint: Point3D = { x: 0, y: 0, z: 0 };
      const pointCloud: Point3D[] = [
        { x: 100, y: 0, z: 0 },
        { x: 200, y: 0, z: 0 },
      ];
      
      const closest = findClosestPoint(targetPoint, pointCloud, 50);
      
      expect(closest).toBeNull();
    });
  });

  describe('calculateCentroid', () => {
    it('should calculate centroid of points', () => {
      const points: Point3D[] = [
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
        { x: 0, y: 2, z: 0 },
        { x: 2, y: 2, z: 0 },
      ];
      
      const centroid = calculateCentroid(points);
      
      expect(centroid.x).toBe(1);
      expect(centroid.y).toBe(1);
      expect(centroid.z).toBe(0);
    });

    it('should handle empty point array', () => {
      const centroid = calculateCentroid([]);
      
      expect(centroid.x).toBe(0);
      expect(centroid.y).toBe(0);
      expect(centroid.z).toBe(0);
    });
  });

  describe('calculateAverageConfidence', () => {
    it('should calculate average confidence', () => {
      const poses: Pose3D[] = [
        { keypoints: [], confidence: 0.8, timestamp: 0 },
        { keypoints: [], confidence: 0.6, timestamp: 0 },
        { keypoints: [], confidence: 1.0, timestamp: 0 },
      ];
      
      const average = calculateAverageConfidence(poses);
      
      expect(average).toBeCloseTo(0.8, 5);
    });

    it('should return 0 for empty array', () => {
      const average = calculateAverageConfidence([]);
      
      expect(average).toBe(0);
    });
  });

  describe('filterPosesByConfidence', () => {
    it('should filter poses by confidence threshold', () => {
      const poses: Pose3D[] = [
        { keypoints: [], confidence: 0.9, timestamp: 0 },
        { keypoints: [], confidence: 0.5, timestamp: 0 },
        { keypoints: [], confidence: 0.7, timestamp: 0 },
        { keypoints: [], confidence: 0.8, timestamp: 0 },
      ];
      
      const filtered = filterPosesByConfidence(poses, 0.7);
      
      expect(filtered).toHaveLength(3);
      expect(filtered.every(pose => pose.confidence >= 0.7)).toBe(true);
    });
  });

  describe('calculateHeight', () => {
    it('should calculate height measurement', () => {
      const headPoint: Point3D = { x: 0, y: 0, z: 0 };
      const feetPoint: Point3D = { x: 0, y: 0, z: -1.75 };
      
      const result = calculateHeight(headPoint, feetPoint);
      
      expect(result.name).toBe('height');
      expect(result.value).toBeCloseTo(175, 1); // 1.75m * 100
      expect(result.confidence).toBe(0.9);
      expect(result.method).toBe('direct');
    });
  });

  describe('calculateShoulderWidth', () => {
    it('should calculate shoulder width measurement', () => {
      const leftShoulder: Point3D = { x: -0.2, y: 0, z: 0 };
      const rightShoulder: Point3D = { x: 0.2, y: 0, z: 0 };
      
      const result = calculateShoulderWidth(leftShoulder, rightShoulder);
      
      expect(result.name).toBe('shoulder_width');
      expect(result.value).toBeCloseTo(40, 1); // 0.4m * 100
      expect(result.confidence).toBe(0.85);
      expect(result.method).toBe('direct');
    });
  });

  describe('calculateArmLength', () => {
    it('should calculate arm length measurement', () => {
      const shoulder: Point3D = { x: 0, y: 0, z: 0 };
      const wrist: Point3D = { x: 0, y: 0, z: -0.6 };
      
      const result = calculateArmLength(shoulder, wrist);
      
      expect(result.name).toBe('arm_length');
      expect(result.value).toBeCloseTo(60, 1); // 0.6m * 100
      expect(result.confidence).toBe(0.8);
      expect(result.method).toBe('direct');
    });
  });

  describe('calculateCircumferenceWithDepth', () => {
    it('should calculate circumference with depth data', () => {
      const frontPoint: Point3D = { x: 0, y: 0, z: 0.1 };
      const backPoint: Point3D = { x: 0, y: 0, z: -0.1 };
      const leftPoint: Point3D = { x: -0.2, y: 0, z: 0 };
      const rightPoint: Point3D = { x: 0.2, y: 0, z: 0 };
      
      const result = calculateCircumferenceWithDepth(
        frontPoint, backPoint, leftPoint, rightPoint,
        'chest', 1.0
      );
      
      expect(result.name).toBe('chest');
      expect(result.value).toBeGreaterThan(0);
      expect(result.confidence).toBe(0.75);
      expect(result.method).toBe('circumference');
    });
  });

  describe('smoothMeasurements', () => {
    it('should smooth measurements using moving average', () => {
      const measurements: MeasurementResult[] = [
        { name: 'test', value: 10, confidence: 0.8, method: 'direct' },
        { name: 'test', value: 12, confidence: 0.9, method: 'direct' },
        { name: 'test', value: 11, confidence: 0.7, method: 'direct' },
        { name: 'test', value: 13, confidence: 0.8, method: 'direct' },
      ];
      
      const smoothed = smoothMeasurements(measurements, 3);
      
      expect(smoothed).toHaveLength(4);
      expect(smoothed[1].value).toBeCloseTo(11, 1); // Average of 10, 12, 11
    });
  });

  describe('validateMeasurement', () => {
    it('should validate measurement against ground truth', () => {
      const result = validateMeasurement(100, 98);
      
      expect(result.error).toBe(2);
      expect(result.percentError).toBeCloseTo(2.04, 2);
      expect(result.withinTolerance).toBe(true);
    });

    it('should detect measurements outside tolerance', () => {
      const result = validateMeasurement(100, 95);
      
      expect(result.error).toBe(5);
      expect(result.withinTolerance).toBe(false);
    });
  });

  describe('calculateErrorMetrics', () => {
    it('should calculate error metrics correctly', () => {
      const measurements = [
        { measured: 100, groundTruth: 98 },
        { measured: 102, groundTruth: 100 },
        { measured: 99, groundTruth: 101 },
        { measured: 101, groundTruth: 99 },
      ];
      
      const metrics = calculateErrorMetrics(measurements);
      
      expect(metrics.mae).toBeCloseTo(2.0, 1);
      expect(metrics.rmse).toBeGreaterThan(0);
      expect(metrics.within2cm).toBe(1.0); // All within 2cm
    });

    it('should handle empty measurements array', () => {
      const metrics = calculateErrorMetrics([]);
      
      expect(metrics.mae).toBe(0);
      expect(metrics.rmse).toBe(0);
      expect(metrics.bias).toBe(0);
    });
  });

  describe('DEFAULT_CORRECTION_FACTORS', () => {
    it('should have all required correction factors', () => {
      expect(DEFAULT_CORRECTION_FACTORS).toHaveProperty('chest');
      expect(DEFAULT_CORRECTION_FACTORS).toHaveProperty('waist');
      expect(DEFAULT_CORRECTION_FACTORS).toHaveProperty('hips');
      expect(DEFAULT_CORRECTION_FACTORS).toHaveProperty('thigh');
      expect(DEFAULT_CORRECTION_FACTORS).toHaveProperty('calf');
      expect(DEFAULT_CORRECTION_FACTORS).toHaveProperty('neck');
      expect(DEFAULT_CORRECTION_FACTORS).toHaveProperty('wrist');
      expect(DEFAULT_CORRECTION_FACTORS).toHaveProperty('ankle');
    });

    it('should have reasonable default values', () => {
      expect(DEFAULT_CORRECTION_FACTORS.chest).toBe(1.00);
      expect(DEFAULT_CORRECTION_FACTORS.waist).toBe(1.02);
      expect(DEFAULT_CORRECTION_FACTORS.hips).toBe(1.01);
      expect(DEFAULT_CORRECTION_FACTORS.thigh).toBe(1.04);
      expect(DEFAULT_CORRECTION_FACTORS.calf).toBe(1.03);
    });
  });
});
