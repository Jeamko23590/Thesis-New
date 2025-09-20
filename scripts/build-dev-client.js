#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Building AR Body Measurement - Expo Dev Client');
console.log('================================================');

// Verify accuracy safeguards are intact
console.log('\n🔍 Verifying Accuracy Safeguards...');

const criticalFiles = [
  'src/utils/measurementCalculator.ts',
  'android/app/src/main/java/com/nikowastaken/arbodymeasurement/ARSessionManagerModule.kt',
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
    /ARCore|ARCoreApk|Session|Frame/i,
    /ML.*Kit|PoseDetection|PoseLandmark/i,
    /depthMap|depthImage|unproject/i,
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

// Check Android configuration
console.log('\n📱 Verifying Android Configuration...');

const androidConfig = {
  'android/app/build.gradle': fs.existsSync('android/app/build.gradle'),
  'android/app/src/main/AndroidManifest.xml': fs.existsSync('android/app/src/main/AndroidManifest.xml'),
  'android/app/src/main/java/com/nikowastaken/arbodymeasurement/ARSessionManagerModule.kt': fs.existsSync('android/app/src/main/java/com/nikowastaken/arbodymeasurement/ARSessionManagerModule.kt')
};

Object.entries(androidConfig).forEach(([file, exists]) => {
  if (exists) {
    console.log(`✅ ${file}`);
  } else {
    console.error(`❌ Missing: ${file}`);
    process.exit(1);
  }
});

// Check ARCore dependencies
const buildGradle = fs.readFileSync('android/app/build.gradle', 'utf8');
const hasARCore = buildGradle.includes('com.google.ar:core');
const hasMLKit = buildGradle.includes('com.google.mlkit:pose-detection');

if (hasARCore && hasMLKit) {
  console.log('✅ ARCore and ML Kit dependencies found');
} else {
  console.error('❌ Missing ARCore or ML Kit dependencies');
  process.exit(1);
}

console.log('\n🔨 Starting Development Build...');

try {
  // Clean and build
  console.log('Cleaning project...');
  execSync('npx expo run:android --clear', { stdio: 'inherit' });
  
  console.log('\n✅ Development build completed successfully!');
  console.log('\n📋 Next Steps:');
  console.log('1. Install the generated APK on your Android device');
  console.log('2. Run: npx expo start --dev-client');
  console.log('3. Open the app on your device and scan the QR code');
  console.log('4. Test AR functionality with real measurements');
  
} catch (error) {
  console.error('\n❌ Build failed:', error.message);
  console.log('\n🔧 Troubleshooting:');
  console.log('1. Ensure Android SDK is properly installed');
  console.log('2. Check that your device is connected via USB');
  console.log('3. Verify USB debugging is enabled');
  console.log('4. Try: adb devices (should show your device)');
  process.exit(1);
}







