import Webcam from "react-webcam";
import { useRef, useState, useEffect } from "react";
import {
  PoseLandmarker,
  FilesetResolver,
  DrawingUtils,
} from "@mediapipe/tasks-vision";
import { comparePose } from "../lib/compare.js";
import { useNavigate } from "react-router-dom";
import { Repeat2, Camera as CameraIcon, CheckCircle, Home, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";


export default function CameraPage() {
    const navigate = useNavigate();
    const webcamRef = useRef(null);
    const canvasRef = useRef(null);
    const poseLandmarkerRef = useRef(null);
    const animationFrameRef = useRef(null);
    const [capturedImage, setCapturedImage] = useState(null);
    const [facingMode, setFacingMode] = useState("user");
    const [score, setScore] = useState(0);
    const autoCapturedRef = useRef(false);
    useEffect(() => {
      async function initializePoseLandmarker() {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );
        poseLandmarkerRef.current =
          await PoseLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
            },
            runningMode: "VIDEO",
            numPoses: 1,
          });
        detectPose();
      }
      initializePoseLandmarker();
    }, []);
    useEffect(() => {
      autoCapturedRef.current = false;
    }, []);           
    const captureImage = () => {
      console.log("Capture called");
      const imageSrc = webcamRef.current?.getScreenshot();
      if (!imageSrc) return;
      setCapturedImage(imageSrc);
      if (window.referenceLandmarks && window.liveLandmarks) {
        const result = comparePose(
          window.referenceLandmarks,
          window.liveLandmarks
        );
        navigate("/result", {
          state: {
            score: result.score,
            feedback: result.feedback,
            image: imageSrc,
          },
        });
      } else {
        alert("Reference pose or live pose not detected.");
      }
    };
    const flipCamera = () => {
        setFacingMode((prev) =>
            prev === "user" ? "environment" : "user"
        );
    };
  
    const detectPose = () => {
      if (
        !poseLandmarkerRef.current ||
        !webcamRef.current ||
        !webcamRef.current.video ||
        webcamRef.current.video.readyState !== 4
      ) {
        animationFrameRef.current = requestAnimationFrame(detectPose);
        return;
      }
      const video = webcamRef.current.video;
      const results = poseLandmarkerRef.current.detectForVideo(
        video,
        performance.now()
      );
      const canvas = canvasRef.current;

      if (canvas) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const ctx = canvas.getContext("2d");

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (results.landmarks?.length) {
          const drawingUtils = new DrawingUtils(ctx);

          let skeletonColor = "#FFFFFF"; // default white

          if (window.referenceLandmarks) {
            const result = comparePose(
              window.referenceLandmarks,
              results.landmarks[0]
            );

            if (result.score >= 80) {
              skeletonColor = "#22C55E"; // green
            } else if (result.score >= 60) {
              skeletonColor = "#EAB308"; // yellow
            } else {
              skeletonColor = "#EF4444"; // red
            }
          }

          drawingUtils.drawLandmarks(results.landmarks[0], {
            radius: 4,
            color: skeletonColor,
          });

          drawingUtils.drawConnectors(
            results.landmarks[0],
            PoseLandmarker.POSE_CONNECTIONS,
            {
              color: skeletonColor,
            }
          );
          if (window.referenceLandmarks) {
            const result = comparePose(
              window.referenceLandmarks,
              results.landmarks[0]
            );
            console.log("Live Score:", result.score);
            setScore(result.score);
            if (result.score >= 85 && !autoCapturedRef.current) {
              autoCapturedRef.current = true;
              captureImage();
            }
          }
        }
      } 
      window.liveLandmarks = results.landmarks?.[0] || null;
      animationFrameRef.current = requestAnimationFrame(detectPose);
    };
  return (
    <div>
      <div className="bg-zinc-950 text-neutral-50 w-full h-fit h-fit min-h-screen w-screen min-w-screen max-w-screen overflow-visible">
        <div className="relative bg-[linear-gradient(to_bottom,oklch(0.18_0.08_225),oklch(0.14_0.005_285.823)_42%,oklch(0.12_0.01_285.823)_100%)] w-full h-195 overflow-hidden">
          {capturedImage ? (
            <img
            src={capturedImage}
            alt="Captured"
            className="object-cover opacity-85 absolute inset-0 w-full h-full"
            />
         ) : (
         <Webcam
          ref={webcamRef}
          audio={false}
          screenshotFormat="image/jpeg"
          videoConstraints={{
            facingMode,
        }}
        className="object-cover opacity-85 absolute inset-0 w-full h-full"
        />)}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
        
          <div className="bg-[linear-gradient(to_bottom,oklch(0.18_0.08_225/.92),transparent_18%,transparent_62%,oklch(0.14_0.005_285.823/.92)_100%)] absolute inset-0" />
          <div className="bg-[radial-gradient(circle_at_center,transparent_0%,transparent_38%,oklch(0.14_0.005_285.823/.18)_72%,oklch(0.14_0.005_285.823/.45)_100%)] absolute inset-0" />
          <div className="bg-[linear-gradient(to_bottom,oklch(0.18_0.08_225/.95),transparent)] absolute inset-x-0 top-0 h-28" />
          <div className="bg-[linear-gradient(to_top,oklch(0.12_0.01_285.823/.96),transparent)] absolute inset-x-0 bottom-0 h-40" />
          <div className="flex absolute inset-x-0 top-0 px-4 pt-6 justify-between items-start">
            <div className="flex flex-col gap-1">
              <span className="font-medium text-white/65 text-xs leading-4">
                PoseSync AI
              </span>
              <h1 className="font-bold text-white text-[28px] leading-8">
                Live Pose Detection
              </h1>
            </div>
            <Badge className="bg-[oklch(0.274_0.006_286.033/.72)] shadow-[0_8px_24px_oklch(0_0_0/.18)] backdrop-blur-sm rounded-full text-white border-white/10 border-1 border-solid px-3 py-1.5 gap-2">
              <span className="relative size-2 flex">
                <span className="inline-flex animate-ping opacity-75 rounded-full bg-[#155dfc] absolute w-full h-full" />
                <span className="relative inline-flex size-2 rounded-full bg-[#155dfc]" />
              </span>
              <span className="font-semibold text-xs leading-4">AI Active</span>
            </Badge>
          </div>
          <div className="flex absolute inset-x-0 bottom-24 px-4 justify-between items-center">
            <button 
            onClick={() => navigate("/upload")}
            className="size-14 bg-[oklch(0.274_0.006_286.033/.55)] shadow-[0_10px_24px_oklch(0_0_0/.22)] backdrop-blur-sm rounded-2xl border-white/35 border-1 border-solid flex justify-center items-center overflow-hidden">
              <img
                src={
                  window.referenceImage?.src ||
                  "https://images.unsplash.com/photo-1618838149959-cb811a73dbab?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3ODc2NDd8MHwxfHNlYXJjaHwxfHxneW0lMjB3b3Jrb3V0JTIwcG9ydHJhaXQlMjBkYXJrfGVufDF8Mnx8fDE3ODMxNDMwMjB8MA&ixlib=rb-4.1.0&q=80&w=400"
                }
                alt="Reference Pose"
                className="object-cover w-full h-full"
              />
            </button>
            <button 
            onClick={captureImage} 
            className="size-20 shadow-[0_0_28px_oklch(0.488_0.243_264.376/.7)] rounded-full bg-[#155dfc] border-white border-4 border-solid flex justify-center items-center">
              <span className="size-14 rounded-full bg-[#155dfc] border-white/40 border-2 border-solid" />
            </button>
            <button 
            onClick={flipCamera}
            className="size-14 backdrop-blur-sm rounded-full bg-white/15 text-white border-white/20 border-1 border-solid flex justify-center items-center"
            >
              <Repeat2 className="size-6" />
            </button>
          </div>
          <div className="bg-[linear-gradient(to_top,oklch(0.18_0.08_225/.96),oklch(0.14_0.005_285.823/.92)_70%,transparent)] backdrop-blur-sm border-white/10 border-t-1 border-r-0 border-b-0 border-l-0 border-solid absolute inset-x-0 bottom-0">
            <nav className="flex px-4 pt-3 pb-6 justify-around items-center">
              <button 
              onClick={() => navigate("/")}
              className="text-white/60 flex flex-col items-center gap-1">
                <Home className="size-5" />
                <span className="font-medium text-[11px]">Home</span>
              </button>
              <button 
              onClick={() => navigate("/upload")}
              className="text-white/60 flex flex-col items-center gap-1">
                <Upload className="size-5" />
                <span className="font-medium text-[11px]">Upload</span>
              </button>
              <button 
              onClick={() => navigate("/camera")}
              className="rounded-lg text-[#155dfc] flex px-3 py-1 flex-col items-center gap-1">
                <CameraIcon className="size-5" />
                <span className="font-semibold text-[11px]">Camera</span>
              </button>
              <button 
              onClick={() => navigate("/result")}
              className="text-white/60 flex flex-col items-center gap-1">
                <CheckCircle className="size-5" />
                <span className="font-medium text-[11px]">Result</span>
              </button>
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}
