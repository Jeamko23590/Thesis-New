# AR Body Measurement App

A production-grade React Native + TypeScript application for accurate, real-world body measurement using AR depth sensors and pose estimation. This app combines 2D pose keypoints with real depth data from ARKit (iOS) and ARCore (Android) to provide tailoring-grade body measurements.

## ⚠️ Important Notice

**This app requires real depth sensor data from device hardware (ARKit/ARCore/LiDAR). It does NOT use simulated or synthetic depth data anywhere in the measurement pipeline.**

## Features

- **Real Depth Integration**: Uses ARKit Depth API, ARCore Depth API, and LiDAR when available
- **Multi-Angle Scanning**: Front, side, and optional 45° angle captures
- **14 Body Measurements**: Height, circumferences, and lengths for complete body profiling
- **Pose Estimation**: TensorFlow.js integration for 2D keypoint detection
- **3D Reconstruction**: Unprojects 2D keypoints to 3D world coordinates using depth data
- **Validation System**: Ground truth comparison and correction factor tuning
- **Export Capabilities**: CSV and JSON export with validation data
- **EAS Build Compatible**: Ready for Expo Application Services custom builds

## Measurements Provided

### Direct Measurements (no correction factors)
- **Height**: Head to soles
- **Shoulder Width**: Left to right acromion
- **Arm Length**: Shoulder to wrist
- **Sleeve Length**: Armpit to wrist
- **Inseam**: Crotch to ankle
- **Leg Length**: Waist to ankle

### Circumference Measurements (with correction factors)
- **Chest/Bust**: Depth-aware circumference
- **Waist**: Narrowest torso region
- **Hips**: Widest hip region
- **Thigh**: Mid-thigh circumference
- **Calf**: Mid-calf circumference
- **Neck**: Base of neck
- **Wrist**: Narrowest wrist point
- **Ankle**: Narrowest ankle point

## Device Requirements

### iOS
- **Minimum**: iPhone 6s or newer (ARKit support)
- **Recommended**: iPhone 12 Pro or newer (LiDAR support)
- **iOS Version**: 12.0 or newer
- **Depth Support**: ARKit Depth API (iOS 13+) or LiDAR (iPhone 12 Pro+)

### Android
- **Minimum**: Android 7.0 (API level 24) with ARCore support
- **Recommended**: Android 8.0+ (API level 26+) with depth API support
- **ARCore**: Version 1.35.0 or newer
- **Depth Support**: ARCore Depth API (Android 8.0+)

## Installation

### Prerequisites
- Node.js 16+ and npm/yarn
- Expo CLI: `npm install -g @expo/cli`
- EAS CLI: `npm install -g eas-cli`
- iOS: Xcode 14+ (for iOS builds)
- Android: Android Studio with SDK 33+ (for Android builds)

### Setup
```bash
# Clone the repository
git clone <repository-url>
cd ar-body-measurement

# Install dependencies
npm install

# Install iOS dependencies (if on macOS)
cd ios && pod install && cd ..

# Start development server
npm start
```

## Building for Production

### EAS Build Setup
```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure project (replace with your actual project ID)
eas project:init

# Build for iOS
eas build -p ios --profile production

# Build for Android
eas build -p android --profile production
```

### Local Development Build
```bash
# For iOS (requires macOS + Xcode)
npx expo run:ios --device

# For Android (requires Android Studio)
npx expo run:android --device
```

**Important**: AR features require physical devices with ARKit/ARCore support. Simulators will not work.

## EAS Build Configuration

### Build Commands

```bash
# Development build
eas build -p ios --profile development
eas build -p android --profile development

# Preview build
eas build -p ios --profile preview
eas build -p android --profile preview

# Production build
eas build -p ios --profile production
eas build -p android --profile production
```

### Build Profiles

The `eas.json` file includes three build profiles:

- **development**: Development client with debugging enabled
- **preview**: Internal testing build
- **production**: App store ready build

### Native Module Configuration

The app uses native AR modules that require custom builds:

- **iOS**: ARKit integration for depth sensing and pose detection
- **Android**: ARCore integration for depth sensing and pose detection

## Usage

### 1. Initial Setup
1. Launch the app and grant camera and location permissions
2. Wait for TensorFlow.js initialization
3. Verify AR session initialization

### 2. Body Scanning Process

#### Front Scan
1. Position subject facing camera
2. Ensure feet are at marked positions
3. Arms slightly away from sides (10-20cm)
4. Capture for 3-8 seconds while subject remains still

#### Side Scan
1. Subject turns 90° or operator moves to side
2. Maintain same pose and position
3. Capture for 3-8 seconds

#### Optional Additional Scans
- **45° Left/Right**: For improved accuracy
- **360° Orbit**: For maximum precision

### 3. Measurement Processing
1. App automatically selects best frames based on confidence
2. Fuses 3D point clouds from different angles
3. Calculates all 14 body measurements
4. Applies correction factors for circumferences

### 4. Results and Export
1. Review measurement results with confidence scores
2. Export to CSV or JSON format
3. Use validation mode to compare with ground truth

