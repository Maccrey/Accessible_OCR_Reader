"use client";

import { useState, useEffect } from "react";
import Upload from "../components/Upload";
import AccessibilityReport from "../components/AccessibilityReport";
import { AccessibilityIssue } from "../services/accessibilityService";
import Reader from "../components/Reader";
import dynamic from 'next/dynamic';

const PDFViewer = dynamic(() => import('../components/PDFViewer'), {
  ssr: false,
  loading: () => <div className="animate-pulse w-full h-[500px] bg-zinc-200/50 dark:bg-zinc-800/50 rounded flex items-center justify-center">Loading PDF renderer...</div>
});

export default function Home() {
  const [docId, setDocId] = useState<string | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<AccessibilityIssue | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(5);

  const handleUploadSuccess = (id: string, url: string) => {
    setDocId(id);
    setFileUrl(url);
  };

  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setTotalPages(numPages);
  };

  // Web Speech API for TTS
  useEffect(() => {
    if (isPlaying) {
      const textToRead =
        currentPage === 1 && selectedIssue?.location.includes('제목')
          ? "웹 접근성 가이드라인."
          : currentPage === 1 && selectedIssue?.location.includes('이미지')
            ? "헤더 이미지 영역."
            : currentPage === 2
              ? "1. 개요. 이 문서는 시각 장애인 및 독서 장애인을 위한 PDF 접근성 준수 지침을 다룹니다."
              : `${currentPage}페이지 콘텐츠입니다.`;

      const utterance = new SpeechSynthesisUtterance(textToRead);
      utterance.lang = 'ko-KR';

      utterance.onend = () => {
        setIsPlaying(false);
      }
      window.speechSynthesis.speak(utterance);

      return () => {
        window.speechSynthesis.cancel();
      };
    } else {
      window.speechSynthesis.cancel();
    }
  }, [isPlaying, currentPage, selectedIssue]);

  const handleIssueClick = (issue: AccessibilityIssue) => {
    setSelectedIssue(issue);
    if (issue.page) {
      setCurrentPage(issue.page);
    }
  };

  const handlePrevPage = () => setCurrentPage((p) => Math.max(1, p - 1));
  const handleNextPage = () => setCurrentPage((p) => Math.min(totalPages, p + 1));
  const handlePageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    if (!isNaN(val) && val >= 1 && val <= totalPages) {
      setCurrentPage(val);
    }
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
              <div className="relative border border-white/20 dark:border-white/10 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.1)] bg-white/30 dark:bg-black/40 backdrop-blur-md p-6 flex flex-col items-center justify-between text-zinc-800 dark:text-zinc-200 overflow-hidden transition-all duration-500 min-h-[500px]">
                {/* Header & Pagination */}
                <div className="w-full flex justify-between items-center mb-4 pb-2 border-b border-zinc-200/50 dark:border-zinc-700/50">
                  <span className="text-xs font-bold bg-zinc-200/50 dark:bg-zinc-800/50 px-3 py-1 rounded shadow-sm backdrop-blur-sm">PDF Document Viewer Area</span>
                  <div className="flex items-center gap-2">
                    <button onClick={handlePrevPage} disabled={currentPage === 1} className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-50 transition">◀</button>
                    <input type="number" min={1} max={totalPages} value={currentPage} onChange={handlePageChange} className="w-12 text-center bg-white/50 dark:bg-black/50 border border-zinc-300 dark:border-zinc-600 rounded text-sm p-1" />
                    <span className="text-sm text-zinc-500 font-medium">/ {totalPages}</span>
                    <button onClick={handleNextPage} disabled={currentPage === totalPages} className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-50 transition">▶</button>
                  </div>
                </div>

                {/* Content Area */}
                <div className="flex-grow w-full bg-white/50 dark:bg-black/50 rounded-xl p-4 shadow-inner relative flex flex-col items-center justify-center transition-colors">

                  {fileUrl ? (
                    <div className="w-full h-[500px] flex items-center justify-center relative border border-zinc-200 dark:border-zinc-800 rounded">

                      {/* Real Document Render - Client Only */}
                      <div className="flex justify-center h-full w-full overflow-y-auto no-scrollbar">
                        <PDFViewer
                          fileUrl={fileUrl}
                          currentPage={currentPage}
                          onLoadSuccess={onDocumentLoadSuccess}
                        />
                      </div>

                      {/* Overlay Mock Accessibility Elements */}
                      <div className="absolute inset-0 pointer-events-none p-4 z-10 w-[380px] left-1/2 -translate-x-1/2 h-[500px] overflow-hidden">
                        {/* Playback Highlight Overlay */}
                        {isPlaying && (
                          <div className="absolute top-0 left-0 w-full h-32 bg-blue-300/40 dark:bg-blue-600/40 animate-pulse transform transition-transform duration-[3000ms] translate-y-32 blur-md mix-blend-multiply dark:mix-blend-screen"></div>
                        )}

                        {currentPage === 1 && (
                          <>
                            <div className={`absolute top-[10%] left-1/2 -translate-x-1/2 p-2 rounded-xl transition-all duration-500 w-[80%] pointer-events-auto ${selectedIssue?.location.includes('제목') ? 'ring-4 ring-red-400 bg-red-50/50 dark:bg-red-900/40 shadow-[0_0_15px_rgba(248,113,113,0.5)] animate-pulse' : 'hover:bg-blue-500/20'}`}>
                              <span className="absolute -top-4 -left-2 bg-purple-500 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm opacity-90">&lt;h1&gt;</span>
                            </div>
                            <div className={`absolute top-[30%] left-1/2 -translate-x-1/2 p-2 rounded-xl transition-all duration-500 w-[80%] h-32 pointer-events-auto ${selectedIssue?.location.includes('이미지') ? 'ring-4 ring-red-400 bg-red-50/50 dark:bg-red-900/40 shadow-[0_0_15px_rgba(248,113,113,0.5)] animate-pulse' : 'hover:bg-blue-500/20'}`}>
                              <span className={`absolute -top-4 -left-2 ${selectedIssue?.location.includes('이미지') ? 'bg-red-500' : 'bg-emerald-500'} text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm opacity-90`}>
                                &lt;img alt="{selectedIssue?.location.includes('이미지') ? '누락됨' : '접근성 로고'}"&gt;
                              </span>
                            </div>
                          </>
                        )}

                        {currentPage === 2 && (
                          <>
                            <div className={`absolute top-[10%] left-4 p-2 rounded-xl transition-all duration-500 w-[60%] pointer-events-auto ${selectedIssue?.location.includes('순서') ? 'ring-4 ring-red-400 bg-red-50/50 dark:bg-red-900/40 shadow-[0_0_15px_rgba(248,113,113,0.5)] animate-pulse' : 'hover:bg-blue-500/20'}`}>
                              <span className={`absolute -top-4 -left-2 ${selectedIssue?.location.includes('순서') ? 'bg-red-500' : 'bg-purple-500'} text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm opacity-90`}>
                                &lt;h3&gt; {selectedIssue?.location.includes('순서') && '(h2 누락 에러)'}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-zinc-400 italic font-medium">No Document Loaded</div>
                  )}
                </div>
              </div>

              {/* Right: Accessibility Report Toolpane */}
              <div>
                <AccessibilityReport docId={docId} onIssueClick={handleIssueClick} />
              </div>
            </div>

            {/* Bottom: Floating Reader Controls */}
            <Reader
              isPlaying={isPlaying}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
            />
          </div>
        )}
      </main>
    </div>
  );
}
