"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Job } from "@/types";
import VirtualOffice from "@/components/VirtualOffice";
import { BotIcon, LayoutDashboard, Users, Workflow, Crown } from "lucide-react";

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
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
              <BotIcon size={18} className="text-white" />
            </div>
            <span className="font-semibold text-white text-lg">AI Agent Office</span>
            <span className="text-gray-600 text-sm ml-1">/ Virtual Office</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            {running > 0 && (
              <span className="flex items-center gap-1.5 text-blue-400">
                <span className="w-2 h-2 rounded-full bg-blue-400 pulse-dot" />
                {running} working
              </span>
            )}
            {queued > 0 && (
              <span className="text-yellow-500">{queued} queued</span>
            )}
            <Link
              href="/"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors text-sm"
            >
              <LayoutDashboard size={14} />
              Dashboard
            </Link>
            <Link
              href="/agents"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors text-sm"
            >
              <Users size={14} />
              Agents
            </Link>
            <Link
              href="/sirikorn"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors text-sm"
            >
              <Crown size={14} />
              Sirikorn
            </Link>
            <Link
              href="/features"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors text-sm"
            >
              <Workflow size={14} />
              Features
            </Link>
          </div>
        </div>
      </header>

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
