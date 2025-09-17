import ARKit
import React
import Vision

@objc(ARSessionManager)
class ARSessionManager: NSObject {
  private var arSession: ARSession?
  private var depthEnabled: Bool = false
  private var lidarAvailable: Bool = false
  private var poseRequest: VNDetectHumanBodyPoseRequest?
  
  @objc
  func initialize(_ resolve: @escaping RCTPromiseResolveBlock, 
                  rejecter reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      // Check ARKit availability
      guard ARWorldTrackingConfiguration.isSupported else {
        reject("AR_UNSUPPORTED", "ARKit is not supported on this device", nil)
        return
      }
      
      // Initialize ARKit session
      self.arSession = ARSession()
      
      // Check for LiDAR availability
      if ARWorldTrackingConfiguration.supportsFrameSemantics(.sceneDepth) {
        self.lidarAvailable = true
      }
      
      // Configure session for depth sensing
      let configuration = ARWorldTrackingConfiguration()
      if ARWorldTrackingConfiguration.supportsFrameSemantics(.sceneDepth) {
        configuration.frameSemantics = .sceneDepth
        self.depthEnabled = true
      }
      
      // Enable body tracking if available
      if ARWorldTrackingConfiguration.supportsFrameSemantics(.bodyDetection) {
        configuration.frameSemantics.insert(.bodyDetection)
      }
      
      self.arSession?.run(configuration)
      
      // Initialize pose detection
      self.poseRequest = VNDetectHumanBodyPoseRequest()
      
      resolve(true)
    }
  }
  
  @objc
  func startSession(_ resolve: @escaping RCTPromiseResolveBlock,
                   rejecter reject: @escaping RCTPromiseRejectBlock) {
    guard let session = arSession else {
      reject("NO_SESSION", "AR session not initialized", nil)
      return
    }
    
    DispatchQueue.main.async {
      let configuration = ARWorldTrackingConfiguration()
      if self.depthEnabled {
        configuration.frameSemantics = .sceneDepth
      }
      if ARWorldTrackingConfiguration.supportsFrameSemantics(.bodyDetection) {
        configuration.frameSemantics.insert(.bodyDetection)
      }
      
      session.run(configuration)
      resolve(true)
    }
  }
  
  @objc
  func stopSession(_ resolve: @escaping RCTPromiseResolveBlock,
                  rejecter reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      self.arSession?.pause()
      resolve(true)
    }
  }
  
  @objc
  func captureFrame(_ resolve: @escaping RCTPromiseResolveBlock,
                   rejecter reject: @escaping RCTPromiseRejectBlock) {
    guard let session = arSession,
          let frame = session.currentFrame else {
      reject("NO_FRAME", "No AR frame available", nil)
      return
    }
    
    // Extract pose keypoints and depth data
    let frameData = self.extractFrameData(from: frame)
    resolve(frameData)
  }
  
  @objc
  func getDepthFrame(_ resolve: @escaping RCTPromiseResolveBlock,
                    rejecter reject: @escaping RCTPromiseRejectBlock) {
    guard let session = arSession,
          let frame = session.currentFrame,
          let sceneDepth = frame.sceneDepth else {
      reject("NO_DEPTH", "No depth data available", nil)
      return
    }
    
    let depthData = self.extractDepthData(from: sceneDepth, frame: frame)
    resolve(depthData)
  }
  
  @objc
  func getCameraIntrinsics(_ resolve: @escaping RCTPromiseResolveBlock,
                          rejecter reject: @escaping RCTPromiseRejectBlock) {
    guard let session = arSession,
          let frame = session.currentFrame else {
      reject("NO_FRAME", "No AR frame available", nil)
      return
    }
    
    let intrinsics = frame.camera.intrinsics
    let intrinsicsData = [
      "fx": intrinsics[0, 0],
      "fy": intrinsics[1, 1],
      "cx": intrinsics[0, 2],
      "cy": intrinsics[1, 2],
      "width": frame.camera.imageResolution.width,
      "height": frame.camera.imageResolution.height
    ]
    
    resolve(intrinsicsData)
  }
  
  @objc
  func isDepthSensingAvailable(_ resolve: @escaping RCTPromiseResolveBlock,
                              rejecter reject: @escaping RCTPromiseRejectBlock) {
    let available = ARWorldTrackingConfiguration.supportsFrameSemantics(.sceneDepth)
    resolve(available)
  }
  
  @objc
  func isLiDARAvailable(_ resolve: @escaping RCTPromiseResolveBlock,
                       rejecter reject: @escaping RCTPromiseRejectBlock) {
    resolve(self.lidarAvailable)
  }
  
  @objc
  func getDeviceCapabilities(_ resolve: @escaping RCTPromiseResolveBlock,
                            rejecter reject: @escaping RCTPromiseRejectBlock) {
    let capabilities = [
      "hasDepth": ARWorldTrackingConfiguration.supportsFrameSemantics(.sceneDepth),
      "hasLiDAR": self.lidarAvailable,
      "hasBodyTracking": ARWorldTrackingConfiguration.supportsFrameSemantics(.bodyDetection),
      "maxDepthRange": 5.0
    ]
    
    resolve(capabilities)
  }
  
  private func extractFrameData(from frame: ARFrame) -> [String: Any] {
    var keypoints: [[String: Double]] = []
    var confidence: Double = 0.0
    
    // Extract pose keypoints using Vision framework
    if let request = poseRequest {
      let handler = VNImageRequestHandler(cvPixelBuffer: frame.capturedImage, options: [:])
      try? handler.perform([request])
      
      if let results = request.results, let observation = results.first {
        keypoints = self.extractKeypoints(from: observation, frame: frame)
        confidence = Double(observation.confidence)
      }
    }
    
    return [
      "keypoints": keypoints,
      "confidence": confidence,
      "timestamp": frame.timestamp
    ]
  }
  
  private func extractDepthData(from sceneDepth: ARDepthData, frame: ARFrame) -> [String: Any] {
    let depthMap = sceneDepth.depthMap
    let depthArray = Array(UnsafeBufferPointer(start: depthMap.floatData, count: depthMap.width * depthMap.height))
    
    return [
      "depthMap": depthArray,
      "width": depthMap.width,
      "height": depthMap.height,
      "timestamp": frame.timestamp,
      "intrinsics": [
        "fx": frame.camera.intrinsics[0, 0],
        "fy": frame.camera.intrinsics[1, 1],
        "cx": frame.camera.intrinsics[0, 2],
        "cy": frame.camera.intrinsics[1, 2],
        "width": frame.camera.imageResolution.width,
        "height": frame.camera.imageResolution.height
      ]
    ]
  }
  
  private func extractKeypoints(from observation: VNHumanBodyPoseObservation, frame: ARFrame) -> [[String: Double]] {
    var keypoints: [[String: Double]] = []
    
    // Extract keypoints for each joint
    let jointNames: [VNHumanBodyPoseObservation.JointName] = [
      .nose, .leftEye, .rightEye, .leftEar, .rightEar,
      .leftShoulder, .rightShoulder, .leftElbow, .rightElbow,
      .leftWrist, .rightWrist, .leftHip, .rightHip,
      .leftKnee, .rightKnee, .leftAnkle, .rightAnkle
    ]
    
    for jointName in jointNames {
      if let point = try? observation.recognizedPoint(jointName),
         point.confidence > 0.5 {
        
        // Convert to 3D world coordinates using depth
        let pixelPoint = CGPoint(x: point.location.x * CGFloat(frame.camera.imageResolution.width),
                                y: point.location.y * CGFloat(frame.camera.imageResolution.height))
        
        // Get depth at this pixel
        let depth = self.getDepthAtPixel(frame: frame, pixel: pixelPoint)
        
        // Unproject to 3D world coordinates
        let worldPoint = self.unprojectPixel(pixel: pixelPoint, depth: depth, frame: frame)
        
        keypoints.append([
          "x": worldPoint.x,
          "y": worldPoint.y,
          "z": worldPoint.z
        ])
      }
    }
    
    return keypoints
  }
  
  private func getDepthAtPixel(frame: ARFrame, pixel: CGPoint) -> Float {
    guard let sceneDepth = frame.sceneDepth else { return 1.0 }
    
    let depthMap = sceneDepth.depthMap
    let x = Int(pixel.x)
    let y = Int(pixel.y)
    
    guard x >= 0 && x < depthMap.width && y >= 0 && y < depthMap.height else {
      return 1.0
    }
    
    let depthValue = depthMap.floatData[y * depthMap.width + x]
    return depthValue > 0 ? depthValue : 1.0
  }
  
  private func unprojectPixel(pixel: CGPoint, depth: Float, frame: ARFrame) -> (x: Double, y: Double, z: Double) {
    let intrinsics = frame.camera.intrinsics
    let fx = intrinsics[0, 0]
    let fy = intrinsics[1, 1]
    let cx = intrinsics[0, 2]
    let cy = intrinsics[1, 2]
    
    let x = (Double(pixel.x) - cx) * Double(depth) / fx
    let y = (Double(pixel.y) - cy) * Double(depth) / fy
    let z = Double(depth)
    
    return (x: x, y: y, z: z)
  }
}
