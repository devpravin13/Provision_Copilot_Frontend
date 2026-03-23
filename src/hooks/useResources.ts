import { useState, useEffect, useCallback } from "react";
import { getResources, getPendingDeletions, type ResourceRow, type DeletionRow } from "../api/resources";
import { usePolling } from "./usePolling";

export function useResources() {
  const [resources, setResources]   = useState<ResourceRow[]>([]);
  const [deletions, setDeletions]   = useState<DeletionRow[]>([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState<string | null>(null);

  const fetch = useCallback(async () => {
    try {
      const [res, del] = await Promise.all([
        getResources(),
        getPendingDeletions(),
      ]);
      setResources(Array.isArray(res) ? res : []);
      setDeletions(Array.isArray(del) ? del : []);
      setError(null);
    } catch {
      setError("Failed to load resources.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);
  usePolling(fetch, 15_000);

  return { resources, deletions, loading, error, refetch: fetch };
}