## Accuracy and Validation

### Target Accuracy Goals
- **MAE**: < 2.0 cm for major circumferences
- **Within 2cm**: > 80% of measurements
- **Within 1cm**: > 60% of measurements

### Validation Process
1. **Ground Truth Collection**: Traditional tape measure measurements
2. **AR Measurement Collection**: Using the app on same subjects
3. **Error Analysis**: Computing MAE, RMSE, bias, and tolerance metrics
4. **Correction Factor Tuning**: Adjusting factors based on systematic biases

### Correction Factor Tuning
The app includes correction factors for different body regions to improve accuracy:

```json
{
  "chest": 1.00,
  "waist": 1.02,
  "hips": 1.01,
  "thigh": 1.04,
  "calf": 1.03,
  "neck": 1.00,
  "wrist": 1.00,
  "ankle": 1.00
}
```

**To tune correction factors:**
1. Collect ground truth measurements using traditional tape measures
2. Run AR measurements on the same subjects
3. Calculate error metrics (MAE, RMSE, bias)
4. Adjust correction factors based on systematic biases
5. Re-validate with independent test set

See `VALIDATION.md` for detailed validation protocol.

### Correction Factors

Default correction factors are provided in `correction_factors.json`:

```json
{
  "chest": 1.00,
  "waist": 1.02,
  "hips": 1.01,
  "thigh": 1.04,
  "calf": 1.03,
  "neck": 1.00,
  "wrist": 1.00,
  "ankle": 1.00
}
```

**Important**: These factors MUST be tuned with ground-truth dataset for tailoring-grade accuracy.

## Technical Architecture

### Core Components

#### AR Session Manager (`src/native/ARSessionManager.ts`)
- Unified interface for iOS and Android AR functionality
- Depth map access and camera intrinsics extraction
- Pose estimation integration
- Real-time frame capture

#### Measurement Engine (`src/utils/measurement.ts`)
- 3D point unprojection using camera intrinsics
- Ellipse circumference calculation (Ramanujan approximation)
- Correction factor application
- Measurement validation and smoothing

#### Export System (`src/utils/export.ts`)
- CSV and JSON export functionality
- Validation data integration
- Measurement report generation

### Native Implementation

#### iOS (`src/native/ios/`)
- ARKit session management
- LiDAR and Depth API integration
- Vision framework pose detection
- Camera intrinsics extraction

#### Android (`src/native/android/`)
- ARCore session management
- Depth API integration
- ML Kit pose detection
- Camera intrinsics extraction

## Testing

### Unit Tests
```bash
npm test
```

### Validation Testing
1. Follow the protocol in `scripts/collect_ground_truth.md`
2. Collect ground truth measurements
3. Run AR measurements on same subjects
4. Compare results and tune correction factors

### Device Testing
- Test on physical devices (AR features don't work in simulators)
- Verify depth sensor availability
- Test pose detection accuracy
- Validate measurement precision

## Privacy and Data Handling

### Data Collection
- **Ephemeral Processing**: Frames processed in real-time, not stored
- **Explicit Consent**: User consent required for image saving
- **Secure Export**: Measurement data encrypted during export
- **Local Processing**: All measurements computed on-device

### Data Storage
- **Minimal Storage**: Only final measurements stored locally
- **No Cloud Upload**: All processing happens on-device
- **User Control**: Users can delete all data at any time

## Limitations and Considerations

### Device Limitations
- **Depth Quality**: Varies by device and lighting conditions
- **Pose Detection**: Accuracy depends on clothing and positioning
- **Battery Usage**: AR processing is computationally intensive
- **Thermal Management**: Extended use may cause device heating

### Measurement Limitations
- **Clothing**: Tight-fitting clothing recommended for accuracy
- **Posture**: Consistent positioning required
- **Lighting**: Good lighting improves pose detection
- **Movement**: Subject must remain still during scanning

### Accuracy Considerations
- **Device Sensors**: LiDAR provides best depth data
- **Correction Factors**: Must be tuned for target population
- **Validation**: Regular validation against ground truth recommended
- **User Training**: Proper scanning technique improves results

## Contributing

### Development Setup
1. Fork the repository
2. Create a feature branch
3. Follow TypeScript and React Native best practices
4. Add tests for new functionality
5. Submit a pull request

### Code Style
- TypeScript strict mode enabled
- ESLint configuration provided
- Prettier formatting
- Comprehensive error handling

## License

[Add your license information here]

## Support

For technical support or questions:
- **Documentation**: Check this README and validation guide
- **Issues**: Report bugs via GitHub issues
- **Contact**: [Add contact information]

## Acknowledgments

- **TensorFlow.js**: For pose detection capabilities
- **ARKit/ARCore**: For depth sensing and AR functionality
- **Expo**: For React Native development platform
- **Community**: For open-source contributions and feedback

---

**Disclaimer**: This app provides measurements derived from AR depth sensors and pose estimation. For tailoring-grade accuracy, validation against ground-truth measurements and correction factor tuning is essential. Results may vary based on device capabilities, environmental conditions, and user compliance with scanning procedures.
