"use client";

import { useState } from "react";
import Upload from "../components/Upload";
import AccessibilityReport from "../components/AccessibilityReport";
import { AccessibilityIssue } from "../services/accessibilityService";
import Reader from "../components/Reader";

export default function Home() {
  const [docId, setDocId] = useState<string | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<AccessibilityIssue | null>(null);

  const handleUploadSuccess = (id: string) => {
    setDocId(id);
  };

  const handleIssueClick = (issue: AccessibilityIssue) => {
    setSelectedIssue(issue);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center font-sans overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-cyan-50 dark:from-zinc-900 dark:via-black dark:to-zinc-900">

      {/* Decorative Blur Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-400/30 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob"></div>
      <div className="absolute top-[20%] right-[-10%] w-96 h-96 bg-purple-400/30 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob animation-delay-2000"></div>
      <div className="absolute bottom-[-20%] left-[20%] w-96 h-96 bg-pink-400/30 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob animation-delay-4000"></div>

      <main className="relative z-10 flex min-h-screen w-full flex-col py-16 px-8 sm:px-16">
        {/* Header Section */}
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-zinc-200/50 dark:border-zinc-800/50">
          <h1 className="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400">
            Accessible OCR Reader
          </h1>
        </div>

        {!docId ? (
          // 1. Upload View (MVP 1)
          <div className="flex flex-col items-center justify-center flex-grow">
            <p className="max-w-md text-lg leading-8 text-zinc-600 dark:text-zinc-400 mb-8 text-center">
              PDF 원본 파일 또는 스캔 이미지를 등록하여 접근성을 검사합니다.
            </p>
            <div className="w-full max-w-sm">
              <Upload onUploadSuccess={handleUploadSuccess} />
            </div>
          </div>
        ) : (
          // 2. Report & Reader View (MVP 2/Phase 4)
          <div className="flex flex-col flex-grow gap-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 flex-grow">
              {/* Left: Original Viewer Area (Placeholder) */}
              <div className="relative border border-white/20 dark:border-white/10 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.1)] bg-white/30 dark:bg-black/40 backdrop-blur-md p-8 flex flex-col items-center justify-center text-zinc-500 overflow-hidden transition-all duration-500">
                <div className="absolute top-4 left-4 bg-zinc-200/50 dark:bg-zinc-800/50 px-3 py-1 rounded text-xs font-bold shadow-sm backdrop-blur-sm">
                  PDF Document Viewer Area
                </div>

                {/* Mock Highlighting Visualization */}
                {selectedIssue ? (
                  <div className="w-full max-w-sm p-6 border-2 border-red-400 bg-red-50/20 dark:bg-red-900/10 rounded-xl shadow-[0_0_20px_rgba(248,113,113,0.4)] transform scale-105 transition-all duration-500 animate-pulse">
                    <p className="text-center font-bold text-red-500 dark:text-red-400 mb-2">
                      {selectedIssue.page}페이지 오류 위치 포커스됨
                    </p>
                    <div className="h-32 bg-zinc-200 dark:bg-zinc-700 rounded mb-2 w-full flex items-center justify-center overflow-hidden">
                      <span className="text-sm font-semibold text-zinc-500 dark:text-zinc-400">{selectedIssue.location}</span>
                    </div>
                  </div>
                ) : (
                  <div className="w-full max-w-sm p-6 border-2 border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 rounded-xl transition-all duration-500">
                    <p className="text-center font-medium text-zinc-400 mb-2">
                      문서가 로드되었습니다.
                    </p>
                    <div className="h-32 bg-zinc-200/50 dark:bg-zinc-700/50 rounded mb-2 w-full"></div>
                  </div>
                )}
              </div>

              {/* Right: Accessibility Report Toolpane */}
              <div>
                <AccessibilityReport docId={docId} onIssueClick={handleIssueClick} />
              </div>
            </div>

            {/* Bottom: Floating Reader Controls */}
            <Reader />
          </div>
        )}
      </main>
    </div>
  );
}
