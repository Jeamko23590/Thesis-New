# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# ARCore specific rules
-keep class com.google.ar.core.** { *; }
-keep class com.google.ar.core.exceptions.** { *; }
-keep class com.google.ar.core.ArCoreApk$Availability { *; }
-keep class com.google.ar.core.Session { *; }
-keep class com.google.ar.core.Frame { *; }
-keep class com.google.ar.core.Camera { *; }
-keep class com.google.ar.core.Config { *; }
-keep class com.google.ar.core.TrackingState { *; }
-keep class com.google.ar.core.Pose { *; }
-keep class com.google.ar.core.Point { *; }
-keep class com.google.ar.core.PointCloud { *; }
-keep class com.google.ar.core.Plane { *; }
-keep class com.google.ar.core.Anchor { *; }
-keep class com.google.ar.core.LightEstimate { *; }
-keep class com.google.ar.core.HitResult { *; }
-keep class com.google.ar.core.Trackable { *; }
-keep class com.google.ar.core.TrackableBase { *; }
-keep class com.google.ar.core.InstantPlacementPoint { *; }
-keep class com.google.ar.core.DepthPoint { *; }
-keep class com.google.ar.core.DepthImage { *; }
-keep class com.google.ar.core.SegmentationMask { *; }
-keep class com.google.ar.core.ImageMetadata { *; }
-keep class com.google.ar.core.ImageMetadata$Value { *; }
-keep class com.google.ar.core.ImageMetadata$Type { *; }

# ML Kit Pose Detection rules
-keep class com.google.mlkit.vision.pose.** { *; }
-keep class com.google.mlkit.vision.common.** { *; }
-keep class com.google.mlkit.vision.pose.Pose { *; }
-keep class com.google.mlkit.vision.pose.PoseLandmark { *; }
-keep class com.google.mlkit.vision.pose.PoseDetector { *; }
-keep class com.google.mlkit.vision.pose.PoseDetectorOptions { *; }
-keep class com.google.mlkit.vision.pose.accurate.** { *; }

# React Native rules
-keep class com.facebook.react.** { *; }
-keep class com.facebook.jni.** { *; }
-keep class com.facebook.soloader.** { *; }

# Keep native methods
-keepclasseswithmembernames class * {
    native <methods>;
}

# Keep our custom ARSessionManager module
-keep class com.nikowastaken.arbodymeasurement.ARSessionManagerModule { *; }
-keep class com.nikowastaken.arbodymeasurement.ARSessionManagerPackage { *; }

# Additional ARCore compatibility rules
-keep class com.google.ar.core.examples.java.common.** { *; }
-dontwarn com.google.ar.core.**
-dontwarn com.google.mlkit.**

# Keep all native methods and JNI classes
-keepclasseswithmembernames class * {
    native <methods>;
}

# Keep all classes with @ReactMethod annotation
-keep @com.facebook.react.bridge.ReactMethod class * { *; }