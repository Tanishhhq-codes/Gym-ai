"use client";

import React, { useEffect, useRef, useState } from "react";
import { FilesetResolver, PoseLandmarker, DrawingUtils } from "@mediapipe/tasks-vision";
import { analyzeExercise, AnalysisResult } from "@/lib/vision/exerciseAnalyzer";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Camera, Upload, AlertCircle, CheckCircle2, Activity, CameraOff, Video } from "lucide-react";

const EXERCISES = [
  { value: "squat", label: "Squat" },
  { value: "bicep_curl", label: "Bicep Curl" },
];

export default function VisionCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [landmarker, setLandmarker] = useState<PoseLandmarker | null>(null);
  const [exercise, setExercise] = useState("squat");
  const [isWebcamActive, setIsWebcamActive] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Aggregate summary state
  const frameResultsRef = useRef<AnalysisResult[]>([]);
  const [summary, setSummary] = useState<any>(null);

  // Initialize MediaPipe PoseLandmarker
  useEffect(() => {
    async function initMediaPipe() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );
        const poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
          minPoseDetectionConfidence: 0.65,
          minPosePresenceConfidence: 0.65,
          minTrackingConfidence: 0.65,
        });
        setLandmarker(poseLandmarker);
        setLoading(false);
      } catch (error) {
        console.error("Failed to load MediaPipe:", error);
      }
    }
    initMediaPipe();
  }, []);

  // Main Detection Loop
  useEffect(() => {
    let animationFrameId: number;
    let lastVideoTime = -1;

    async function predict() {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      if (!video || !canvas || !landmarker || (!isWebcamActive && !isVideoPlaying)) return;

      const canvasCtx = canvas.getContext("2d");
      if (!canvasCtx) return;

      let shouldProcess = false;
      const now = performance.now();

      if (isWebcamActive) {
        // For live webcam, video.currentTime often stays at 0 depending on the browser.
        // So we process at ~30 FPS based on performance.now()
        if (now - lastVideoTime >= 33) {
          shouldProcess = true;
          lastVideoTime = now;
        }
      } else {
        // For uploaded videos, process when the frame actually changes
        if (video.currentTime !== lastVideoTime) {
          shouldProcess = true;
          lastVideoTime = video.currentTime;
        }
      }

      if (shouldProcess) {
        // Ensure video dimensions are loaded before passing to MediaPipe
        if (video.videoWidth === 0 || video.videoHeight === 0) {
          animationFrameId = requestAnimationFrame(predict);
          return;
        }

        // Sync canvas dimensions with video
        if (canvas.width !== video.videoWidth) canvas.width = video.videoWidth;
        if (canvas.height !== video.videoHeight) canvas.height = video.videoHeight;

        const results = landmarker.detectForVideo(video, now);

        canvasCtx.save();
        canvasCtx.clearRect(0, 0, canvas.width, canvas.height);

        if (results.landmarks && results.landmarks.length > 0) {
          const drawingUtils = new DrawingUtils(canvasCtx);
          for (const landmark of results.landmarks) {
            drawingUtils.drawConnectors(landmark, PoseLandmarker.POSE_CONNECTIONS, { color: "#00FF00", lineWidth: 4 });
            drawingUtils.drawLandmarks(landmark, { color: "#FF0000", lineWidth: 2 });
          }

          // Convert MediaPipe landmarks to our Record<string, Point> format
          const formattedLandmarks: Record<string, any> = {};
          const landmarkNames = [
            "nose", "left_eye_inner", "left_eye", "left_eye_outer", "right_eye_inner", "right_eye", "right_eye_outer",
            "left_ear", "right_ear", "mouth_left", "mouth_right", "left_shoulder", "right_shoulder", "left_elbow",
            "right_elbow", "left_wrist", "right_wrist", "left_pinky", "right_pinky", "left_index", "right_index",
            "left_thumb", "right_thumb", "left_hip", "right_hip", "left_knee", "right_knee", "left_ankle", "right_ankle",
            "left_heel", "right_heel", "left_foot_index", "right_foot_index"
          ];

          results.landmarks[0].forEach((pt, index) => {
            const name = landmarkNames[index];
            if (name) {
              formattedLandmarks[name] = { x: pt.x, y: pt.y, z: pt.z, visibility: pt.visibility };
            }
          });

          // Run Analysis
          const result = analyzeExercise(exercise, formattedLandmarks, false);
          setAnalysis(result);
          frameResultsRef.current.push(result);
        }
        canvasCtx.restore();
      }

      animationFrameId = requestAnimationFrame(predict);
    }

    if (isWebcamActive || isVideoPlaying) {
      predict();
    }

    return () => cancelAnimationFrame(animationFrameId);
  }, [landmarker, isWebcamActive, isVideoPlaying, exercise]);

  const startWebcam = async () => {
    if (isWebcamActive) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsWebcamActive(true);
        setIsVideoPlaying(false);
        setSummary(null);
        setAnalysis(null);
        frameResultsRef.current = [];
        analyzeExercise(exercise, {}, true); // Reset counters
      }
    } catch (err) {
      console.error("Error accessing webcam:", err);
      alert("Could not access webcam. Please allow permissions.");
    }
  };

  const stopWebcam = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsWebcamActive(false);
    setAnalysis(null);
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && videoRef.current) {
      // Stop webcam if active
      if (isWebcamActive) {
        stopWebcam();
      }

      setSummary(null);
      setAnalysis(null);
      frameResultsRef.current = [];
      const url = URL.createObjectURL(file);
      videoRef.current.src = url;
      videoRef.current.play();
      setIsVideoPlaying(true);
      analyzeExercise(exercise, {}, true); // Reset counters
    }
  };

  const handleVideoEnded = async () => {
    setIsVideoPlaying(false);
    const { aggregateVideoAnalysis } = await import("@/lib/vision/exerciseAnalyzer");
    const result = aggregateVideoAnalysis(frameResultsRef.current);
    if (result) {
      setSummary(result);
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  return (
    <div className="flex flex-col xl:flex-row gap-8 w-full max-w-7xl mx-auto px-4 md:px-8">
      {/* Video / Camera Section */}
      <div className="flex-1 flex flex-col space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">AI Form Analysis</h2>
            <p className="text-muted-foreground text-sm mt-1">Real-time biomechanical tracking and feedback.</p>
          </div>
          <Select value={exercise} onValueChange={(val) => {
             setExercise(val || '');
             setSummary(null);
             setAnalysis(null);
             frameResultsRef.current = [];
             analyzeExercise(val || '', {}, true);
          }}>
            <SelectTrigger className="w-[180px] h-12 text-md font-medium border-primary/20 bg-primary/5 hover:bg-primary/10 transition-colors">
              <SelectValue placeholder="Select Exercise" />
            </SelectTrigger>
            <SelectContent>
              {EXERCISES.map(ex => <SelectItem key={ex.value} value={ex.value}>{ex.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="relative aspect-video bg-black/40 rounded-2xl overflow-hidden shadow-[0_0_40px_rgba(var(--primary),0.1)] border border-border/50 ring-1 ring-white/5 backdrop-blur-sm group flex items-center justify-center">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20 backdrop-blur-md">
              <div className="animate-pulse flex flex-col items-center">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
                <p className="text-primary font-semibold tracking-wide">Initializing Neural Engine...</p>
              </div>
            </div>
          )}
          
          {!isWebcamActive && !isVideoPlaying && !loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground/60 z-0">
              <Video className="w-16 h-16 mb-4 opacity-50" />
              <p className="font-medium text-lg">Camera is off</p>
              <p className="text-sm">Start webcam or upload a video to begin</p>
            </div>
          )}

          <video
            ref={videoRef}
            className="absolute inset-0 w-full h-full object-contain"
            playsInline
            muted
            onEnded={handleVideoEnded}
            onPlay={() => setIsVideoPlaying(true)}
            crossOrigin="anonymous"
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none z-10 drop-shadow-md"
            width={1280}
            height={720}
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          {isWebcamActive ? (
            <Button onClick={stopWebcam} variant="destructive" className="flex-1 gap-2 h-14 text-md font-bold shadow-lg shadow-destructive/20 hover:shadow-destructive/40 transition-all">
              <CameraOff className="w-5 h-5" /> Stop Webcam
            </Button>
          ) : (
            <Button onClick={startWebcam} disabled={loading} className="flex-1 gap-2 h-14 text-md font-bold shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all">
              <Camera className="w-5 h-5" /> Start Webcam
            </Button>
          )}
          
          <Button onClick={() => fileInputRef.current?.click()} disabled={loading || isWebcamActive} variant="outline" className="flex-1 gap-2 h-14 text-md font-bold border-border/50 hover:bg-white/5 transition-all">
            <Upload className="w-5 h-5" /> Upload Video
          </Button>
          <input type="file" ref={fileInputRef} accept="video/*" className="hidden" onChange={handleFileUpload} />
        </div>
      </div>

      {/* Analysis Feedback Panel */}
      <div className="w-full xl:w-[420px] bg-card/80 backdrop-blur-xl border border-white/10 rounded-2xl p-6 md:p-8 shadow-2xl flex flex-col overflow-y-auto max-h-[85vh] custom-scrollbar">
        
        {summary ? (
          // FINAL SUMMARY VIEW
          <div className="space-y-6">
            <h3 className="text-xl font-bold flex items-center gap-2 text-primary">
              <CheckCircle2 className="w-6 h-6" /> Final Video Summary
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-background rounded-lg p-4 border border-primary/20 text-center shadow-[0_0_15px_rgba(var(--primary),0.1)]">
                <p className="text-sm text-muted-foreground mb-1">Final Score</p>
                <p className="text-4xl font-black text-primary">{summary.finalScore}/100</p>
              </div>
              <div className="bg-background rounded-lg p-4 border border-border/50 text-center">
                <p className="text-sm text-muted-foreground mb-1">Total Reps</p>
                <p className="text-4xl font-black">{summary.totalReps}</p>
              </div>
            </div>

            {summary.topIssues.length > 0 && (
              <div>
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-3">Top Mistakes Detected</h4>
                <div className="space-y-3">
                  {summary.topIssues.map((issue: any, idx: number) => (
                    <div key={idx} className="flex items-start gap-3 p-3 rounded-lg border bg-destructive/10 text-destructive-foreground border-destructive/20">
                      <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-sm mb-1">{issue.code.replace(/_/g, ' ')}</p>
                        <p className="text-xs opacity-90">{issue.message} <span className="font-bold">({issue.count} frames)</span></p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {summary.suggestions.length > 0 && (
              <div>
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-3">AI Recommendations</h4>
                <ul className="space-y-2">
                  {summary.suggestions.map((s: string, idx: number) => (
                    <li key={idx} className="text-sm bg-background/50 p-3 rounded border border-border/40">💡 {s}</li>
                  ))}
                </ul>
              </div>
            )}
            
            <Button onClick={() => setSummary(null)} variant="outline" className="w-full mt-4">
              Clear Summary
            </Button>
          </div>
        ) : (
          // LIVE FEEDBACK VIEW
          <>
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" /> Live Feedback
            </h3>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-background rounded-lg p-4 border border-border/50 text-center">
                <p className="text-sm text-muted-foreground mb-1">Score</p>
                <p className="text-4xl font-black text-primary">{analysis?.score ?? "-"}</p>
              </div>
              <div className="bg-background rounded-lg p-4 border border-border/50 text-center">
                <p className="text-sm text-muted-foreground mb-1">Reps</p>
                <p className="text-4xl font-black">{analysis?.rep_count ?? 0}</p>
              </div>
            </div>

            <div className="flex-1 space-y-4">
              <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Form Issues</h4>
              {!analysis || analysis.issues.length === 0 ? (
                <div className="flex items-center gap-3 p-4 rounded-lg bg-green-500/10 text-green-500 border border-green-500/20">
                  <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                  <p className="font-medium">Perfect form! Keep it up.</p>
                </div>
              ) : (
                analysis.issues.map((issue, idx) => (
                  <div key={idx} className={`flex items-start gap-3 p-4 rounded-lg border ${issue.severity === 'error' ? 'bg-destructive/10 text-destructive-foreground border-destructive/20' : 'bg-orange-500/10 text-orange-400 border-orange-500/20'}`}>
                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-sm mb-1">{issue.code.replace(/_/g, ' ')}</p>
                      <p className="text-sm opacity-90">{issue.message}</p>
                    </div>
                  </div>
                ))
              )}

              {analysis && analysis.suggestions.length > 0 && (
                <div className="mt-8">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-3">AI Suggestions</h4>
                  <ul className="space-y-2">
                    {analysis.suggestions.map((s, idx) => (
                      <li key={idx} className="text-sm bg-background/50 p-3 rounded border border-border/40">💡 {s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
