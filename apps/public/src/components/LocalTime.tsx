"use client";
import { useEffect, useState } from "react";

export default function LocalTime({ iso, timeOnly = false }: { iso: string; timeOnly?: boolean }) {
  const [label, setLabel] = useState("");

  useEffect(() => {
    const d = new Date(iso);
    setLabel(
      timeOnly
        ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : d.toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
    );
  }, [iso, timeOnly]);

  return <time dateTime={iso}>{label || "\u00a0"}</time>;
}
