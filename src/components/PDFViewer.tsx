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

            // Generate a Map of MCID -> text string
            const mcidMap = new Map<number, string>();
            let visualFallbackChunks: string[] = [];
            let currentMcidStack: number[] = [];

            if (textContent && textContent.items) {
                let currentChunk = "";
                let lastY: number | null = null;

                for (const item of textContent.items as any[]) {
                    // Handle PDF.js marked content stream tokens
                    if (item.type === 'beginMarkedContent' || item.type === 'beginMarkedContentProps') {
                        let activeMcid = item.mcid !== undefined ? item.mcid : null;
                        if (activeMcid === null && typeof item.id === 'number') {
                            activeMcid = item.id;
                        } else if (activeMcid === null && typeof item.id === 'string') {
                            const match = item.id.match(/mcid(\d+)/i);
                            if (match) activeMcid = parseInt(match[1], 10);
                        }
                        currentMcidStack.push(activeMcid !== null ? activeMcid : -1);
                        continue;
                    } else if (item.type === 'endMarkedContent') {
                        currentMcidStack.pop();
                        continue;
                    }

                    const str = item.str ? item.str.trim() : "";
                    if (!str) continue;

                    // If this text item is tied to an MCID context, store it mapped
                    let matchedMcid: number | null = item.mcid !== undefined ? item.mcid : null;
                    if (matchedMcid === null) {
                        for (let i = currentMcidStack.length - 1; i >= 0; i--) {
                            if (currentMcidStack[i] !== -1) {
                                matchedMcid = currentMcidStack[i];
                                break;
                            }
                        }
                    }

                    if (matchedMcid !== null) {
                        const existing = mcidMap.get(matchedMcid) || "";
                        mcidMap.set(matchedMcid, existing + (existing ? " " : "") + str);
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
                        if (newText.includes(ko.validation.mock_ocr_text)) {
                            // Check if the exact same OCR text chunk was the last one to prevent repeated spam
                            if (chunks.length > 0 && chunks[chunks.length - 1].includes(ko.validation.mock_ocr_text)) {
                                return;
                            }
                        }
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

                        // Check if node is an MCID (number)
                        if (typeof node === 'number') {
                            const text = mcidMap.has(node) ? mcidMap.get(node) : "";
                            if (text && text.trim().length > 0) {
                                addChunk(text.trim());
                            } else {
                                addChunk(ko.validation.mock_ocr_text);
                            }
                            return;
                        }

                        // Check if node is a content item leaf
                        if (node.type === "contentItem") {
                            const mcid = node.mcid !== undefined ? node.mcid : (typeof node.id === 'number' ? node.id : null);
                            if (mcid !== null) {
                                const text = mcidMap.has(mcid) ? mcidMap.get(mcid) : "";
                                if (text && text.trim().length > 0) {
                                    addChunk(text.trim());
                                } else {
                                    addChunk(ko.validation.mock_ocr_text);
                                }
                            } else {
                                addChunk(ko.validation.mock_ocr_text);
                            }
                            return;
                        }

                        // Handle specific structural roles
                        if (node.role === 'Figure') {
                            if (node.alt) {
                                addChunk(`${ko.validation.tts_alt_text_prefix}${node.alt}`);
                            } else {
                                addChunk(ko.validation.mock_ocr_text);
                            }
                            return;
                        }
                        else if (node.role === 'Caption') {
                            const fullCaptionText = extractTextFromMCIDs(node).trim();
                            if (fullCaptionText) {
                                addChunk(`${ko.validation.tts_caption_prefix}${fullCaptionText}`);
                            } else if (node.alt || node.title) {
                                addChunk(`${ko.validation.tts_caption_prefix}${node.alt || node.title}`);
                            } else {
                                addChunk(`${ko.validation.tts_caption_prefix}${ko.validation.mock_ocr_text}`);
                            }
                            return;
                        }
                        else if (node.role && /^H[1-6]$/.test(node.role)) {
                            // Headings: H1, H2, H3, H4, H5, H6
                            const level = node.role.substring(1);
                            const headingText = extractTextFromMCIDs(node).trim();
                            if (headingText) {
                                addChunk(`${ko.validation.tts_heading_prefix.replace('{level}', level)}${headingText}`);
                            } else {
                                addChunk(`${ko.validation.tts_heading_prefix.replace('{level}', level)}${ko.validation.mock_ocr_text}`);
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
                            } else {
                                addChunk(`${ko.validation.tts_formula_prefix}${ko.validation.mock_ocr_text}`);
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
                            } else {
                                addChunk(`${ko.validation.tts_form_prefix}${ko.validation.mock_ocr_text}`);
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
                        else if (node.role === 'L' || node.role === 'LI' || node.role === 'LBody' || node.role === 'Lbl') {
                            // Lists and List Items
                        }
                        else if (node.role === 'TR' || node.role === 'TH' || node.role === 'TD') {
                            // Table elements 
                        }

                        // Traverse children (default for non-overridden roles like P, Div, Sect, etc)
                        const chunksLengthBefore = chunks.length;

                        if (node.children) {
                            for (const child of node.children) {
                                traverseStructTree(child);
                            }
                        }

                        // If this node and all of its descendants yielded absolutely no text chunks
                        if (chunks.length === chunksLengthBefore) {
                            // Emit mock OCR text for structural groups that are expected to contain text but are completely empty
                            const textRoles = ['P', 'Text', 'Paragraph', 'Span', 'Div', 'Sect', 'Part', 'Document', 'BlockQuote', 'L', 'LI', 'LBody', 'TD', 'TH'];
                            if (!node.role || textRoles.includes(node.role) || !node.children || node.children.length === 0) {
                                addChunk(ko.validation.mock_ocr_text);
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
                        hasPrefix(ko.validation.mock_ocr_text)) {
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
