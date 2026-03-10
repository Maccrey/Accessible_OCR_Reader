import fs from 'fs';
import https from 'https';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const url = "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf";
const file = fs.createWriteStream("dummy.pdf");

https.get(url, function (response) {
    response.pipe(file);
    file.on("finish", async () => {
        file.close();
        console.log("Download complete. Parsing PDF...");
        const data = new Uint8Array(fs.readFileSync('dummy.pdf'));
        const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
        const page = await doc.getPage(1);

        const textContent = await page.getTextContent({ includeMarkedContent: true });
        fs.writeFileSync('text_content_dump.json', JSON.stringify(textContent, null, 2));

        const structTree = await page.getStructTree();
        fs.writeFileSync('struct_tree_dump.json', JSON.stringify(structTree, null, 2));
        console.log("Dump complete!");
    });
});
