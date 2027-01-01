"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useDialog } from "@/lib/ui/use-dialog";
import { adjustTimer } from "@/lib/spinner/spin";

// Logic đồng hồ luyện nói (tách khỏi TimerModal ở lát G để bản Cozy dùng chung).
// Opened imperatively via the `open` prop (parent flips it true on "Start Timer" click).
export function useSpeakTimer({ open, onClose, defaultSeconds = 60, recommendedFrameworkId }) {
  const [totalSecs, setTotalSecs] = useState(defaultSeconds);
  const [remaining, setRemaining] = useState(defaultSeconds);
  const [running, setRunning] = useState(false);
  const [justFinished, setJustFinished] = useState(false);
  const [openFramework, setOpenFramework] = useState(null);
  const intervalRef = useRef(null);

  const pause = useCallback(() => {
    setRunning(false);
    clearInterval(intervalRef.current);
  }, []);

  const reset = useCallback(() => {
    pause();
    setJustFinished(false);
    setTotalSecs(defaultSeconds);
    setRemaining(defaultSeconds);
  }, [pause, defaultSeconds]);

  // Reset whenever the modal (re)opens with a new topic/question/word.
  useEffect(() => {
    if (open) {
      reset();
      setOpenFramework(recommendedFrameworkId || null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, recommendedFrameworkId]);

  useEffect(() => () => clearInterval(intervalRef.current), []);

  const start = () => {
    if (remaining <= 0) return;
    setJustFinished(false);
    setRunning(true);
    intervalRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(intervalRef.current);
          setRunning(false);
          setJustFinished(true);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
  };

  const adjust = (delta) => {
    const next = adjustTimer({ total: totalSecs, remaining, running }, delta);
    setTotalSecs(next.total);
    setRemaining(next.remaining);
  };

  const handleClose = () => {
    pause();
    onClose?.();
  };

  const dialogRef = useDialog({ open, onClose: handleClose });

  return { totalSecs, remaining, running, justFinished, openFramework, setOpenFramework, start, pause, reset, adjust, handleClose, dialogRef };
}
