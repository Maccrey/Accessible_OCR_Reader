"use client";

import { useState } from "react";
import Upload from "../components/Upload";
import AccessibilityReport from "../components/AccessibilityReport";
import { AccessibilityIssue } from "../services/accessibilityService";
import Reader from "../components/Reader";

export default function Home() {
  const [docId, setDocId] = useState<string | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<AccessibilityIssue | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = 5;

  const handleUploadSuccess = (id: string) => {
    setDocId(id);
  };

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
                <div className="flex-grow w-full bg-white/50 dark:bg-black/50 rounded-xl p-8 shadow-inner relative overflow-hidden flex flex-col gap-8 transition-colors">
                  {/* Playback Highlight Overlay */}
                  {isPlaying && (
                    <div className="absolute top-0 left-0 w-full h-32 bg-blue-300/20 dark:bg-blue-600/20 animate-pulse pointer-events-none transform transition-transform duration-[3000ms] translate-y-16"></div>
                  )}

                  {currentPage === 1 && (
                    <>
                      <div className={`relative p-4 rounded-xl transition-all duration-500 ${selectedIssue?.location.includes('제목') ? 'ring-4 ring-red-400 bg-red-50/30 dark:bg-red-900/20 shadow-[0_0_15px_rgba(248,113,113,0.3)] animate-pulse' : 'hover:bg-white/40 dark:hover:bg-white/5'}`}>
                        <span className="absolute -top-3 -left-3 bg-purple-500 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm">&lt;h1&gt;</span>
                        <h1 className={`text-4xl font-extrabold text-indigo-900 dark:text-indigo-100 transition-colors duration-500 ${isPlaying ? 'text-blue-600 dark:text-blue-400' : ''}`}>웹 접근성 가이드라인</h1>
                      </div>
                      <div className={`relative p-4 rounded-xl transition-all duration-500 ${selectedIssue?.location.includes('이미지') ? 'ring-4 ring-red-400 bg-red-50/30 dark:bg-red-900/20 shadow-[0_0_15px_rgba(248,113,113,0.3)] animate-pulse' : 'hover:bg-white/40 dark:hover:bg-white/5'}`}>
                        <span className={`absolute -top-3 -left-3 ${selectedIssue?.location.includes('이미지') ? 'bg-red-500' : 'bg-emerald-500'} text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm`}>
                          &lt;img alt="{selectedIssue?.location.includes('이미지') ? '누락됨' : '접근성 로고'}"&gt;
                        </span>
                        <div className="w-full h-48 bg-zinc-200/80 dark:bg-zinc-700/80 rounded-xl flex items-center justify-center text-zinc-500 dark:text-zinc-400 font-medium border border-dashed border-zinc-400 dark:border-zinc-500">
                          [헤더 이미지 영역]
                        </div>
                      </div>
                    </>
                  )}

                  {currentPage === 2 && (
                    <>
                      <div className={`relative p-4 rounded-xl transition-all duration-500 flex flex-col gap-3 ${selectedIssue?.location.includes('순서') ? 'ring-4 ring-red-400 bg-red-50/30 dark:bg-red-900/20 shadow-[0_0_15px_rgba(248,113,113,0.3)] animate-pulse' : 'hover:bg-white/40 dark:hover:bg-white/5'}`}>
                        <span className={`absolute -top-3 -left-3 ${selectedIssue?.location.includes('순서') ? 'bg-red-500' : 'bg-purple-500'} text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm`}>
                          &lt;h3&gt; {selectedIssue?.location.includes('순서') && '(h2 누락 에러)'}
                        </span>
                        <h3 className={`text-2xl font-bold transition-colors duration-500 ${isPlaying ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-800 dark:text-zinc-200'}`}>1. 개요</h3>
                        <p className={`text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed transition-colors duration-500 ${isPlaying ? 'text-blue-500 dark:text-blue-300 font-medium' : ''}`}>
                          이 문서는 시각 장애인 및 독서 장애인을 위한 PDF 접근성 준수 지침을 다룹니다.<br />
                          스크린 리더가 올바르게 문서를 해석할 수 있도록 논리적인 태그 구조가 필요합니다.
                        </p>
                      </div>
                    </>
                  )}

                  {currentPage > 2 && (
                    <div className="flex-grow flex items-center justify-center text-zinc-400 dark:text-zinc-500 italic text-lg">
                      {currentPage}페이지 콘텐츠 (데이터 샘플 비어있음)
                    </div>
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
