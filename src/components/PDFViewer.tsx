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
            console.log("PDFJS_DUMP:", JSON.stringify(textContent.items.filter((i: any) => i.str !== ' ').slice(0, 30)));

            // Generate a Map of MCID (string or number) -> text string
            const mcidMap = new Map<string | number, string>();
            let visualFallbackChunks: string[] = [];
            let currentMcidStack: (string | number)[] = [];

            if (textContent && textContent.items) {
                let currentChunk = "";
                let lastY: number | null = null;
                const UNKNOWN_MARKER = 'UNKNOWN_MARKER';

                for (const item of textContent.items as any[]) {
                    // Handle PDF.js marked content stream tokens
                    if (item.type === 'beginMarkedContent' || item.type === 'beginMarkedContentProps') {
                        let activeMcidId: string | number | null = item.mcid !== undefined ? item.mcid : null;
                        if (activeMcidId === null && item.id !== undefined) {
                            activeMcidId = item.id;
                        }
                        currentMcidStack.push(activeMcidId !== null ? activeMcidId : UNKNOWN_MARKER);
                        continue;
                    } else if (item.type === 'endMarkedContent') {
                        currentMcidStack.pop();
                        continue;
                    }

                    const str = item.str ? item.str.trim() : "";
                    if (!str) continue;

                    // Support mapping to both direct items and the wrapper context
                    let matchedIds: (string | number)[] = [];
                    if (item.mcid !== undefined) {
                        matchedIds.push(item.mcid);
                    }
                    if (item.id !== undefined) {
                        matchedIds.push(item.id);
                    }

                    if (matchedIds.length === 0) {
                        for (let i = currentMcidStack.length - 1; i >= 0; i--) {
                            if (currentMcidStack[i] !== UNKNOWN_MARKER) {
                                matchedIds.push(currentMcidStack[i]);
                                break;
                            }
                        }
                    }

                    for (const activeId of matchedIds) {
                        const existing = mcidMap.get(activeId) || "";
                        mcidMap.set(activeId, existing + (existing ? " " : "") + str);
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

                    const addChunk = (newText: string) => {
                        if (!newText) return;
                        chunks.push(newText);
                    };

                    const traverseStructTree = (node: any) => {
                        if (!node) return;

                        // 1. Skip Artifacts (Background/decorative elements)
                        if (node.role === 'Artifact') {
                            return;
                        }

                        // Helper function to extract all MCID text deeply from this node's children
                        const extractTextFromMCIDs = (capNode: any): string => {
                            let capText = "";
                            if (!capNode) return capText;

                            if (typeof capNode === 'number' || typeof capNode === 'string') {
                                if (mcidMap.has(capNode)) {
                                    capText += mcidMap.get(capNode) + " ";
                                }
                            } else if (capNode.type === "contentItem" || capNode.type === "content") {
                                const mcid = capNode.mcid !== undefined ? capNode.mcid : capNode.id;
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

                        // Check if node is an MCID (number or string natively)
                        if (typeof node === 'number' || typeof node === 'string') {
                            const text = mcidMap.has(node) ? mcidMap.get(node) : "";
                            if (text && text.trim().length > 0) {
                                addChunk(text.trim());
                            }
                            return;
                        }

                        // Check if node is a content item leaf
                        if (node.type === "contentItem" || node.type === "content") {
                            const mcid = node.mcid !== undefined ? node.mcid : node.id;
                            if (mcid !== undefined && mcid !== null) {
                                const text = mcidMap.has(mcid) ? mcidMap.get(mcid) : "";
                                if (text && text.trim().length > 0) {
                                    addChunk(text.trim());
                                }
                            }
                            return;
                        }

                        // Handle specific structural roles
                        if (node.role === 'Figure') {
                            if (node.alt) {
                                addChunk(`${ko.validation.tts_alt_text_prefix}${node.alt}`);
                            }
                            return;
                        }
                        else if (node.role === 'Caption') {
                            const fullCaptionText = extractTextFromMCIDs(node).trim();
                            if (fullCaptionText) {
                                addChunk(`${ko.validation.tts_caption_prefix}${fullCaptionText}`);
                            } else if (node.alt || node.title) {
                                addChunk(`${ko.validation.tts_caption_prefix}${node.alt || node.title}`);
                            }
                            return;
                        }
                        else if (node.role && /^H[1-6]$/.test(node.role)) {
                            // Headings: H1, H2, H3, H4, H5, H6
                            const level = node.role.substring(1);
                            const headingText = extractTextFromMCIDs(node).trim();
                            if (headingText) {
                                addChunk(`${ko.validation.tts_heading_prefix.replace('{level}', level)}${headingText}`);
                            }
                            return;
                        }
                        else if (node.role === 'Table') {
                            // Table
                            addChunk(ko.validation.tts_table_prefix.trim());
                            // Fall through to traverse the table's children (TR, TH, TD, cell contents)
                            if (node.children) {
                                for (const child of node.children) {
                                    traverseStructTree(child);
                                }
                            }
                            return;
                        }
                        else if (node.role === 'Formula') {
                            // Formula
                            const formulaText = extractTextFromMCIDs(node).trim();
                            if (formulaText) {
                                addChunk(`${ko.validation.tts_formula_prefix}${formulaText}`);
                            } else if (node.alt) {
                                addChunk(`${ko.validation.tts_formula_prefix}${node.alt}`);
                            }
                            return;
                        }
                        else if (node.role === 'Form') {
                            // Form Field
                            const formText = extractTextFromMCIDs(node).trim();
                            if (formText) {
                                addChunk(`${ko.validation.tts_form_prefix}${formText}`);
                            } else if (node.alt || node.title) {
                                addChunk(`${ko.validation.tts_form_prefix}${node.alt || node.title}`);
                            }
                            return;
                        }
                        else if (node.role === 'Note') {
                            // Note
                            const noteText = extractTextFromMCIDs(node).trim();
                            if (noteText) {
                                addChunk(`${ko.validation.tts_note_prefix}${noteText}`);
                            }
                            return;
                        }
                        else if (node.role === 'Reference') {
                            // Reference
                            const refText = extractTextFromMCIDs(node).trim();
                            if (refText) {
                                addChunk(`${ko.validation.tts_reference_prefix}${refText}`);
                            }
                            return;
                        }
                        else if (node.role === 'P' || node.role === 'Div' || node.role === 'Sect' || node.role === 'Document' || node.role === 'Part' || node.role === 'Art' || !node.role) {
                            // Standard Paragraphs, Sections, Documents, non-roles, etc.
                        }
                        else if (node.role === 'L') {
                            // List
                            addChunk(ko.validation.tts_list_prefix.trim());
                            if (node.children) {
                                for (const child of node.children) {
                                    traverseStructTree(child);
                                }
                            }
                            return;
                        }
                        else if (node.role === 'LI' || node.role === 'LBody' || node.role === 'Lbl') {
                            // List Items
                        }
                        else if (node.role === 'TR' || node.role === 'TH' || node.role === 'TD') {
                            // Table elements 
                        }

                        // Traverse children (default for non-overridden roles like P, Div, Sect, etc)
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
                    const hasPrefix = (prefix: string) => prefix && prefix.length > 0 && tempChunk.includes(prefix);

                    if (endsWithTerminator ||
                        hasPrefix(ko.validation.tts_alt_text_prefix) ||
                        hasPrefix(ko.validation.tts_caption_prefix) ||
                        hasPrefix(ko.validation.tts_list_prefix)) {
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

            if (currentActiveText.startsWith(ko.validation.tts_alt_text_prefix)) {
                // Image Alt text reading: We want a red highlight.
                // Note: The on-screen text won't contain "이미지, ", so we strip it for the visual comparison.
                const prefixLength = ko.validation.tts_alt_text_prefix.replace(/\s+/g, '').length;
                const pureAltText = normalizedActiveText.substring(prefixLength);

                if (pureAltText.includes(normalizedItemStr) || normalizedItemStr.includes(pureAltText)) {
                    return `<mark class="bg-red-300 dark:bg-red-600 rounded opacity-60 mix-blend-multiply dark:mix-blend-screen text-transparent">${textItem.str}</mark>`;
                }
            } else if (normalizedActiveText.includes(normalizedItemStr)) {
                // Standard text reading: Blue highlight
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
