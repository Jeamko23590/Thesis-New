# Ground Truth Data Collection Protocol

This document outlines the step-by-step protocol for collecting ground-truth body measurements using traditional tape measures to validate and tune AR measurement accuracy.

## Overview

Ground truth data collection is essential for:
- Validating AR measurement accuracy
- Tuning correction factors
- Establishing confidence intervals
- Identifying systematic biases

## Equipment Required

### Measurement Tools
- **Flexible measuring tape**: 150cm (60 inches) minimum length
- **Rigid ruler**: 30cm (12 inches) for verification
- **Calibration weights**: For tape measure verification
- **Body measurement form**: Standardized data collection sheet

### Documentation Tools
- **Digital camera**: For reference photos (with consent)
- **Tablet/phone**: For data entry
- **Data collection app**: Custom app or spreadsheet

## Pre-Collection Setup

### 1. Environment Preparation
- **Lighting**: Well-lit, consistent lighting conditions
- **Space**: Minimum 2m x 2m clear area
- **Privacy**: Private, comfortable environment
- **Temperature**: Comfortable room temperature (20-24°C)

### 2. Equipment Calibration
- Verify tape measure accuracy against rigid ruler
- Check for tape stretching or damage
- Document calibration date and results

### 3. Participant Preparation
- **Clothing**: Tight-fitting, minimal clothing (sports bra, briefs, or similar)
- **Posture**: Natural standing position, feet shoulder-width apart
- **Instructions**: Clear guidance on measurement positions
- **Consent**: Written consent for data collection and photos

## Measurement Protocol

### Standard Measurement Positions

#### 1. Height
- **Position**: Barefoot, standing straight against wall
- **Method**: Measure from floor to top of head
- **Technique**: Use rigid ruler or height rod
- **Record**: To nearest 0.1cm

#### 2. Shoulder Width
- **Position**: Arms relaxed at sides
- **Method**: Measure between left and right acromion (shoulder bone)
- **Technique**: Use flexible tape across back
- **Record**: To nearest 0.1cm

#### 3. Chest/Bust Circumference
- **Position**: Arms raised, measure at nipple line
- **Method**: Horizontal circumference at fullest part
- **Technique**: Tape parallel to floor, snug but not tight
- **Record**: To nearest 0.1cm

#### 4. Waist Circumference
- **Position**: Natural standing position
- **Method**: Measure at narrowest point between ribs and hips
- **Technique**: If no clear narrowest point, measure at navel level
- **Record**: To nearest 0.1cm

#### 5. Hip Circumference
- **Position**: Feet together, standing straight
- **Method**: Measure at widest part of hips/buttocks
- **Technique**: Tape parallel to floor, around fullest part
- **Record**: To nearest 0.1cm

#### 6. Neck Circumference
- **Position**: Head in natural position
- **Method**: Measure just below Adam's apple
- **Technique**: Tape snug but not constricting
- **Record**: To nearest 0.1cm

#### 7. Arm Length
- **Position**: Arm extended horizontally, palm down
- **Method**: Measure from shoulder joint to wrist bone
- **Technique**: Use rigid ruler or flexible tape
- **Record**: To nearest 0.1cm

#### 8. Sleeve Length
- **Position**: Arm slightly bent at elbow
- **Method**: Measure from armpit to wrist bone
- **Technique**: Follow natural arm curve
- **Record**: To nearest 0.1cm

#### 9. Inseam
- **Position**: Standing with legs slightly apart
- **Method**: Measure from crotch to ankle bone
- **Technique**: Use flexible tape along inside of leg
- **Record**: To nearest 0.1cm

#### 10. Leg Length
- **Position**: Standing straight
- **Method**: Measure from waist (at hip bone) to ankle
- **Technique**: Use flexible tape along outside of leg
- **Record**: To nearest 0.1cm

#### 11. Thigh Circumference
- **Position**: Standing with weight evenly distributed
- **Method**: Measure at widest part of thigh
- **Technique**: Tape perpendicular to leg, parallel to floor
- **Record**: To nearest 0.1cm

#### 12. Calf Circumference
- **Position**: Standing with weight evenly distributed
- **Method**: Measure at widest part of calf
- **Technique**: Tape perpendicular to leg, parallel to floor
- **Record**: To nearest 0.1cm

#### 13. Wrist Circumference
- **Position**: Arm relaxed at side
- **Method**: Measure at narrowest part of wrist
- **Technique**: Tape snug but not tight
- **Record**: To nearest 0.1cm

