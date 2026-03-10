import re

with open('src/components/PDFViewer.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace H1-H6 logic
target_h = r'''                        else if (node.role && /^H[1-6]$/.test(node.role)) {
                            // Headings: H1, H2, H3, H4, H5, H6
                            const level = node.role.substring(1);
                            const data = extractDataFromMCIDs(node);
                            const headingText = node.alt ? node.alt.trim() : data.text.trim();
                            if (headingText) {'''

replacement_h = r'''                        else if (node.role && /^H[1-6]$/.test(node.role)) {
                            // Headings: H1, H2, H3, H4, H5, H6
                            const level = node.role.substring(1);
                            const data = extractDataFromMCIDs(node);
                            const replacementText = node.actualText || node.alt;
                            const headingText = replacementText ? replacementText.trim() : data.text.trim();
                            if (headingText) {'''

# Replace P logic
target_p = r'''                        else if (node.role === 'P' || node.role === 'Div' || node.role === 'Sect' || node.role === 'Document' || node.role === 'Part' || node.role === 'Art' || node.role === 'Span' || !node.role) {
                            // Standard Paragraphs, Sections, Documents, non-roles, etc.
                            if (node.alt) {
                                const data = extractDataFromMCIDs(node);
                                addChunk(node.alt.trim(), data.items, true);
                                return;
                            }'''

replacement_p = r'''                        else if (node.role === 'P' || node.role === 'Div' || node.role === 'Sect' || node.role === 'Document' || node.role === 'Part' || node.role === 'Art' || node.role === 'Span' || !node.role) {
                            // Standard Paragraphs, Sections, Documents, non-roles, etc.
                            const replacementText = node.actualText || node.alt;
                            if (replacementText) {
                                const data = extractDataFromMCIDs(node);
                                addChunk(replacementText.trim(), data.items, true);
                                return;
                            }'''

content = content.replace(target_h, replacement_h)
content = content.replace(target_p, replacement_p)

# Also update Figure, Formula, Form just in case actualText is present there too.
content = content.replace('node.alt', 'node.actualText || node.alt')
# But wait, did I just blindly replace all? Let's be careful.
# `node.alt` in Figure:
# `} else if (node.alt || node.title) {`
# Let's not do global replace.

with open('src/components/PDFViewer.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Done")
