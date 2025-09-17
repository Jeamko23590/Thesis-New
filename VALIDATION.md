# AR Body Measurement Validation Guide

This document describes how to collect ground truth data and compute error metrics to validate AR body measurement accuracy.

## Overview

Validation is essential for ensuring AR measurements meet tailoring-grade accuracy requirements. This process involves:

1. **Ground Truth Collection**: Traditional tape measure measurements
2. **AR Measurement Collection**: Using the AR app on the same subjects
3. **Error Analysis**: Computing statistical metrics
4. **Correction Factor Tuning**: Adjusting factors based on systematic biases

## Validation Metrics

### Primary Metrics

#### Mean Absolute Error (MAE)
```
MAE = (1/n) × Σ|AR_measurement - Ground_truth|
```
- **Target**: < 2.0 cm for major circumferences
- **Interpretation**: Average absolute difference between AR and ground truth

#### Root Mean Square Error (RMSE)
```
RMSE = √[(1/n) × Σ(AR_measurement - Ground_truth)²]
```
- **Target**: < 2.5 cm for major circumferences
- **Interpretation**: Penalizes larger errors more heavily

#### Bias (Mean Error)
```
Bias = (1/n) × Σ(AR_measurement - Ground_truth)
```
- **Target**: Close to 0 cm
- **Interpretation**: Systematic over/under-estimation

### Secondary Metrics

#### Percentage Within Tolerance
- **Within 1cm**: Percentage of measurements within 1cm of ground truth
- **Within 2cm**: Percentage of measurements within 2cm of ground truth
- **Within 5cm**: Percentage of measurements within 5cm of ground truth

#### Target Goals
- **Within 1cm**: > 60%
- **Within 2cm**: > 80%
- **Within 5cm**: > 95%

## Data Collection Protocol

### 1. Ground Truth Collection

Follow the detailed protocol in `scripts/collect_ground_truth.md`:

#### Equipment
- Flexible measuring tape (150cm minimum)
- Rigid ruler for verification
- Standardized data collection forms
- Digital camera (with consent)

#### Measurement Protocol
1. **Environment**: Well-lit, private, comfortable temperature
2. **Clothing**: Tight-fitting, minimal clothing
3. **Position**: Natural standing position
4. **Technique**: Consistent measurement methods
5. **Documentation**: Record all measurements to 0.1cm

#### Required Measurements
- Height, Shoulder Width, Chest, Waist, Hips
- Neck, Arm Length, Sleeve Length, Inseam, Leg Length
- Thigh, Calf, Wrist, Ankle circumferences

### 2. AR Measurement Collection

#### Device Requirements
- **iOS**: iPhone 12 Pro or newer (LiDAR preferred)
- **Android**: ARCore-compatible device with depth API
- **Minimum**: Device with ARKit/ARCore support

#### Collection Process
1. **Same Subject**: Measure same person within 24 hours
2. **Same Conditions**: Similar lighting and environment
3. **Multiple Scans**: Front, side, and optional 45° angles
4. **Quality Check**: Ensure high-confidence frames
5. **Documentation**: Record device model and conditions

### 3. Data Validation

#### Quality Checks
- **Range Validation**: Measurements within expected ranges
- **Consistency Checks**: Related measurements make sense
- **Outlier Detection**: Flag unusual measurements
- **Completeness**: All required measurements present

#### Data Format
```csv
subject_id,measurement_name,tape_cm,ar_cm,timestamp,device_model,notes
SUBJ001,height,175.2,175.8,2024-01-15T10:30:00Z,iPhone 14 Pro,Standard measurement
SUBJ001,chest,95.1,94.8,2024-01-15T10:31:00Z,iPhone 14 Pro,Standard measurement
```

## Error Analysis Process

### 1. Data Import and Cleaning

```typescript
// Example validation data processing
interface ValidationData {
  subjectId: string;
  measurementName: string;
  tapeCm: number;
  arCm: number;
  timestamp: string;
  deviceModel: string;
  notes?: string;
}

function processValidationData(data: ValidationData[]): ValidationResults {
  // Clean and validate data
  const cleanedData = data.filter(record => 
    record.tapeCm > 0 && record.arCm > 0 &&
    record.tapeCm < 300 && record.arCm < 300 // Reasonable ranges
  );
  
  return calculateErrorMetrics(cleanedData);
}
```

### 2. Error Metric Calculation

```typescript
function calculateErrorMetrics(data: ValidationData[]): ErrorMetrics {
  const errors = data.map(d => d.arCm - d.tapeCm);
  const absoluteErrors = errors.map(e => Math.abs(e));
  
  const mae = absoluteErrors.reduce((sum, e) => sum + e, 0) / absoluteErrors.length;
  const rmse = Math.sqrt(errors.reduce((sum, e) => sum + e * e, 0) / errors.length);
  const bias = errors.reduce((sum, e) => sum + e, 0) / errors.length;
  
  const within1cm = absoluteErrors.filter(e => e <= 1.0).length / absoluteErrors.length;
  const within2cm = absoluteErrors.filter(e => e <= 2.0).length / absoluteErrors.length;
  const within5cm = absoluteErrors.filter(e => e <= 5.0).length / absoluteErrors.length;
  
  return { mae, rmse, bias, within1cm, within2cm, within5cm };
}
```

### 3. Per-Measurement Analysis

```typescript
function analyzeByMeasurement(data: ValidationData[]): MeasurementAnalysis {
  const measurements = ['height', 'chest', 'waist', 'hips', 'thigh', 'calf'];
  const results: Record<string, ErrorMetrics> = {};
  
  measurements.forEach(measurement => {
    const measurementData = data.filter(d => d.measurementName === measurement);
    results[measurement] = calculateErrorMetrics(measurementData);
  });
  
  return results;
}
```