#### 14. Ankle Circumference
- **Position**: Standing with weight evenly distributed
- **Method**: Measure at narrowest part of ankle
- **Technique**: Tape snug but not tight
- **Record**: To nearest 0.1cm

## Data Collection Form

### Participant Information
```
Subject ID: ___________
Date: ___________
Time: ___________
Measurer: ___________
Device Model: ___________
Notes: ___________
```

### Measurement Data
```
Measurement Name          | Value (cm) | Confidence | Notes
--------------------------|------------|------------|--------
Height                    |            |            |
Shoulder Width            |            |            |
Chest Circumference       |            |            |
Waist Circumference       |            |            |
Hip Circumference         |            |            |
Neck Circumference        |            |            |
Arm Length                |            |            |
Sleeve Length             |            |            |
Inseam                    |            |            |
Leg Length                |            |            |
Thigh Circumference       |            |            |
Calf Circumference        |            |            |
Wrist Circumference       |            |            |
Ankle Circumference       |            |            |
```

## Quality Control

### Measurement Validation
1. **Double-check**: Have second person verify critical measurements
2. **Consistency**: Use same technique for all participants
3. **Documentation**: Record any deviations or special circumstances
4. **Photos**: Take reference photos (with consent) for measurement verification

### Data Validation
1. **Range checks**: Verify measurements are within expected ranges
2. **Cross-validation**: Compare related measurements for consistency
3. **Outlier detection**: Flag measurements that seem unusual
4. **Completeness**: Ensure all required measurements are recorded

## Data Export Format

### CSV Format
```csv
subject_id,measurement_name,tape_cm,timestamp,device_model,notes
SUBJ001,height,175.2,2024-01-15T10:30:00Z,iPhone 14 Pro,Standard measurement
SUBJ001,shoulder_width,45.1,2024-01-15T10:31:00Z,iPhone 14 Pro,Standard measurement
...
```

### JSON Format
```json
{
  "subject_id": "SUBJ001",
  "timestamp": "2024-01-15T10:30:00Z",
  "device_model": "iPhone 14 Pro",
  "measurements": [
    {
      "name": "height",
      "value": 175.2,
      "unit": "cm",
      "confidence": 1.0,
      "notes": "Standard measurement"
    }
  ]
}
```

## Sample Size Requirements

### Minimum Requirements
- **Participants**: 50 minimum, 100+ recommended
- **Diversity**: Mix of body types, ages, genders
- **Measurements per subject**: All 14 measurements
- **Total measurements**: 700+ (50 × 14)

### Recommended Distribution
- **Age groups**: 18-25, 26-35, 36-45, 46-55, 56+
- **Body types**: Various BMI ranges
- **Gender**: Balanced representation
- **Height range**: 150-200cm (5'0" - 6'7")

## Validation Process

### 1. Data Collection
- Follow protocol exactly
- Document all measurements
- Record environmental conditions
- Note any special circumstances

### 2. Data Processing
- Import into validation system
- Calculate error metrics
- Identify systematic biases
- Generate validation report

### 3. Correction Factor Tuning
- Analyze error patterns
- Adjust correction factors
- Re-validate with test set
- Document final factors

### 4. Reporting
- Generate accuracy report
- Document methodology
- Provide recommendations
- Update correction factors

## Safety and Ethics

### Participant Safety
- Ensure comfortable environment
- Respect privacy and dignity
- Provide clear instructions
- Allow breaks as needed

### Data Privacy
- Obtain written consent
- Secure data storage
- Limit data retention
- Allow data deletion

### Ethical Considerations
- Transparent about data use
- Respect cultural sensitivities
- Ensure voluntary participation
- Provide results if requested

## Troubleshooting

### Common Issues
1. **Tape measure stretching**: Replace if damaged
2. **Inconsistent positioning**: Use reference photos
3. **Measurement errors**: Double-check critical measurements
4. **Data entry errors**: Use validation checks

### Quality Assurance
- Regular equipment checks
- Standardized training
- Inter-rater reliability testing
- Continuous improvement process

## Contact Information

For questions about this protocol or data collection process:
- **Technical Lead**: [Contact Information]
- **Data Manager**: [Contact Information]
- **Ethics Committee**: [Contact Information]

---

*This protocol should be followed exactly to ensure consistent, high-quality ground truth data for AR measurement validation.*
