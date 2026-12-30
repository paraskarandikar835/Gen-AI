import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL;

export default function ServerWake() {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    const timer = setTimeout(() => setStatus("waking"), 2000);
    fetch(`${API}/health`)
      .then((res) => setStatus(res.ok ? "ready" : "error"))
      .catch(() => setStatus("error"))
      .finally(() => clearTimeout(timer));
    return () => clearTimeout(timer);
  }, []);

  if (status === "waking")
    return <p>Waking up the server. This can take about a minute…</p>;
  if (status === "error")
    return <p>Couldn't reach the server. Please refresh.</p>;
  return null;
}