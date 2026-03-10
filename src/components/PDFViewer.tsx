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
        __globalItemIndices?: number[][];
        __highlightedIndicesSet?: Set<number>;
        __highlightQuota?: Map<string, number>;
        __lastTtsIndex?: number;
        // Maps textItemCounter index → {text, x, y} for position-based span verification
        __itemMetaMap?: Map<number, { text: string; x: number; y: number }>;
        // The best contiguous cluster of indices for the current TTS chunk
        __validHighlightIndices?: Set<number>;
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
            interface ChunkData {
                text: string;
                items: number[];
                standalone?: boolean;
            }
            const chunks: ChunkData[] = [];

            // 1. Fetch text content with marked content (MCID) included for struct tree mapping
            const textContent = await page.getTextContent({ includeMarkedContent: true });
            console.log("PDFJS_DUMP:", JSON.stringify(textContent.items.filter((i: any) => i.str !== ' ').slice(0, 30)));

            const mcidMap = new Map<string | number, string>();
            const mcidToItemsMap = new Map<string | number, number[]>();

            interface ChunkData {
                text: string;
                items: number[];
                standalone?: boolean;
            }
            let visualFallbackChunks: ChunkData[] = [];
            let currentMcidStack: (string | number)[] = [];
            let textItemCounter = 0;
            let itemMetaMap = new Map<number, { text: string; x: number; y: number }>();

            if (textContent && textContent.items) {
                let currentChunk = "";
                let tempFallbackIndices: number[] = [];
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

                    if (!('str' in item)) continue;

                    const currentIndex = textItemCounter++;
                    const str = item.str
                        .replace(/[\u25a0-\u25ff]/g, ' ')
                        .replace(/\u00a0/g, ' ')
                        .replace(/\ufffd/g, ' ')
                        .replace(/ {2,}/g, ' ')
                        .trim();
                    if (!str) continue;

                    // Store position metadata for this item so textRenderer can verify spans precisely
                    const metaX = item.transform ? Math.round(item.transform[4]) : -1;
                    const metaY = item.transform ? Math.round(item.transform[5]) : -1;
                    if (!itemMetaMap) itemMetaMap = new Map();
                    itemMetaMap.set(currentIndex, { text: str, x: metaX, y: metaY });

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

                        const existingItems = mcidToItemsMap.get(activeId) || [];
                        existingItems.push(currentIndex);
                        mcidToItemsMap.set(activeId, existingItems);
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
                        visualFallbackChunks.push({ text: currentChunk.trim(), items: [...tempFallbackIndices] });
                        currentChunk = "";
                        tempFallbackIndices = [];
                    }

                    if (currentChunk.length > 0 && !currentChunk.endsWith(" ")) {
                        currentChunk += " ";
                    }
                    currentChunk += str;
                    tempFallbackIndices.push(currentIndex);
                    lastY = currentY;

                    const endsWithTerminator = /[.?!]["']?$/.test(currentChunk);
                    if (endsWithTerminator) {
                        visualFallbackChunks.push({ text: currentChunk.trim(), items: [...tempFallbackIndices] });
                        currentChunk = "";
                        tempFallbackIndices = [];
                        lastY = null;
                    }
                }

                if (currentChunk.trim().length > 0) {
                    visualFallbackChunks.push({ text: currentChunk.trim(), items: [...tempFallbackIndices] });
                }
            }

            // Save item position metadata globally for textRenderer verification
            window.__itemMetaMap = itemMetaMap;

            // 2. Try to use StructTree for logical reading order
            let usedStructTree = false;
            try {
                const structTree = await page.getStructTree();
                if (structTree) {
                    usedStructTree = true;

                    // Track which itemIndices have been "claimed" by a chunk in this traversal.
                    // This prevents the same visual text span from being included in multiple
                    // chunks' activeIndices — which caused every "2" on the page to highlight
                    // when any chunk reading "2" became active.
                    const claimedItemIndices = new Set<number>();

                    const addChunk = (newText: string, items: number[] = [], standalone: boolean = false) => {
                        if (!newText) return;
                        // Only keep items not yet assigned to a previous chunk
                        const freshItems = items.filter(idx => !claimedItemIndices.has(idx));
                        freshItems.forEach(idx => claimedItemIndices.add(idx));
                        chunks.push({ text: newText, items: freshItems, standalone });
                    };

                    const traverseStructTree = (node: any) => {
                        if (!node) return;

                        // 1. Skip Artifacts (Background/decorative elements)
                        if (node.role === 'Artifact') {
                            return;
                        }

                        // Helper function to extract all MCID text deeply from this node's children
                        const extractDataFromMCIDs = (capNode: any): ChunkData => {
                            let capText = "";
                            let capItems: number[] = [];
                            if (!capNode) return { text: capText, items: capItems };

                            const appendFromId = (id: string | number) => {
                                if (mcidMap.has(id)) {
                                    const t = mcidMap.get(id);
                                    if (t) capText += t + " ";
                                    const itms = mcidToItemsMap.get(id);
                                    if (itms) capItems.push(...itms);
                                }
                            };

                            if (typeof capNode === 'number' || typeof capNode === 'string') {
                                appendFromId(capNode);
                            } else if (capNode.type === "contentItem" || capNode.type === "content") {
                                const mcid = capNode.mcid !== undefined ? capNode.mcid : capNode.id;
                                if (mcid !== undefined && mcid !== null) {
                                    appendFromId(mcid);
                                }
                            } else if (capNode.children) {
                                for (const child of capNode.children) {
                                    const childData = extractDataFromMCIDs(child);
                                    capText += childData.text + " ";
                                    capItems.push(...childData.items);
                                }
                            }
                            return { text: capText.trim(), items: capItems };
                        };

                        // Check if node is an MCID (number or string natively)
                        if (typeof node === 'number' || typeof node === 'string') {
                            const text = mcidMap.has(node) ? mcidMap.get(node) : "";
                            const itms = mcidToItemsMap.get(node) || [];
                            if (text && text.trim().length > 0) {
                                addChunk(text.trim(), itms, true);
                            }
                            return;
                        }

                        // Check if node is a content item leaf
                        if (node.type === "contentItem" || node.type === "content") {
                            const mcid = node.mcid !== undefined ? node.mcid : node.id;
                            if (mcid !== undefined && mcid !== null) {
                                const text = mcidMap.has(mcid) ? mcidMap.get(mcid) : "";
                                const itms = mcidToItemsMap.get(mcid) || [];
                                if (text && text.trim().length > 0) {
                                    addChunk(text.trim(), itms, true);
                                }
                            }
                            return;
                        }

                        // Handle specific structural roles
                        if (node.role === 'Figure') {
                            if (node.alt) {
                                // Try to collect any associated text-layer indices (some PDFs include
                                // an empty placeholder MCID for the image). If items is empty,
                                // no text spans are highlighted but the status badge turns red.
                                const figData = extractDataFromMCIDs(node);
                                addChunk(`${ko.validation.tts_alt_text_prefix}${node.alt}`, figData.items, true);
                            }
                            return;
                        }
                        else if (node.role === 'Caption') {
                            const data = extractDataFromMCIDs(node);
                            const fullCaptionText = data.text.trim();
                            if (fullCaptionText) {
                                addChunk(`${ko.validation.tts_caption_prefix}${fullCaptionText}`, data.items, true);
                            } else if (node.alt || node.title) {
                                addChunk(`${ko.validation.tts_caption_prefix}${node.alt || node.title}`, [], true);
                            }
                            return;
                        }
                        else if (node.role && /^H[1-6]$/.test(node.role)) {
                            // Headings: H1, H2, H3, H4, H5, H6
                            const level = node.role.substring(1);
                            const data = extractDataFromMCIDs(node);
                            const headingText = node.alt ? node.alt.trim() : data.text.trim();
                            if (headingText) {
                                addChunk(`${ko.validation.tts_heading_prefix.replace('{level}', level)}${headingText}`, data.items, true);
                            }
                            return;
                        }
                        else if (node.role === 'Table') {
                            // Table
                            addChunk(ko.validation.tts_table_prefix.trim(), []);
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
                            const data = extractDataFromMCIDs(node);
                            const formulaText = data.text.trim();
                            if (formulaText) {
                                addChunk(`${ko.validation.tts_formula_prefix}${formulaText}`, data.items, true);
                            } else if (node.alt) {
                                addChunk(`${ko.validation.tts_formula_prefix}${node.alt}`, [], true);
                            }
                            return;
                        }
                        else if (node.role === 'Form') {
                            // Form Field
                            const data = extractDataFromMCIDs(node);
                            const formText = data.text.trim();
                            if (formText) {
                                addChunk(`${ko.validation.tts_form_prefix}${formText}`, data.items, true);
                            } else if (node.alt || node.title) {
                                addChunk(`${ko.validation.tts_form_prefix}${node.alt || node.title}`, [], true);
                            }
                            return;
                        }
                        else if (node.role === 'Note') {
                            // Note
                            const data = extractDataFromMCIDs(node);
                            const noteText = data.text.trim();
                            if (noteText) {
                                addChunk(`${ko.validation.tts_note_prefix}${noteText}`, data.items, true);
                            }
                            return;
                        }
                        else if (node.role === 'Reference') {
                            // Reference
                            const data = extractDataFromMCIDs(node);
                            const refText = data.text.trim();
                            if (refText) {
                                addChunk(`${ko.validation.tts_reference_prefix}${refText}`, data.items, true);
                            }
                            return;
                        }
                        else if (node.role === 'P' || node.role === 'Div' || node.role === 'Sect' || node.role === 'Document' || node.role === 'Part' || node.role === 'Art' || node.role === 'Span' || !node.role) {
                            // Standard Paragraphs, Sections, Documents, non-roles, etc.
                            if (node.alt) {
                                const data = extractDataFromMCIDs(node);
                                addChunk(node.alt.trim(), data.items, true);
                                return;
                            }

                            // Only extract as a single standalone block if ALL children are leaf content nodes.
                            // If ANY child is a structural element (sub-P, L, Table, etc.), fall through to
                            // normal traversal to avoid merging entire sections into one chunk.
                            if (node.children) {
                                const allAreLeafContent = node.children.every(
                                    (child: any) => child.type === 'contentItem' || child.type === 'content' ||
                                        typeof child === 'number' || typeof child === 'string'
                                );
                                if (allAreLeafContent) {
                                    const data = extractDataFromMCIDs(node);
                                    if (data.text.trim().length > 0) {
                                        addChunk(data.text.trim(), data.items, true);
                                    }
                                    return; // All leaf — emit as one standalone block, stop here
                                }
                            }
                            // Otherwise fall through to traverse children individually
                        }
                        else if (node.role === 'L') {
                            // List containers are structural wrappers. Do not emit a standalone
                            // "목록" chunk because some PDFs mark non-list content as L.
                            if (node.children) {
                                for (const child of node.children) {
                                    traverseStructTree(child);
                                }
                            }
                            return;
                        }
                        else if (node.role === 'LI' || node.role === 'LBody' || node.role === 'Lbl') {
                            // List Items — traverse children individually to preserve per-item granularity
                            if (node.children) {
                                for (const child of node.children) {
                                    traverseStructTree(child);
                                }
                            }
                            return; // Prevent double-traversal by the default block below!
                        }
                        else if (node.role === 'TR' || node.role === 'TH' || node.role === 'TD') {
                            // Table elements
                            if (node.role === 'TH' || node.role === 'TD') {
                                // Only extract as a single block if all children are leaf content
                                if (node.children) {
                                    const allAreLeafContent = node.children.every(
                                        (child: any) => child.type === 'contentItem' || child.type === 'content' ||
                                            typeof child === 'number' || typeof child === 'string'
                                    );
                                    if (allAreLeafContent) {
                                        const data = extractDataFromMCIDs(node);
                                        if (data.text.trim().length > 0) {
                                            addChunk(data.text.trim(), data.items, true);
                                        }
                                        return;
                                    }
                                    // Otherwise traverse the cell's children individually
                                }
                            }
                            // TR and complex TH/TD: traverse children
                            if (node.children) {
                                for (const child of node.children) {
                                    traverseStructTree(child);
                                }
                            }
                            return;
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
            let finalChunks: ChunkData[] = [];
            if (!usedStructTree || chunks.length === 0) {
                finalChunks = visualFallbackChunks;
            } else {
                finalChunks = chunks;
            }

            // Post-process chunks to combine short sentences, similar to the visual logic 
            // This ensures that TTS doesn't chop up natural phrases too heavily.
            const processedLogicalChunks: string[] = [];
            const processedLogicalIndices: number[][] = [];
            let tempChunk = "";
            let tempIndices: number[] = [];
            let isCurrentTempStandalone = false;

            for (const chunk of finalChunks) {
                // If the new chunk is standalone, OR if what we've accumulated is already standalone,
                // we must flush the accumulator BEFORE merging them together.
                if ((chunk.standalone || isCurrentTempStandalone) && tempChunk.trim().length > 0) {
                    processedLogicalChunks.push(tempChunk.trim());
                    processedLogicalIndices.push([...tempIndices]);

                    tempChunk = "";
                    tempIndices = [];
                    isCurrentTempStandalone = false;
                }

                if (tempChunk.length > 0 && !tempChunk.endsWith(" ")) {
                    tempChunk += " ";
                }
                tempChunk += chunk.text;
                tempIndices.push(...chunk.items);

                if (chunk.standalone) {
                    isCurrentTempStandalone = true;
                }

                const endsWithTerminator = /[.?!]["']?$/.test(tempChunk);
                const hasPrefix = (prefix: string) => prefix && prefix.length > 0 && tempChunk.includes(prefix);

                // If it ends with terminator, or is a specialized tag, OR is standalone, we flush it out as a discrete block
                if (endsWithTerminator ||
                    hasPrefix(ko.validation.tts_alt_text_prefix) ||
                    hasPrefix(ko.validation.tts_caption_prefix) ||
                    isCurrentTempStandalone) {

                    processedLogicalChunks.push(tempChunk.trim());
                    processedLogicalIndices.push([...tempIndices]);

                    tempChunk = "";
                    tempIndices = [];
                    isCurrentTempStandalone = false;
                }
            }
            if (tempChunk.trim().length > 0) {
                processedLogicalChunks.push(tempChunk.trim());
                processedLogicalIndices.push([...tempIndices]);
            }

            (window as any).__globalItemIndices = processedLogicalIndices;
            onTextExtracted(processedLogicalChunks);
        } catch (e) {
            console.error("Failed to extract PDF text", e);
            onTextExtracted([]);
        }
    };

    const textRenderer = (textItem: any) => {
        // Because we filtered empty space items in onTextExtracted, the indices won't match 1:1 natively.
        // We use the recorded struct tree mapping (__globalItemIndices) for exact highlights.
        const itemIndex = textItem.itemIndex;
        const currentActiveText = window.__globalExtractedText ? window.__globalExtractedText[ttsIndex] : null;
        const activeIndices = (window as any).__globalItemIndices ? (window as any).__globalItemIndices[ttsIndex] : null;

        if (currentActiveText && textItem.str.trim().length > 0) {

            // 1. Precise Node Highlight
            // activeIndices may contain scattered "false positive" indices from MCID
            // stack inheritance. We find the LARGEST contiguous cluster of indices
            // (sorted; consecutive entries must be within MAX_INDEX_GAP of each other)
            // and only highlight spans whose itemIndex is in that cluster.
            if (activeIndices && activeIndices.length > 0) {
                // Initialize: compute validIndices cluster on ttsIndex change
                if (window.__lastTtsIndex !== ttsIndex) {
                    window.__highlightedIndicesSet = new Set<number>();
                    window.__lastTtsIndex = ttsIndex;

                    // Sort the active indices numerically
                    const sorted: number[] = [...activeIndices].sort((a, b) => a - b);

                    // Split into contiguous groups (gap ≤ MAX_INDEX_GAP between consecutive items)
                    // Space characters in PDFs bump up the index counter so we allow some gaps.
                    const MAX_INDEX_GAP = 5;
                    const groups: number[][] = [];
                    let currentGroup: number[] = [sorted[0]];
                    for (let i = 1; i < sorted.length; i++) {
                        if (sorted[i] - sorted[i - 1] <= MAX_INDEX_GAP) {
                            currentGroup.push(sorted[i]);
                        } else {
                            groups.push(currentGroup);
                            currentGroup = [sorted[i]];
                        }
                    }
                    groups.push(currentGroup);

                    // Strip known TTS prefixes from the active text to get plain matchable text
                    let targetText = currentActiveText;
                    const prefixes = [
                        ko.validation.tts_alt_text_prefix,
                        ko.validation.tts_caption_prefix,
                        ko.validation.tts_list_prefix,
                        ko.validation.tts_table_prefix,
                        ko.validation.tts_formula_prefix,
                        ko.validation.tts_note_prefix,
                        ko.validation.tts_reference_prefix,
                        ko.validation.tts_form_prefix,
                    ].filter(Boolean);
                    for (const pfx of prefixes) {
                        if (targetText.startsWith(pfx)) {
                            targetText = targetText.substring(pfx.length).trim();
                            break;
                        }
                    }
                    // Also strip heading prefix like "제목 1: "
                    targetText = targetText.replace(/^제목\s+\d+\s*:\s*/, '').trim();

                    const targetWords = targetText.toLowerCase().split(/\s+/).filter(w => w.length > 1);

                    // Score each cluster by how many of the target words are present in its combined text
                    const metaMap = window.__itemMetaMap;
                    const scoreGroup = (group: number[]): number => {
                        if (!metaMap || targetWords.length === 0) return group.length; // fallback: size
                        const clusterText = group
                            .map(idx => (metaMap.get(idx)?.text ?? '').toLowerCase())
                            .join(' ');
                        let hits = 0;
                        for (const w of targetWords) {
                            if (clusterText.includes(w)) hits++;
                        }
                        return hits / targetWords.length;  // 0..1 match ratio
                    };

                    // Pick the cluster with the best text similarity score
                    // Tie-break by cluster size (larger = more content = more likely correct)
                    const bestGroup = groups.reduce((best, g) => {
                        const scoreG = scoreGroup(g);
                        const scoreBest = scoreGroup(best);
                        if (scoreG > scoreBest) return g;
                        if (scoreG === scoreBest && g.length > best.length) return g;
                        return best;
                    }, groups[0]);

                    // Store as a Set for O(1) lookup in subsequent renderer calls
                    window.__validHighlightIndices = new Set<number>(bestGroup);
                }

                const validIndices: Set<number> = (window as any).__validHighlightIndices ?? new Set();

                if (validIndices.has(itemIndex) && !window.__highlightedIndicesSet?.has(itemIndex)) {
                    window.__highlightedIndicesSet?.add(itemIndex);

                    if (currentActiveText.startsWith(ko.validation.tts_alt_text_prefix)) {
                        return `<mark class="bg-red-300 dark:bg-red-600 rounded opacity-60 mix-blend-multiply dark:mix-blend-screen text-transparent">${textItem.str}</mark>`;
                    }
                    return `<mark class="bg-blue-300 dark:bg-blue-500 rounded opacity-60 mix-blend-multiply dark:mix-blend-screen text-transparent">${textItem.str}</mark>`;
                }

                // Not in valid cluster — do NOT highlight
                return textItem.str;
            }

            // 2. Alt text (Figure): no physical text spans exist for images in the PDF text layer.
            // Visual indicator is provided by the red status badge in the UI ("🖼 이미지 설명: N/M").
            // Do NOT tint the whole page — return span unchanged.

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
