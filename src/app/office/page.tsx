"use client";

import { useEffect, useState, useCallback } from "react";
import { Job } from "@/types";
import VirtualOffice from "@/components/VirtualOffice";
import { Header } from "@/components/Header";

export default function OfficePage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loaded, setLoaded] = useState(false);

  const fetchJobs = useCallback(async () => {
    const res = await fetch("/api/jobs");
    if (res.ok) setJobs(await res.json());
    setLoaded(true);
  }, []);

  useEffect(() => {
    fetchJobs();
    const id = setInterval(fetchJobs, 3000);
    return () => clearInterval(id);
  }, [fetchJobs]);

  const running = jobs.filter((j) => j.status === "running").length;
  const queued = jobs.filter((j) => j.status === "queued").length;

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        breadcrumb="Virtual Office"
        actions={
          <>
            {running > 0 && (
              <span className="flex items-center gap-1.5 text-blue-400">
                <span className="w-2 h-2 rounded-full bg-blue-400 pulse-dot" />
                {running} working
              </span>
            )}
            {queued > 0 && <span className="text-yellow-500">{queued} queued</span>}
          </>
        }
      />

      <main className="flex-1 flex flex-col items-center justify-center py-12 px-6">
        {!loaded ? (
          <div className="text-gray-600 text-sm">Loading office...</div>
        ) : (
          <>
            <VirtualOffice jobs={jobs} />
            <p className="mt-6 text-xs text-gray-600 font-mono tracking-wide">
              Live view · refreshes every 3s
            </p>
          </>
        )}
      </main>
    </div>
  );
}
