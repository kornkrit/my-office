"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { Job } from "@/types";
import NewJobForm from "@/components/NewJobForm";
import { ArrowLeft, AlertCircle } from "lucide-react";

export default function CreateJobPage() {
  const router = useRouter();

  function handleJobCreated(job: Job) {
    // Redirect to job details or back to dashboard
    router.push("/jobs");
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-950">
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-4">
          <Link
            href="/"
            className="p-2 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors"
            title="Back to dashboard"
          >
            <ArrowLeft size={18} />
          </Link>
          <h1 className="text-lg font-semibold text-white">Create Manual Job</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto w-full px-6 py-8">
        <div className="mb-8 p-4 rounded-lg bg-yellow-900/20 border border-yellow-800/50 flex gap-3">
          <AlertCircle size={18} className="text-yellow-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-yellow-600">
            <p className="font-medium mb-1">Manual jobs are for testing &amp; debugging.</p>
            <p>For cross-company work, use <Link href="/sirikorn" className="underline hover:text-yellow-500">Directives</Link> to let Sirikorn orchestrate.</p>
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-6">
            New Job
          </h2>
          <NewJobForm onJobCreated={handleJobCreated} />
        </div>

        <div className="mt-8 pt-8 border-t border-gray-800">
          <div className="grid grid-cols-3 gap-4 text-xs">
            <Link
              href="/"
              className="p-3 rounded-lg bg-gray-800/50 text-gray-400 hover:bg-gray-800 hover:text-gray-200 transition-colors text-center"
            >
              Dashboard
            </Link>
            <Link
              href="/sirikorn"
              className="p-3 rounded-lg bg-gray-800/50 text-gray-400 hover:bg-gray-800 hover:text-gray-200 transition-colors text-center"
            >
              Directives
            </Link>
            <Link
              href="/jobs"
              className="p-3 rounded-lg bg-gray-800/50 text-gray-400 hover:bg-gray-800 hover:text-gray-200 transition-colors text-center"
            >
              All Jobs
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
