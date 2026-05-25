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
  { value: "pushup", label: "Push-Up" },
  { value: "overhead_press", label: "Overhead Press" },
  { value: "plank", label: "Plank" },
  { value: "cable_row", label: "Seated Cable Row" },
  { value: "deadlift", label: "Deadlift" },
];

function formatAiReportText(text: string) {
  const lines = text.split("\n").filter((line) => line.trim() !== "");

  return lines.map((line, i) => {
    const trimmed = line.trim();

    // 1. Major Section Headers (e.g., ### 1. CLINICAL BIOMECHANICAL ANALYSIS)
    if (trimmed.startsWith("###")) {
      const headerText = trimmed.replace(/###\s*/, "");
      return (
        <h5
          key={i}
          className="text-sm font-black text-gym-green mt-6 mb-3 tracking-wider uppercase border-b border-gym-green/10 pb-1.5 flex items-center gap-2"
        >
          <span className="w-1.5 h-3.5 bg-gym-green rounded-full inline-block shrink-0" />
          {headerText}
        </h5>
      );
    }

    // 2. Bullet points (e.g., - Bullet or * Bullet)
    if (trimmed.startsWith("-") || trimmed.startsWith("*")) {
      const bulletContent = trimmed.replace(/^[-*]\s*/, "");
      const parts = bulletContent.split(/(\*\*.*?\*\*)/);
      return (
        <div key={i} className="flex items-start gap-2.5 my-2.5 pl-2 leading-relaxed text-xs text-text-secondary">
          <span className="text-gym-green font-bold text-md mt-[-2px] shrink-0">•</span>
          <span className="flex-1">
            {parts.map((part, j) => {
              if (part.startsWith("**") && part.endsWith("**")) {
                return <strong key={j} className="text-foreground font-extrabold">{part.slice(2, -2)}</strong>;
              }
              return part;
            })}
          </span>
        </div>
      );
    }

    // 3. Numbered lists / Steps (e.g., 1. Step)
    if (/^\d+\.\s*/.test(trimmed)) {
      const stepContent = trimmed.replace(/^\d+\.\s*/, "");
      const parts = stepContent.split(/(\*\*.*?\*\*)/);
      const stepNumber = trimmed.match(/^\d+/)?.[0] || "1";
      return (
        <div key={i} className="flex items-start gap-3 my-3 p-3.5 bg-background/30 rounded-xl border border-border-subtle leading-relaxed text-xs text-text-secondary shadow-sm">
          <span className="w-5 h-5 rounded-full bg-gym-green-bg2 border border-gym-green/20 text-gym-green flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
            {stepNumber}
          </span>
          <span className="flex-1">
            {parts.map((part, j) => {
              if (part.startsWith("**") && part.endsWith("**")) {
                return <strong key={j} className="text-foreground font-extrabold">{part.slice(2, -2)}</strong>;
              }
              return part;
            })}
          </span>
        </div>
      );
    }

    // 4. Bold block parsing for normal text
    if (trimmed.includes("**")) {
      const parts = trimmed.split(/(\*\*.*?\*\*)/);
      return (
        <p key={i} className="text-xs text-text-secondary my-2.5 leading-relaxed">
          {parts.map((part, j) => {
            if (part.startsWith("**") && part.endsWith("**")) {
              return <strong key={j} className="text-foreground font-extrabold">{part.slice(2, -2)}</strong>;
            }
            return part;
          })}
        </p>
      );
    }

    // 5. Default paragraph
    return (
      <p key={i} className="text-xs text-text-secondary my-2 leading-relaxed">
        {trimmed}
      </p>
    );
  });
}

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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // Aggregate summary state
  const frameResultsRef = useRef<AnalysisResult[]>([]);
  const [summary, setSummary] = useState<any>(null);

  // AI recommendations state
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiWarning, setAiWarning] = useState<string | null>(null);

  const fetchAiReport = async () => {
    if (!summary) return;
    setAiLoading(true);
    setAiReport(null);
    setAiWarning(null);

    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          exercise: summary.exercise,
          totalReps: summary.totalReps,
          finalScore: summary.finalScore,
          topIssues: summary.topIssues,
          suggestions: summary.suggestions,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to generate AI report");
      }

      const data = await res.json();
      if (data.warning) {
        setAiWarning(data.warning);
      }
      setAiReport(data.reply);
    } catch (err: any) {
      console.error(err);
      setAiReport("⚠️ Failed to generate analysis. Please try again.");
    } finally {
      setAiLoading(false);
    }
  };

  // Initialize MediaPipe PoseLandmarker
  useEffect(() => {
    async function initMediaPipe() {
      try {
        // Mismatched CDN and npm versions can cause hangs. Use the exact pinned package version.
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm"
        );
        
        let poseLandmarker;
        try {
          // Attempt to initialize with GPU delegate first
          poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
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
        } catch (gpuError) {
          console.warn("MediaPipe GPU delegate failed, falling back to CPU:", gpuError);
          // Fallback to CPU delegate
          poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task",
              delegate: "CPU",
            },
            runningMode: "VIDEO",
            numPoses: 1,
            minPoseDetectionConfidence: 0.65,
            minPosePresenceConfidence: 0.65,
            minTrackingConfidence: 0.65,
          });
        }
        
        setLandmarker(poseLandmarker);
        setLoading(false);
      } catch (error: any) {
        console.error("Failed to load MediaPipe:", error);
        setErrorMsg(error?.message || "Failed to initialize the vision model. Please check your internet connection.");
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
        setAiReport(null);
        setAiWarning(null);
        setAiLoading(false);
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
    setAiReport(null);
    setAiWarning(null);
    setAiLoading(false);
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
      setAiReport(null);
      setAiWarning(null);
      setAiLoading(false);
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
             setAiReport(null);
             setAiWarning(null);
             setAiLoading(false);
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
          {(loading || errorMsg) && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20 backdrop-blur-md">
              <div className="flex flex-col items-center p-6 text-center">
                {errorMsg ? (
                  <>
                    <AlertCircle className="w-12 h-12 text-destructive mb-4 animate-bounce" />
                    <p className="text-destructive font-semibold tracking-wide mb-2">Neural Engine Init Failed</p>
                    <p className="text-sm text-muted-foreground max-w-xs">{errorMsg}</p>
                  </>
                ) : (
                  <div className="animate-pulse flex flex-col items-center">
                    <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
                    <p className="text-primary font-semibold tracking-wide">Initializing Neural Engine...</p>
                  </div>
                )}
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

          {/* Real-time Tracking Alert Overlay */}
          {analysis && analysis.issues.some(issue => issue.code === "INSUFFICIENT_VISIBILITY" || issue.code === "CALIBRATING") && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 bg-background/90 backdrop-blur-md px-4 py-2.5 rounded-full border border-border flex items-center gap-2.5 shadow-xl animate-bounce">
              {analysis.issues.some(issue => issue.code === "INSUFFICIENT_VISIBILITY") ? (
                <>
                  <AlertCircle className="w-4 h-4 text-gym-red animate-pulse" />
                  <span className="text-xs font-bold text-gym-red tracking-wide uppercase">
                    {analysis.issues.find(issue => issue.code === "INSUFFICIENT_VISIBILITY")?.message}
                  </span>
                </>
              ) : (
                <>
                  <Activity className="w-4 h-4 text-gym-amber animate-spin" />
                  <span className="text-xs font-bold text-gym-amber tracking-wide uppercase">
                    {analysis.issues.find(issue => issue.code === "CALIBRATING")?.message}
                  </span>
                </>
              )}
            </div>
          )}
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
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-3">Form Tips</h4>
                <ul className="space-y-2">
                  {summary.suggestions.map((s: string, idx: number) => (
                    <li key={idx} className="text-sm bg-background/50 p-3 rounded border border-border/40">💡 {s}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* AI Report Section */}
            <div className="pt-4 border-t border-border/50 space-y-4">
              {!aiReport && !aiLoading && (
                <Button 
                  onClick={fetchAiReport} 
                  className="w-full h-12 bg-gym-green hover:bg-gym-green/90 text-black font-extrabold shadow-md transition-all rounded-xl cursor-pointer"
                >
                  🚀 Get Personalized AI Coach Report
                </Button>
              )}

              {aiLoading && (
                <div className="bg-gym-green-bg border border-gym-green/20 rounded-xl p-6 text-center space-y-3 animate-pulse shadow-[0_0_20px_rgba(var(--gym-green-val),0.05)]">
                  <div className="w-10 h-10 border-4 border-gym-green border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-sm font-bold text-gym-green">AI Coach is analyzing your joint alignment...</p>
                  <p className="text-xs text-muted-foreground">Calculating muscle tension and range-of-motion metrics...</p>
                </div>
              )}

              {aiWarning && (
                <div className="bg-gym-amber-bg border border-gym-amber/20 text-gym-amber p-3 rounded-lg text-xs leading-normal">
                  ⚠️ {aiWarning}
                </div>
              )}

              {aiReport && (
                <div className="bg-bg2/40 border border-border-strong rounded-xl p-5 space-y-4 shadow-inner text-left max-h-[350px] overflow-y-auto custom-scrollbar">
                  <h4 className="text-md font-bold text-gym-green flex items-center gap-2 border-b border-border/50 pb-2">
                    🏃‍♂️ AI Biomechanical Report
                  </h4>
                  <div className="text-xs leading-relaxed text-text-secondary space-y-3 whitespace-pre-line select-text">
                    {formatAiReportText(aiReport)}
                  </div>
                </div>
              )}
            </div>
            
            <Button onClick={() => {
              setSummary(null);
              setAiReport(null);
              setAiWarning(null);
            }} variant="outline" className="w-full mt-4">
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
