"use client";

import React from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

// Configure Web Worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

declare global {
    interface Window {
        __globalExtractedText?: string[];
    }
}

interface PDFViewerProps {
    fileUrl: string;
    currentPage: number;
    ttsIndex?: number;
    onLoadSuccess: (info: { numPages: number }) => void;
    onTextExtracted: (textArray: string[]) => void;
}

export default function PDFViewer({ fileUrl, currentPage, ttsIndex = -1, onLoadSuccess, onTextExtracted }: PDFViewerProps) {
    const handlePageLoadSuccess = async (page: any) => {
        try {
            const textContent = await page.getTextContent();
            if (textContent && textContent.items) {
                const chunks: string[] = [];
                let currentChunk = "";
                let lastY: number | null = null;

                for (const item of textContent.items as any[]) {
                    const str = item.str.trim();
                    if (!str) continue;

                    const currentY = item.transform ? item.transform[5] : null;
                    let isNewParagraph = false;

                    if (lastY !== null && currentY !== null) {
                        const yDiff = Math.abs(currentY - lastY);
                        // Heuristic: if vertical position jumps significantly more than line height, it's a new block
                        if (item.height && yDiff > item.height * 1.5) {
                            isNewParagraph = true;
                        }
                    }

                    if (isNewParagraph && currentChunk) {
                        chunks.push(currentChunk.trim());
                        currentChunk = "";
                    }

                    if (currentChunk.length > 0 && !currentChunk.endsWith(" ")) {
                        currentChunk += " ";
                    }
                    currentChunk += str;
                    lastY = currentY;

                    // Group by sentence ending terminators
                    const endsWithTerminator = /[.?!]["']?$/.test(currentChunk);
                    if (endsWithTerminator) {
                        chunks.push(currentChunk.trim());
                        currentChunk = "";
                        lastY = null;
                    }
                }

                if (currentChunk.trim().length > 0) {
                    chunks.push(currentChunk.trim());
                }

                onTextExtracted(chunks);
            }
        } catch (e) {
            console.error("Failed to extract PDF text", e);
            onTextExtracted([]);
        }
    };

    const textRenderer = (textItem: any) => {
        // Because we filtered empty space items in onTextExtracted, the indices won't match 1:1 natively.
        // A simple approach is highlighting anything that exact matches our currently spoken string segment,
        // or passing enough data to keep track of the text layer index mapping.
        const currentActiveText = window.__globalExtractedText ? window.__globalExtractedText[ttsIndex] : null;

        if (currentActiveText && textItem.str.trim().length > 0 && currentActiveText.includes(textItem.str.trim())) {
            return `<mark class="bg-blue-300 dark:bg-blue-500 rounded opacity-60 mix-blend-multiply dark:mix-blend-screen text-transparent">${textItem.str}</mark>`;
        }

        return textItem.str;
    };

    return (
        <Document file={fileUrl} onLoadSuccess={onLoadSuccess} className="flex justify-center">
            <Page
                pageNumber={currentPage}
                width={380}
                onLoadSuccess={handlePageLoadSuccess}
                customTextRenderer={textRenderer}
            />
        </Document>
    );
}
