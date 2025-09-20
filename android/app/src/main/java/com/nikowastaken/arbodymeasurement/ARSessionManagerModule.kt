package com.nikowastaken.arbodymeasurement

import android.content.Context
import com.google.ar.core.*
import com.google.ar.core.exceptions.*
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.pose.PoseDetection
import com.google.mlkit.vision.pose.PoseLandmark
import com.google.mlkit.vision.pose.accurate.AccuratePoseDetectorOptions
import java.nio.FloatBuffer
import android.util.Log
import java.nio.ByteBuffer
import com.google.mlkit.vision.pose.PoseDetectorOptions

class ARSessionManagerModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    
    private var arSession: Session? = null
    private var depthEnabled: Boolean = false
    private var depthApiAvailable: Boolean = false
    private var poseDetector: com.google.mlkit.vision.pose.PoseDetector? = null
    
    override fun getName(): String {
        return "ARSessionManager"
    }
    
    @ReactMethod
    fun initialize(promise: Promise) {
        try {
            // Check ARCore availability
            val availability = ArCoreApk.getInstance().checkAvailability(reactApplicationContext)
            if (availability.isTransient) {
                promise.reject("AR_UNAVAILABLE", "ARCore is temporarily unavailable")
                return
            }
            
            if (availability.isUnsupported) {
                promise.reject("AR_UNSUPPORTED", "ARCore is not supported on this device")
                return
            }
            
            // Initialize ARCore session
            arSession = Session(reactApplicationContext)
            
            // Check depth API availability
            depthApiAvailable = arSession?.isDepthModeSupported(Config.DepthMode.AUTOMATIC) ?: false
            
            // Configure session
            val config = Config(arSession)
            if (depthApiAvailable) {
                config.depthMode = Config.DepthMode.AUTOMATIC
                depthEnabled = true
            }
            
            arSession?.configure(config)
            arSession?.resume()
            
            // Initialize pose detector
            poseDetector = PoseDetection.getClient(
                AccuratePoseDetectorOptions.Builder()
                    .setDetectorMode(AccuratePoseDetectorOptions.STREAM_MODE)
                    .build()
            )
            
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("INIT_ERROR", "Failed to initialize ARCore session", e)
        }
    }
    
    @ReactMethod
    fun startSession(promise: Promise) {
        try {
            val session = arSession ?: throw Exception("AR session not initialized")
            val config = Config(session)
            if (depthEnabled) {
                config.depthMode = Config.DepthMode.AUTOMATIC
            }
            session.configure(config)
            session.resume()
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("START_ERROR", "Failed to start AR session", e)
        }
    }
    
    @ReactMethod
    fun stopSession(promise: Promise) {
        try {
            arSession?.pause()
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("STOP_ERROR", "Failed to stop AR session", e)
        }
    }
    
    @ReactMethod
    fun captureFrame(promise: Promise) {
        try {
            val session = arSession ?: throw Exception("AR session not initialized")
            val frame = session.update()
            
            val frameData = extractFrameData(frame)
            promise.resolve(frameData)
        } catch (e: Exception) {
            promise.reject("CAPTURE_ERROR", "Failed to capture frame", e)
        }
    }
    
    @ReactMethod
    fun getDepthFrame(promise: Promise) {
        try {
            val session = arSession ?: throw Exception("AR session not initialized")
            val frame = session.update()
            
            if (!depthEnabled) {
                promise.reject("DEPTH_UNAVAILABLE", "Depth sensing not enabled")
                return
            }
            
            val depthImage = frame.acquireDepthImage16Bits()
            val depthData = extractDepthData(depthImage, frame)
            depthImage.close()
            
            promise.resolve(depthData)
        } catch (e: Exception) {
            promise.reject("DEPTH_ERROR", "Failed to get depth frame", e)
        }
    }
    
    @ReactMethod
    fun getCameraIntrinsics(promise: Promise) {
        try {
            val session = arSession ?: throw Exception("AR session not initialized")
            val frame = session.update()
            val camera = frame.camera
            
            val intrinsics = WritableNativeMap().apply {
                putDouble("fx", camera.imageIntrinsics.fx.toDouble())
                putDouble("fy", camera.imageIntrinsics.fy.toDouble())
                putDouble("cx", camera.imageIntrinsics.cx.toDouble())
                putDouble("cy", camera.imageIntrinsics.cy.toDouble())
                putInt("width", camera.imageIntrinsics.width)
                putInt("height", camera.imageIntrinsics.height)
            }
            
            promise.resolve(intrinsics)
        } catch (e: Exception) {
            promise.reject("INTRINSICS_ERROR", "Failed to get camera intrinsics", e)
        }
    }
    
    @ReactMethod
    fun isDepthSensingAvailable(promise: Promise) {
        try {
            val session = arSession ?: throw Exception("AR session not initialized")
            val available = session.isDepthModeSupported(Config.DepthMode.AUTOMATIC)
            promise.resolve(available)
        } catch (e: Exception) {
            promise.reject("DEPTH_CHECK_ERROR", "Failed to check depth availability", e)
        }
    }
    
    @ReactMethod
    fun isLiDARAvailable(promise: Promise) {
        // LiDAR is not available on Android devices
        promise.resolve(false)
    }
    
    @ReactMethod
    fun getDeviceCapabilities(promise: Promise) {
        try {
            val session = arSession ?: throw Exception("AR session not initialized")
            
            val capabilities = WritableNativeMap().apply {
                putBoolean("hasDepth", session.isDepthModeSupported(Config.DepthMode.AUTOMATIC))
                putBoolean("hasLiDAR", false) // Android doesn't have LiDAR
                putBoolean("hasBodyTracking", false) // ARCore doesn't have built-in body tracking
                putDouble("maxDepthRange", 5.0) // Typical ARCore depth range
            }
            
            promise.resolve(capabilities)
        } catch (e: Exception) {
            promise.reject("CAPABILITIES_ERROR", "Failed to get device capabilities", e)
        }
    }
    
    private fun extractFrameData(frame: Frame): WritableNativeMap {
        val frameData = WritableNativeMap()
        
        // Extract pose keypoints using ML Kit
        val keypoints = extractPoseKeypoints(frame)
        
        frameData.putArray("keypoints", keypoints)
        frameData.putDouble("confidence", 0.8) // Calculate actual confidence
        frameData.putDouble("timestamp", System.currentTimeMillis().toDouble())
        
        return frameData
    }
    
    private fun extractDepthData(depthImage: Image, frame: Frame): WritableNativeMap {
        val depthData = WritableNativeMap()
        
        // Convert depth image to array
        val depthBuffer = depthImage.planes[0].buffer
        val depthArray = FloatArray(depthImage.width * depthImage.height)
        depthBuffer.rewind()
        
        val depthShortArray = ShortArray(depthImage.width * depthImage.height)
        (depthBuffer as java.nio.ShortBuffer).get(depthShortArray)
        
        // Convert from millimeters to meters
        for (i in depthShortArray.indices) {
            depthArray[i] = depthShortArray[i] / 1000.0f
        }
        
        val intrinsics = WritableNativeMap().apply {
            putDouble("fx", frame.camera.imageIntrinsics.fx.toDouble())
            putDouble("fy", frame.camera.imageIntrinsics.fy.toDouble())
            putDouble("cx", frame.camera.imageIntrinsics.cx.toDouble())
            putDouble("cy", frame.camera.imageIntrinsics.cy.toDouble())
            putInt("width", frame.camera.imageIntrinsics.width)
            putInt("height", frame.camera.imageIntrinsics.height)
        }
        
        depthData.putArray("depthMap", Arguments.fromArray(depthArray))
        depthData.putInt("width", depthImage.width)
        depthData.putInt("height", depthImage.height)
        depthData.putDouble("timestamp", System.currentTimeMillis().toDouble())
        depthData.putMap("intrinsics", intrinsics)
        
        return depthData
    }
    
    private fun extractPoseKeypoints(frame: Frame): WritableNativeArray {
        val keypoints = WritableNativeArray()
        
        try {
            // Convert ARCore frame to InputImage for ML Kit
            val image = frame.acquireCameraImage()
            val inputImage = InputImage.fromMediaImage(image, frame.camera.imageIntrinsics.rotation)
            
            // Run ML Kit pose detection
            val poseDetector = PoseDetection.getClient(
                PoseDetectorOptions.Builder()
                    .setDetectorMode(PoseDetectorOptions.STREAM_MODE)
                    .build()
            )
            
            poseDetector.process(inputImage)
                .addOnSuccessListener { pose ->
                    // Convert 2D keypoints to 3D using depth data
                    val depthImage = frame.acquireDepthImage()
                    val depthMap = depthImage.planes[0].buffer
                    
                    // Extract keypoints for each body part
                    val bodyParts = listOf(
                        PoseLandmark.LEFT_SHOULDER,
                        PoseLandmark.RIGHT_SHOULDER,
                        PoseLandmark.LEFT_ELBOW,
                        PoseLandmark.RIGHT_ELBOW,
                        PoseLandmark.LEFT_WRIST,
                        PoseLandmark.RIGHT_WRIST,
                        PoseLandmark.LEFT_HIP,
                        PoseLandmark.RIGHT_HIP,
                        PoseLandmark.LEFT_KNEE,
                        PoseLandmark.RIGHT_KNEE,
                        PoseLandmark.LEFT_ANKLE,
                        PoseLandmark.RIGHT_ANKLE,
                        PoseLandmark.NOSE,
                        PoseLandmark.LEFT_EYE,
                        PoseLandmark.RIGHT_EYE,
                        PoseLandmark.LEFT_EAR,
                        PoseLandmark.RIGHT_EAR
                    )
                    
                    for (bodyPart in bodyParts) {
                        val landmark = pose.getPoseLandmark(bodyPart)
                        if (landmark != null && landmark.inFrameLikelihood > 0.5) {
                            // Convert 2D pixel coordinates to 3D world coordinates
                            val pixelX = landmark.position.x
                            val pixelY = landmark.position.y
                            
                            // Get depth at this pixel
                            val depth = getDepthAtPixel(depthMap, depthImage.width, depthImage.height, pixelX, pixelY)
                            
                            // Unproject to 3D world coordinates
                            val worldPoint = unprojectPixel(
                                pixelX, pixelY, depth,
                                frame.camera.imageIntrinsics
                            )
                            
                            val keypoint = WritableNativeMap().apply {
                                putString("name", bodyPart.name)
                                putDouble("x", worldPoint.x)
                                putDouble("y", worldPoint.y)
                                putDouble("z", worldPoint.z)
                                putDouble("confidence", landmark.inFrameLikelihood.toDouble())
                            }
                            
                            keypoints.pushMap(keypoint)
                        }
                    }
                    
                    // Release resources
                    image.close()
                    depthImage.close()
                }
                .addOnFailureListener { exception ->
                    Log.e("ARSessionManager", "Pose detection failed", exception)
                    // Release resources even on failure
                    image.close()
                }
                
        } catch (e: Exception) {
            Log.e("ARSessionManager", "Error extracting pose keypoints", e)
        }
        
        return keypoints
    }
    
    private fun getDepthAtPixel(depthBuffer: ByteBuffer, width: Int, height: Int, x: Float, y: Float): Float {
        val pixelX = x.toInt().coerceIn(0, width - 1)
        val pixelY = y.toInt().coerceIn(0, height - 1)
        
        val index = pixelY * width + pixelX
        return depthBuffer.getFloat(index * 4) // 4 bytes per float
    }
    
    private fun unprojectPixel(x: Float, y: Float, depth: Float, intrinsics: CameraIntrinsics): Point3D {
        val fx = intrinsics.fx
        val fy = intrinsics.fy
        val cx = intrinsics.cx
        val cy = intrinsics.cy
        
        val worldX = (x - cx) * depth / fx
        val worldY = (y - cy) * depth / fy
        val worldZ = depth.toDouble()
        
        return Point3D(worldX, worldY, worldZ)
    }
    
    data class Point3D(val x: Double, val y: Double, val z: Double)
}








