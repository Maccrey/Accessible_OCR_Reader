import re

with open('src/components/PDFViewer.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace H1-H6 logic
target_h = r'''                        else if (node.role && /^H\[1-6\]\$/.test(\node.role)) \{
                            // Headings: H1, H2, H3, H4, H5, H6
                            const level = node.role.substring\(1\);
                            const data = extractDataFromMCIDs\(node\);
                            const headingText = data.text.trim\(\);
                            if \(headingText\) \{
                                addChunk\(`\$\{ko.validation.tts_heading_prefix.replace\('\{level\}', level\)\}\$\{headingText\}`\, data.items, true\);
                            \}
                            return;
                        \}'''

replacement_h = r'''                        else if (node.role && /^H[1-6]$/.test(node.role)) {
                            // Headings: H1, H2, H3, H4, H5, H6
                            const level = node.role.substring(1);
                            const data = extractDataFromMCIDs(node);
                            const headingText = node.alt ? node.alt.trim() : data.text.trim();
                            if (headingText) {
                                addChunk(`${ko.validation.tts_heading_prefix.replace('{level}', level)}${headingText}`, data.items, true);
                            }
                            return;
                        }'''

# Replace P logic
target_p = r"                        else if \(node.role === 'P' \|\| node.role === 'Div' \|\| node.role === 'Sect' \|\| node.role === 'Document' \|\| node.role === 'Part' \|\| node.role === 'Art' \|\| !node.role\) \{\n                            // Standard Paragraphs, Sections, Documents, non-roles, etc.\n                            // Only extract as a single standalone block if ALL children are leaf content nodes."

replacement_p = r"""                        else if (node.role === 'P' || node.role === 'Div' || node.role === 'Sect' || node.role === 'Document' || node.role === 'Part' || node.role === 'Art' || node.role === 'Span' || !node.role) {
                            // Standard Paragraphs, Sections, Documents, non-roles, etc.
                            if (node.alt) {
                                const data = extractDataFromMCIDs(node);
                                addChunk(node.alt.trim(), data.items, true);
                                return;
                            }

                            // Only extract as a single standalone block if ALL children are leaf content nodes."""

content = re.sub(target_h.replace(' ', r'\s+'), replacement_h, content)
content = content.replace("else if (node.role === 'P' || node.role === 'Div' || node.role === 'Sect' || node.role === 'Document' || node.role === 'Part' || node.role === 'Art' || !node.role) {\n                            // Standard Paragraphs, Sections, Documents, non-roles, etc.\n                            // Only extract as a single standalone block if ALL children are leaf content nodes.", replacement_p)

with open('src/components/PDFViewer.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Done")
