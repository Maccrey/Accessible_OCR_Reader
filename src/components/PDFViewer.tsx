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
import ko from '../locales/ko.json';

export default function PDFViewer({ fileUrl, currentPage, ttsIndex = -1, onLoadSuccess, onTextExtracted }: PDFViewerProps) {
    const handlePageLoadSuccess = async (page: any) => {
        try {
            const chunks: string[] = [];

            // 1. Fetch text content with marked content (MCID) included for struct tree mapping
            const textContent = await page.getTextContent({ includeMarkedContent: true });

            // Generate a Map of MCID -> text string
            const mcidMap = new Map<number, string>();
            let visualFallbackChunks: string[] = [];

            if (textContent && textContent.items) {
                let currentChunk = "";
                let lastY: number | null = null;

                for (const item of textContent.items as any[]) {
                    if (item.type === 'mcid') {
                        // Beginning of marked content sequence, or single item. We handle individual text items below which may have mcid assigned.
                        continue;
                    }

                    const str = item.str ? item.str.trim() : "";
                    if (!str) continue;

                    // If this text item is tied to an MCID, store it mapped
                    // Some pdfjs versions put mcid on the item directly if includeMarkedContent is true
                    if (item.hasMarkedContent && item.mcid !== undefined) {
                        const existing = mcidMap.get(item.mcid) || "";
                        mcidMap.set(item.mcid, existing + (existing ? " " : "") + str);
                    } else if (item.mcid !== undefined) {
                        const existing = mcidMap.get(item.mcid) || "";
                        mcidMap.set(item.mcid, existing + (existing ? " " : "") + str);
                    }

                    // --- Build visual fallback chunks just in case StructTree is missing ---
                    const currentY = item.transform ? item.transform[5] : null;
                    let isNewParagraph = false;
                    if (lastY !== null && currentY !== null) {
                        const yDiff = Math.abs(currentY - lastY);
                        if (item.height && yDiff > item.height * 1.5) {
                            isNewParagraph = true;
                        }
                    }

                    if (isNewParagraph && currentChunk) {
                        visualFallbackChunks.push(currentChunk.trim());
                        currentChunk = "";
                    }

                    if (currentChunk.length > 0 && !currentChunk.endsWith(" ")) {
                        currentChunk += " ";
                    }
                    currentChunk += str;
                    lastY = currentY;

                    const endsWithTerminator = /[.?!]["']?$/.test(currentChunk);
                    if (endsWithTerminator) {
                        visualFallbackChunks.push(currentChunk.trim());
                        currentChunk = "";
                        lastY = null;
                    }
                }

                if (currentChunk.trim().length > 0) {
                    visualFallbackChunks.push(currentChunk.trim());
                }
            }

            // 2. Try to use StructTree for logical reading order
            let usedStructTree = false;
            try {
                const structTree = await page.getStructTree();
                if (structTree) {
                    usedStructTree = true;

                    const traverseStructTree = (node: any) => {
                        if (!node) return;

                        // Check if node is an MCID (number)
                        if (typeof node === 'number') {
                            if (mcidMap.has(node)) {
                                const text = mcidMap.get(node);
                                if (text && text.trim().length > 0) {
                                    chunks.push(text.trim());
                                }
                            }
                            return;
                        }

                        // Check if node is a content item leaf
                        if (node.type === "contentItem") {
                            const mcid = node.mcid !== undefined ? node.mcid : (typeof node.id === 'number' ? node.id : null);
                            if (mcid !== null && mcidMap.has(mcid)) {
                                const text = mcidMap.get(mcid);
                                if (text && text.trim().length > 0) {
                                    chunks.push(text.trim());
                                }
                            }
                            return;
                        }

                        // Handle specific roles
                        if (node.role === 'Figure' && node.alt) {
                            chunks.push(`${ko.validation.tts_alt_text_prefix}${node.alt}`);
                        }
                        else if (node.role === 'Caption') {
                            // Extract caption text recursively from this node's MCIDs
                            const extractTextFromMCIDs = (capNode: any): string => {
                                let capText = "";
                                if (typeof capNode === 'number') {
                                    if (mcidMap.has(capNode)) {
                                        capText += mcidMap.get(capNode) + " ";
                                    }
                                } else if (capNode.type === "contentItem") {
                                    const mcid = capNode.mcid !== undefined ? capNode.mcid : (typeof capNode.id === 'number' ? capNode.id : undefined);
                                    if (mcid !== undefined && mcidMap.has(mcid)) {
                                        capText += mcidMap.get(mcid) + " ";
                                    }
                                } else if (capNode.children) {
                                    for (const child of capNode.children) {
                                        capText += extractTextFromMCIDs(child) + " ";
                                    }
                                }
                                return capText;
                            };

                            const fullCaptionText = extractTextFromMCIDs(node).trim();

                            if (fullCaptionText) {
                                chunks.push(`${ko.validation.tts_caption_prefix}${fullCaptionText}`);
                            } else if (node.alt || node.title) {
                                // Fallback to alt/title if no MCID text was found inside Caption
                                chunks.push(`${ko.validation.tts_caption_prefix}${node.alt || node.title}`);
                            }

                            // Prevent traversal of children since we already gathered them for the Caption
                            return;
                        }

                        // Traverse children
                        if (node.children) {
                            for (const child of node.children) {
                                traverseStructTree(child);
                            }
                        }
                    };

                    traverseStructTree(structTree);
                }
            } catch (e) {
                console.warn("StructTree extraction failed or not available", e);
            }

            // 3. Fallback to Visual reading order if StructTree wasn't used or returned nothing
            if (!usedStructTree || chunks.length === 0) {
                onTextExtracted(visualFallbackChunks);
            } else {
                // Post-process chunks to combine short sentences, similar to the visual logic 
                // This ensures that TTS doesn't chop up natural phrases too heavily.
                const processedLogicalChunks: string[] = [];
                let tempChunk = "";
                for (const chunk of chunks) {
                    if (tempChunk.length > 0 && !tempChunk.endsWith(" ")) {
                        tempChunk += " ";
                    }
                    tempChunk += chunk;

                    const endsWithTerminator = /[.?!]["']?$/.test(tempChunk);
                    if (endsWithTerminator || tempChunk.includes(ko.validation.tts_alt_text_prefix) || tempChunk.includes(ko.validation.tts_caption_prefix)) {
                        processedLogicalChunks.push(tempChunk.trim());
                        tempChunk = "";
                    }
                }
                if (tempChunk.trim().length > 0) {
                    processedLogicalChunks.push(tempChunk.trim());
                }

                onTextExtracted(processedLogicalChunks);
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

        if (currentActiveText && textItem.str.trim().length > 0) {
            // Normalize spaces to prevent matching failures caused by chunk space insertions
            const normalizedActiveText = currentActiveText.replace(/\s+/g, '');
            const normalizedItemStr = textItem.str.replace(/\s+/g, '');
            if (normalizedActiveText.includes(normalizedItemStr)) {
                return `<mark class="bg-blue-300 dark:bg-blue-500 rounded opacity-60 mix-blend-multiply dark:mix-blend-screen text-transparent">${textItem.str}</mark>`;
            }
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
