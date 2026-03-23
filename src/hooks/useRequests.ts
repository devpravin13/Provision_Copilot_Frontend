import { useState, useEffect, useCallback } from "react";
import { getAllRequests, type AdminRequest } from "../api/requests";
import { usePolling } from "./usePolling";

export function useRequests() {
  const [requests, setRequests]   = useState<AdminRequest[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);

  const fetch = useCallback(async () => {
    try {
      const data = await getAllRequests();
      setRequests(data);
      setError(null);
    } catch {
      setError("Failed to load requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);
  usePolling(fetch, 15_000);

  return { requests, loading, error, refetch: fetch };
}