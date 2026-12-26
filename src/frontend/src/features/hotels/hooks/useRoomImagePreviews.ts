import { useEffect, useRef, useState } from "react";

export function useRoomImagePreviews() {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  function clearPreviews() {
    previews.forEach((url) => URL.revokeObjectURL(url));
    setFiles([]);
    setPreviews([]);
    if (inputRef.current) inputRef.current.value = "";
  }

  return {
    files,
    setFiles,
    previews,
    setPreviews,
    error,
    setError,
    inputRef,
    clearPreviews,
  };
}
