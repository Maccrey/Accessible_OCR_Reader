"use client";

import { useState, useEffect } from "react";
import Upload from "../components/Upload";
import AccessibilityReport from "../components/AccessibilityReport";
import { AccessibilityIssue } from "../services/accessibilityService";
import Reader from "../components/Reader";
import dynamic from 'next/dynamic';
import ko from '../locales/ko.json';

const PDFViewer = dynamic(() => import('../components/PDFViewer'), {
  ssr: false,
  loading: () => <div className="animate-pulse w-full h-[500px] bg-zinc-200/50 dark:bg-zinc-800/50 rounded flex items-center justify-center">Loading PDF renderer...</div>
});

/** PDF 텍스트에서 nbsp 및 불안정한 특수문자와 연속 공백을 정리한다. */
const cleanNbsp = (text: string): string =>
  text
    .replace(/&amp;nbsp;/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u25a0-\u25ff]/g, ' ')
    .replace(/\ufffd/g, ' ')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/ {2,}/g, ' ')
    .trim();

const stripTtsSpeechPrefixes = (text: string): string => {
  const prefixes = [
    ko.validation.tts_alt_text_prefix,
    ko.validation.tts_list_prefix,
  ].filter(Boolean);

  for (const prefix of prefixes) {
    if (text.startsWith(prefix)) {
      return text.substring(prefix.length).trim();
    }
  }

  return text;
};

