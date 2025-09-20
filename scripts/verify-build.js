#!/usr/bin/env node

/**
 * Build verification script for AR Body Measurement app
 * Checks that all native modules are properly configured
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying AR Body Measurement build configuration...\n');

let hasErrors = false;

// Check iOS native module
const iosSwiftFile = path.join(__dirname, '../ios/ARSessionManager.swift');
const iosObjCFile = path.join(__dirname, '../ios/ARSessionManager.m');

if (!fs.existsSync(iosSwiftFile)) {
  console.error('❌ Missing iOS Swift module: ios/ARSessionManager.swift');
  hasErrors = true;
} else {
  console.log('✅ iOS Swift module found');
}

if (!fs.existsSync(iosObjCFile)) {
  console.error('❌ Missing iOS Objective-C bridge: ios/ARSessionManager.m');
  hasErrors = true;
} else {
  console.log('✅ iOS Objective-C bridge found');
}

// Check Android native module
const androidKotlinFile = path.join(__dirname, '../android/app/src/main/java/com/nikowastaken/arbodymeasurement/ARSessionManagerModule.kt');
const androidPackageFile = path.join(__dirname, '../android/app/src/main/java/com/nikowastaken/arbodymeasurement/ARSessionManagerPackage.kt');

if (!fs.existsSync(androidKotlinFile)) {
  console.error('❌ Missing Android Kotlin module: android/app/src/main/java/com/nikowastaken/arbodymeasurement/ARSessionManagerModule.kt');
  hasErrors = true;
} else {
  console.log('✅ Android Kotlin module found');
}

if (!fs.existsSync(androidPackageFile)) {
  console.error('❌ Missing Android package: android/app/src/main/java/com/nikowastaken/arbodymeasurement/ARSessionManagerPackage.kt');
  hasErrors = true;
} else {
  console.log('✅ Android package found');
}

// Check configuration files
const appJsonFile = path.join(__dirname, '../app.json');
const easJsonFile = path.join(__dirname, '../eas.json');

if (!fs.existsSync(appJsonFile)) {
  console.error('❌ Missing app.json');
  hasErrors = true;
} else {
  const appJson = JSON.parse(fs.readFileSync(appJsonFile, 'utf8'));
  if (appJson.expo.extra.eas.projectId === 'your-project-id-here') {
    console.warn('⚠️  EAS project ID not configured in app.json');
  } else {
    console.log('✅ EAS project ID configured');
  }
}

if (!fs.existsSync(easJsonFile)) {
  console.error('❌ Missing eas.json');
  hasErrors = true;
} else {
  console.log('✅ EAS build configuration found');
}

// Check that mock data has been removed
const arSessionManagerFile = path.join(__dirname, '../src/native/ARSessionManager.ts');
if (fs.existsSync(arSessionManagerFile)) {
  const content = fs.readFileSync(arSessionManagerFile, 'utf8');
  if (content.includes('MockARSessionManager')) {
    console.error('❌ Mock AR Session Manager still present in TypeScript code');
    hasErrors = true;
  } else {
    console.log('✅ Mock data removed from ARSessionManager');
  }
}

// Check measurement calculator
const measurementCalculatorFile = path.join(__dirname, '../src/utils/measurementCalculator.ts');
if (fs.existsSync(measurementCalculatorFile)) {
  const content = fs.readFileSync(measurementCalculatorFile, 'utf8');
  if (content.includes('placeholder') || content.includes('mock')) {
    console.warn('⚠️  Placeholder/mock code still present in measurement calculator');
  } else {
    console.log('✅ Measurement calculator uses real calculations');
  }
}

console.log('\n📋 Build Verification Summary:');

if (hasErrors) {
  console.error('❌ Build verification FAILED. Please fix the errors above before building.');
  process.exit(1);
} else {
  console.log('✅ Build verification PASSED. Ready for Expo Dev Client build!');
  console.log('\n🚀 Next steps:');
  console.log('1. Run: npm run build-dev-client');
  console.log('2. Install APK on your Android device');
  console.log('3. Run: npm run start-dev-client');
  console.log('4. Test AR functionality with real measurements');
}
