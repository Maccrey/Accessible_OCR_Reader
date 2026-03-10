import fs from 'fs';
import https from 'https';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const url = "https://www.w3.org/WAI/WCAG20/Techniques/working-examples/PDF20/table.pdf";
const file = fs.createWriteStream("table.pdf");

https.get(url, function (response) {
    response.pipe(file);
    file.on("finish", async () => {
        file.close();
        console.log("Download complete. Parsing PDF...");
        const data = new Uint8Array(fs.readFileSync('table.pdf'));
        const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
        const page = await doc.getPage(1);

        const textContent = await page.getTextContent({ includeMarkedContent: true });
        fs.writeFileSync('table_text.json', JSON.stringify(textContent.items, null, 2));

        const structTree = await page.getStructTree();
        fs.writeFileSync('table_tree.json', JSON.stringify(structTree, null, 2));
        console.log("Dump complete!");
    });
});
