"use client";

import { useEffect, useRef, useState } from "react";
import { findFaces, loadFaceTools, type FaceTools } from "@/lib/face";
import { readPaper } from "@/lib/measure";
import { checkFrame, type Check } from "@/lib/quality";
import {
  drawVideo,
  FACE_GUIDE,
  FRAME,
  makeCanvas,
  PAPER_GUIDE,
  pixelsOf,
  scaleBox,
  shootVideo,
  type HairKind,
  type Shot,
} from "@/lib/shots";
import { Compact } from "./Compact";
import { StepHeading } from "./StepHeading";

type Status = "loading" | "ready" | "shooting" | "failed";

const PREVIEW = { width: FRAME.width / 2, height: FRAME.height / 2 };
const CHECK_EVERY_MS = 180;

function cameraProblem(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") {
    return "Your browser blocked the camera. Allow it from the address bar, then try again.";
  }
  if (name === "SecurityError") {
    return "Browsers only allow the camera on a secure address. Open this site with https (or localhost on this computer), or use photos instead.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") return "We couldn't find a camera on this device.";
  if (name === "NotReadableError") return "Another app is using the camera. Close it, then try again.";
  return "The face reader didn't load. Check your connection, then try again.";
}

type Props = {
  hair: HairKind;
  shotsTaken: number;
  onShot: (shot: Shot) => void;
  onUsePhotos: () => void;
};

export function CameraStep({ hair, shotsTaken, onShot, onUsePhotos }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const toolsRef = useRef<FaceTools | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);
  const [checks, setChecks] = useState<Check[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;

    async function open() {
      try {
        if (!window.isSecureContext) throw new DOMException("", "SecurityError");
        if (!navigator.mediaDevices) throw new DOMException("", "NotFoundError");
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } },
        });
        const video = videoRef.current;
        if (cancelled || !video) return stream.getTracks().forEach((track) => track.stop());
        video.srcObject = stream;
        await video.play();
        toolsRef.current = await loadFaceTools();
        if (!cancelled) setStatus("ready");
      } catch (error) {
        if (cancelled) return;
        setMessage(cameraProblem(error));
        setStatus("failed");
      }
    }

    void open();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [attempt]);

  useEffect(() => {
    if (status !== "ready") return;
    const { canvas } = makeCanvas(PREVIEW.width, PREVIEW.height);
    const paperBox = scaleBox(PAPER_GUIDE, canvas.width, canvas.height);
    const timer = setInterval(() => {
      const video = videoRef.current;
      if (!video?.videoWidth || !toolsRef.current) return;
      drawVideo(video, canvas);
      const pixels = pixelsOf(canvas);
      setChecks(checkFrame(pixels, findFaces(toolsRef.current, canvas), readPaper(pixels, paperBox)));
    }, CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, [status]);

  const takePhoto = async () => {
    if (!videoRef.current || !toolsRef.current) return;
    setStatus("shooting");
    setMessage("");
    try {
      onShot(await shootVideo(toolsRef.current, videoRef.current, hair));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "That photo didn't work. Try again.");
    }
    setStatus("ready");
  };

  const retry = () => {
    setMessage("");
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  const blocked = !checks.length || checks.some((check) => check.blocking);
  const nextFix = checks.find((check) => !check.ok && check.hint);
  const paperMissing = checks.some((check) => check.id === "paper" && !check.ok);

  return (
    <Compact
      mirror={
        <div className="relative aspect-3/4 -scale-x-100">
          <video
            ref={videoRef}
            muted
            playsInline
            width={FRAME.width}
            height={FRAME.height}
            aria-label="Your camera, mirrored"
            className="absolute inset-0 size-full object-cover"
          />
          <svg viewBox="0 0 75 100" className="absolute inset-0 size-full" aria-hidden="true">
            <g fill="none" stroke="#fff" strokeWidth="0.9">
              <ellipse
                cx={FACE_GUIDE.cx * 75}
                cy={FACE_GUIDE.cy * 100}
                rx={FACE_GUIDE.rx * 75}
                ry={FACE_GUIDE.ry * 100}
              />
              <rect
                x={PAPER_GUIDE.x * 75}
                y={PAPER_GUIDE.y * 100}
                width={PAPER_GUIDE.width * 75}
                height={PAPER_GUIDE.height * 100}
                strokeDasharray="3 2"
              />
            </g>
          </svg>
        </div>
      }
    >
      <StepHeading>{shotsTaken ? "Now the second photo" : "Line up your face and the paper"}</StepHeading>
      <p>
        {shotsTaken
          ? "Look away for a moment, then line up again. We compare the two to check the reading."
          : "Put your face in the oval and the paper in the dashed box."}
      </p>

      {status === "loading" && (
        <p role="status">Opening your camera and loading the face reader (34 MB on the first visit).</p>
      )}

      {status === "failed" && (
        <div className="space-y-4">
          <p role="alert" className="font-medium">
            {message}
          </p>
          <button type="button" className="button button-main" onClick={retry}>
            Try the camera again
          </button>
        </div>
      )}

      {(status === "ready" || status === "shooting") && (
        <>
          <ul className="space-y-1">
            {checks.map((check) => (
              <li key={check.id} className="flex items-baseline justify-between gap-4">
                <span>{check.label}</span>
                <span className={check.ok ? "" : "font-medium"}>{check.ok ? "Good" : "Not yet"}</span>
              </li>
            ))}
          </ul>
          <p aria-live="polite" className="min-h-[2.9em]">
            {message ||
              (nextFix
                ? nextFix.hint
                : checks.length > 0 && "Hold still and take the photo.")}
            {!message && paperMissing && !blocked && " Without paper, the undertone reading is less certain."}
          </p>
          <button
            type="button"
            className="button button-main"
            disabled={blocked || status === "shooting"}
            onClick={takePhoto}
          >
            {status === "shooting" ? "Hold still" : `Take photo ${shotsTaken + 1} of 2`}
          </button>
        </>
      )}

      <button type="button" className="button-text self-start" onClick={onUsePhotos}>
        Use photos instead
      </button>
    </Compact>
  );
}
