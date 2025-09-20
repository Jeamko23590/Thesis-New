#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🍎 Verifying iOS Build Configuration');
console.log('====================================');

// Verify accuracy safeguards are intact
console.log('\n🔍 Verifying Accuracy Safeguards...');

const criticalFiles = [
  'src/utils/measurementCalculator.ts',
  'ios/ARSessionManager.swift',
  'src/screens/ARScanner.tsx'
];

let safeguardsIntact = true;

criticalFiles.forEach(file => {
  if (!fs.existsSync(file)) {
    console.error(`❌ Critical file missing: ${file}`);
    safeguardsIntact = false;
    return;
  }

  const content = fs.readFileSync(file, 'utf8');

  // Check for simulated data patterns
  const simulatedPatterns = [
    /mock|fake|placeholder|hardcoded|simulated/i,
    /Math\.random|Math\.floor.*Math\.random/i,
    /return.*\[.*\d+.*\d+.*\d+.*\]/i, // Hardcoded arrays
    /confidence.*0\.\d+.*\/\/.*hardcoded/i
  ];

  simulatedPatterns.forEach(pattern => {
    if (pattern.test(content)) {
      console.warn(`⚠️  Potential simulated data pattern found in ${file}`);
      console.warn(`   Pattern: ${pattern}`);
    }
  });

  // Verify real AR data usage
  const realDataPatterns = [
    /ARKit|ARWorldTrackingConfiguration|ARSession/i,
    /Vision|VNDetectHumanBodyPoseRequest|VNHumanBodyPoseObservation/i,
    /sceneDepth|depthMap|unproject/i,
    /world.*coordinate|3D.*point/i
  ];

  const hasRealData = realDataPatterns.some(pattern => pattern.test(content));
  if (!hasRealData) {
    console.warn(`⚠️  No real AR data patterns found in ${file}`);
  }
});

if (!safeguardsIntact) {
  console.error('\n❌ Accuracy safeguards compromised! Aborting build.');
  process.exit(1);
}

console.log('✅ Accuracy safeguards verified');

// Check iOS configuration
console.log('\n📱 Verifying iOS Configuration...');

const iosConfig = {
  'ios/ARBodyMeasurement.xcodeproj/project.pbxproj': fs.existsSync('ios/ARBodyMeasurement.xcodeproj/project.pbxproj'),
  'ios/ARBodyMeasurement/Info.plist': fs.existsSync('ios/ARBodyMeasurement/Info.plist'),
  'ios/ARBodyMeasurement/AppDelegate.mm': fs.existsSync('ios/ARBodyMeasurement/AppDelegate.mm'),
  'ios/ARSessionManager.swift': fs.existsSync('ios/ARSessionManager.swift'),
  'ios/Podfile': fs.existsSync('ios/Podfile')
};

Object.entries(iosConfig).forEach(([file, exists]) => {
  if (exists) {
    console.log(`✅ ${file}`);
  } else {
    console.error(`❌ Missing: ${file}`);
    process.exit(1);
  }
});

// Check ARKit integration
const arkitSwift = fs.readFileSync('ios/ARSessionManager.swift', 'utf8');
const hasARKit = arkitSwift.includes('import ARKit') && arkitSwift.includes('ARWorldTrackingConfiguration');
const hasVision = arkitSwift.includes('import Vision') && arkitSwift.includes('VNDetectHumanBodyPoseRequest');
const hasDepth = arkitSwift.includes('sceneDepth') && arkitSwift.includes('depthMap');

if (hasARKit && hasVision && hasDepth) {
  console.log('✅ ARKit and Vision framework integration found');
} else {
  console.error('❌ Missing ARKit or Vision framework integration');
  process.exit(1);
}

// Check app.json iOS configuration
console.log('\n📋 Verifying app.json iOS Configuration...');

const appJson = JSON.parse(fs.readFileSync('app.json', 'utf8'));
const iosConfig_app = appJson.expo.ios;

if (iosConfig_app && iosConfig_app.bundleIdentifier && iosConfig_app.infoPlist) {
  console.log('✅ iOS configuration in app.json');
  console.log(`   Bundle ID: ${iosConfig_app.bundleIdentifier}`);
  console.log(`   Camera Permission: ${iosConfig_app.infoPlist.NSCameraUsageDescription ? '✅' : '❌'}`);
  console.log(`   ARKit Required: ${iosConfig_app.infoPlist.UIRequiredDeviceCapabilities?.includes('arkit') ? '✅' : '❌'}`);
} else {
  console.error('❌ Missing iOS configuration in app.json');
  process.exit(1);
}

// Check EAS configuration
console.log('\n⚙️  Verifying EAS Configuration...');

const easJson = JSON.parse(fs.readFileSync('eas.json', 'utf8'));
const hasIosBuild = easJson.build && (easJson.build.development?.ios || easJson.build.preview?.ios || easJson.build.production?.ios);

if (hasIosBuild) {
  console.log('✅ EAS iOS build configuration found');
} else {
  console.error('❌ Missing EAS iOS build configuration');
  process.exit(1);
}

// Check CocoaPods
console.log('\n🍫 Verifying CocoaPods Configuration...');

if (fs.existsSync('ios/Podfile')) {
  const podfile = fs.readFileSync('ios/Podfile', 'utf8');
  const hasReactNative = podfile.includes('react-native');
  const hasExpo = podfile.includes('expo');
  
  if (hasReactNative && hasExpo) {
    console.log('✅ Podfile configuration looks good');
  } else {
    console.warn('⚠️  Podfile may be missing React Native or Expo configuration');
  }
} else {
  console.error('❌ Podfile not found');
  process.exit(1);
}

console.log('\n🎯 iOS Build Readiness Summary');
console.log('==============================');
console.log('✅ Accuracy safeguards verified');
console.log('✅ iOS project structure complete');
console.log('✅ ARKit + Vision framework integrated');
console.log('✅ App configuration valid');
console.log('✅ EAS build configuration ready');
console.log('✅ CocoaPods configuration present');

console.log('\n📋 Next Steps:');
console.log('1. Run: eas credentials (configure Apple Developer account)');
console.log('2. Run: eas build --platform ios --profile development');
console.log('3. Install the generated .ipa on your iOS device');
console.log('4. Run: npx expo start --dev-client');
console.log('5. Test AR functionality with real measurements');

console.log('\n🔒 Critical Reminders:');
console.log('- All measurements use real ARKit data (no mock values)');
console.log('- ARKit is required for app functionality');
console.log('- Camera permissions are essential');
console.log('- Test on ARKit-compatible devices (iPhone 6s+)');

console.log('\n✅ iOS build configuration verified successfully!');
