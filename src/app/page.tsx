"use client";

import { useState } from "react";
import Upload from "../components/Upload";
import AccessibilityReport from "../components/AccessibilityReport";
import Reader from "../components/Reader";

export default function Home() {
  const [docId, setDocId] = useState<string | null>(null);

  const handleUploadSuccess = (id: string) => {
    setDocId(id);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-zinc-900">
      <main className="flex min-h-screen w-full flex-col py-16 px-8 sm:px-16 bg-white dark:bg-black">
        {/* Header Section */}
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <h1 className="text-2xl font-bold tracking-tight text-black dark:text-zinc-50">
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
              <div className="border border-zinc-200 dark:border-zinc-800 rounded shadow-inner p-4 flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                PDF Document Viewer Area
              </div>

              {/* Right: Accessibility Report Toolpane */}
              <div>
                <AccessibilityReport docId={docId} />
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