export default function Home() {
  const [docId, setDocId] = useState<string | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<AccessibilityIssue | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(5);
  const [ttsIndex, setTtsIndex] = useState<number>(-1);
  const [ttsSpeed, setTtsSpeed] = useState<number>(1.0);
  const [extractedText, setExtractedText] = useState<string[]>([]);

  const handleUploadSuccess = (id: string, url: string) => {
    setDocId(id);
    setFileUrl(url);
  };

  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setTotalPages(numPages);
  };

  const handleTextExtracted = (textArray: string[]) => {
    setExtractedText(textArray);
    (window as any).__globalExtractedText = textArray;
  };

  // Keyboard Navigation for TTS reading
  useEffect(() => {
    if (!isPlaying) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setTtsIndex((prev) => Math.min(prev + 1, Math.max(0, extractedText.length - 1)));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setTtsIndex((prev) => Math.max(0, prev - 1));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, extractedText.length]);

  // Web Speech API for TTS sequentially reading extracted text
  useEffect(() => {
    if (!isPlaying) {
      window.speechSynthesis.cancel();
      setTtsIndex(-1);
      return;
    }

    if (extractedText.length === 0) {
      if (ttsIndex === 0) {
        setIsPlaying(false);
        setTtsIndex(-1);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(`${currentPage}페이지 콘텐츠입니다.`);
      utterance.lang = 'ko-KR';
      utterance.onend = () => {
        setIsPlaying(false);
        setTtsIndex(-1);
      };
      setTtsIndex(0);
      window.speechSynthesis.speak(utterance);
      return () => window.speechSynthesis.cancel();
    }

    if (ttsIndex === -1) {
      setTtsIndex(0);
      return;
    }

    if (ttsIndex >= extractedText.length) {
      setIsPlaying(false);
      setTtsIndex(-1);
      return;
    }

    const textToRead = stripTtsSpeechPrefixes(cleanNbsp(extractedText[ttsIndex] || ""));

    const utterance = new SpeechSynthesisUtterance(textToRead);
    utterance.lang = 'ko-KR';
    utterance.rate = ttsSpeed;

    utterance.onend = () => {
      if (isAutoPlaying) {
        setTtsIndex(prev => prev + 1);
      }
    };

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [isPlaying, currentPage, ttsIndex, isAutoPlaying, ttsSpeed]);

  const handleIssueClick = (issue: AccessibilityIssue) => {
    setSelectedIssue(issue);
    if (issue.page) {
      setCurrentPage(issue.page);
    }
  };

  const handlePrevPage = () => {
    setCurrentPage((p) => Math.max(1, p - 1));
    setIsPlaying(false);
  };
  const handleNextPage = () => {
    setCurrentPage((p) => Math.min(totalPages, p + 1));
    setIsPlaying(false);
  };
  const handlePageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    if (!isNaN(val) && val >= 1 && val <= totalPages) {
      setCurrentPage(val);
      setIsPlaying(false);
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 flex-grow items-stretch">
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
                      <div className="flex justify-center h-full w-full overflow-y-auto no-scrollbar focus:outline-none" tabIndex={0} aria-label="PDF 문서 컨트롤 영역">
                        <PDFViewer
                          fileUrl={fileUrl}
                          currentPage={currentPage}
                          ttsIndex={ttsIndex}
                          onLoadSuccess={onDocumentLoadSuccess}
                          onTextExtracted={handleTextExtracted}
                        />
                      </div>

                      {/* Overlays / Reader Indicators */}
                      <div className="absolute inset-0 pointer-events-none p-4 z-10 w-[380px] left-1/2 -translate-x-1/2 h-[500px] overflow-hidden">

                        {/* Status badge for extracted content sizes if playing */}
                        {isPlaying && extractedText.length > 0 && ttsIndex >= 0 && (() => {
                          const isAltText = extractedText[ttsIndex]?.startsWith('이미지, ');
                          return (
                            <div className={`absolute top-2 right-2 text-white text-xs px-2 py-1 rounded shadow-md opacity-80 backdrop-blur-md z-20 transition-all duration-300 ${isAltText ? 'bg-red-600' : 'bg-indigo-600'}`}>
                              {isAltText ? '🖼 이미지 설명: ' : '읽고 있는 요소: '}{ttsIndex + 1} / {extractedText.length}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  ) : (
                    <div className="text-zinc-400 italic font-medium">No Document Loaded</div>
                  )}
                </div>
              </div>

              {/* Right: Accessibility Report & Subtitle UI */}
              <div className="flex flex-col h-full gap-0">
                {/* Top 50%: Accessibility Report */}
                <div className="h-1/2 min-h-0 overflow-hidden pb-1">
                  <AccessibilityReport docId={docId} onIssueClick={handleIssueClick} />
                </div>

                {/* Bottom 50%: Cinema-style Subtitle UI */}
                <div className="h-1/2 min-h-0 bg-zinc-900/90 dark:bg-black/90 border border-zinc-800 rounded-xl shadow-2xl flex flex-col items-center justify-center relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 to-indigo-600 opacity-50"></div>

                  {/* Subtle decorative background glow */}
                  <div className="absolute inset-0 bg-blue-500/5 mix-blend-screen pointer-events-none"></div>

                  <div className="relative z-10 w-full flex-grow flex items-center justify-center text-center overflow-hidden">
                    {extractedText.length > 0 && ttsIndex >= 0 ? (
                      (() => {
                        const rawText = cleanNbsp(extractedText[ttsIndex] || "");
                        const isAltText = rawText.startsWith(ko.validation.tts_alt_text_prefix);
                        const displayText = isAltText
                          ? rawText.replace(ko.validation.tts_alt_text_prefix, '[이미지] ')
                          : rawText;

                        // Dynamic font size heuristic to fit box without overflowing
                        const getFontSize = (len: number) => {
                          if (len < 15) return "text-4xl sm:text-5xl md:text-6xl";
                          if (len < 35) return "text-3xl sm:text-4xl md:text-5xl";
                          if (len < 70) return "text-2xl sm:text-3xl md:text-4xl";
                          if (len < 130) return "text-xl sm:text-2xl md:text-3xl";
                          if (len < 200) return "text-lg sm:text-xl md:text-2xl";
                          return "text-base sm:text-lg md:text-xl";
                        };

                        return (
                          <div className="w-full h-full overflow-y-auto custom-scrollbar flex items-center justify-center p-2">
                            <p className={`${getFontSize(displayText.length)} font-black tracking-tight text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] leading-snug break-keep transition-all duration-300`}>
                              {displayText}
                            </p>
                          </div>
                        );
                      })()
                    ) : (
                      <p className="text-zinc-600 text-lg italic opacity-50">
                        낭독을 시작하면 자막이 이곳에 표시됩니다.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom: Floating Reader Controls */}
            <Reader
              isPlaying={isPlaying}
              speed={ttsSpeed}
              onPlay={() => { setIsPlaying(true); setIsAutoPlaying(true); }}
              onPause={() => setIsPlaying(false)}
              onSpeedChange={setTtsSpeed}
            />
          </div>
        )}
      </main>
    </div>
  );
}