## Correction Factor Tuning

### 1. Identify Systematic Bias

```typescript
function identifyBias(measurementData: ValidationData[]): BiasAnalysis {
  const measurements = groupBy(data, 'measurementName');
  const biasResults: Record<string, number> = {};
  
  Object.keys(measurements).forEach(measurement => {
    const errors = measurements[measurement].map(d => d.arCm - d.tapeCm);
    const bias = errors.reduce((sum, e) => sum + e, 0) / errors.length;
    biasResults[measurement] = bias;
  });
  
  return biasResults;
}
```

### 2. Adjust Correction Factors

```typescript
function adjustCorrectionFactors(
  currentFactors: CorrectionFactors,
  biasAnalysis: BiasAnalysis
): CorrectionFactors {
  const adjustedFactors = { ...currentFactors };
  
  // If AR measurement is consistently too large, decrease factor
  // If AR measurement is consistently too small, increase factor
  
  Object.keys(biasAnalysis).forEach(measurement => {
    const bias = biasAnalysis[measurement];
    const currentFactor = adjustedFactors[measurement as keyof CorrectionFactors];
    
    if (bias > 0.5) { // AR measurement too large
      adjustedFactors[measurement as keyof CorrectionFactors] = currentFactor * 0.99;
    } else if (bias < -0.5) { // AR measurement too small
      adjustedFactors[measurement as keyof CorrectionFactors] = currentFactor * 1.01;
    }
  });
  
  return adjustedFactors;
}
```

### 3. Validation Testing

```typescript
function validateCorrectionFactors(
  testData: ValidationData[],
  factors: CorrectionFactors
): ValidationResults {
  // Apply correction factors to AR measurements
  const correctedData = testData.map(record => ({
    ...record,
    arCm: record.arCm * factors[record.measurementName as keyof CorrectionFactors]
  }));
  
  return calculateErrorMetrics(correctedData);
}
```

## Validation Report Template

### Executive Summary
```
AR Body Measurement Validation Report
Date: [Date]
Device: [Device Model]
Sample Size: [Number of subjects]

Overall Accuracy:
- MAE: [X.XX] cm (Target: < 2.0 cm)
- RMSE: [X.XX] cm (Target: < 2.5 cm)
- Bias: [X.XX] cm (Target: ~0 cm)
- Within 2cm: [XX]% (Target: > 80%)
```

### Per-Measurement Results
```
Measurement        | MAE (cm) | RMSE (cm) | Bias (cm) | Within 2cm
-------------------|----------|-----------|-----------|------------
Height             | [X.XX]   | [X.XX]    | [X.XX]    | [XX]%
Chest              | [X.XX]   | [X.XX]    | [X.XX]    | [XX]%
Waist              | [X.XX]   | [X.XX]    | [X.XX]    | [XX]%
Hips               | [X.XX]   | [X.XX]    | [X.XX]    | [XX]%
Thigh              | [X.XX]   | [X.XX]    | [X.XX]    | [XX]%
Calf               | [X.XX]   | [X.XX]    | [X.XX]    | [XX]%
```

### Recommendations
1. **Correction Factor Updates**: [Specific recommendations]
2. **Device Requirements**: [Minimum device specifications]
3. **Usage Guidelines**: [Best practices for users]
4. **Limitations**: [Known limitations and constraints]

## Implementation in App

### Validation Mode

```typescript
// Enable validation mode in the app
interface ValidationConfig {
  enabled: boolean;
  groundTruthData?: ValidationData[];
  correctionFactors: CorrectionFactors;
  targetAccuracy: {
    mae: number;
    within2cm: number;
  };
}

function enableValidationMode(config: ValidationConfig): void {
  // Enable validation UI
  // Allow ground truth input
  // Show error metrics
  // Provide correction factor adjustment
}
```

### Real-time Validation

```typescript
function validateMeasurement(
  arMeasurement: number,
  groundTruth: number,
  measurementName: string
): ValidationResult {
  const error = Math.abs(arMeasurement - groundTruth);
  const percentError = (error / groundTruth) * 100;
  
  return {
    error,
    percentError,
    withinTolerance: error <= 2.0,
    measurementName,
    timestamp: new Date().toISOString()
  };
}
```

## Best Practices

### Data Collection
1. **Consistency**: Use same measurement techniques
2. **Quality**: Ensure high-quality ground truth data
3. **Documentation**: Record all conditions and notes
4. **Validation**: Double-check critical measurements

### Analysis
1. **Sample Size**: Minimum 50 subjects, 100+ recommended
2. **Diversity**: Include various body types and ages
3. **Statistical Significance**: Use appropriate statistical tests
4. **Outlier Handling**: Document and justify outlier removal

### Reporting
1. **Transparency**: Report all methods and limitations
2. **Reproducibility**: Provide detailed protocols
3. **Context**: Explain device and environmental factors
4. **Recommendations**: Provide actionable insights

## Troubleshooting

### Common Issues
1. **High MAE**: Check device capabilities and measurement technique
2. **Systematic Bias**: Adjust correction factors
3. **Low Within-Tolerance**: Improve AR measurement quality
4. **Inconsistent Results**: Standardize measurement protocol

### Quality Assurance
1. **Regular Validation**: Periodic accuracy checks
2. **Continuous Improvement**: Iterative factor tuning
3. **Documentation**: Maintain validation records
4. **Training**: Ensure consistent measurement techniques

---

*This validation guide should be followed to ensure AR measurements meet tailoring-grade accuracy requirements.*
