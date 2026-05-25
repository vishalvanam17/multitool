import JSZip from 'jszip';

/**
 * Creates a valid Microsoft Word (.docx) file client-side using JSZip.
 * Rebuilds the essential directory structure of an OpenXML word processing document.
 * 
 * @param paragraphs List of string text paragraphs to write to the document.
 * @returns A promise that resolves to a Blob representing the compiled .docx document.
 */
export async function createDocx(paragraphs: string[]): Promise<Blob> {
  const zip = new JSZip();

  // 1. [Content_Types].xml
  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;
  zip.file('[Content_Types].xml', contentTypesXml);

  // 2. _rels/.rels
  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;
  zip.folder('_rels')?.file('.rels', relsXml);

  // 3. word/document.xml
  let pBlocks = '';
  for (const text of paragraphs) {
    const cleanText = (text || '').trim();
    if (!cleanText) continue;

    // Escape XML special characters
    const escaped = cleanText
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

    // Split paragraphs by linebreaks to preserve local newlines
    const lines = escaped.split('\n');
    let runContent = '';
    for (let i = 0; i < lines.length; i++) {
      runContent += `<w:t xml:space="preserve">${lines[i]}</w:t>`;
      if (i < lines.length - 1) {
        runContent += '<w:br/>';
      }
    }

    pBlocks += `<w:p>
      <w:pPr>
        <w:spacing w:after="120" w:line="240" w:lineRule="auto"/> <!-- Spacing: 6pt after, single line spacing -->
      </w:pPr>
      <w:r>
        <w:rPr>
          <w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>
          <w:sz w:val="22"/> <!-- font size 11pt (Word half-points) -->
        </w:rPr>
        ${runContent}
      </w:r>
    </w:p>`;
  }

  // Fallback if no paragraphs are present
  if (!pBlocks) {
    pBlocks = '<w:p><w:r><w:t>Empty document.</w:t></w:r></w:p>';
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${pBlocks}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/> <!-- Letter dimensions: 8.5" x 11" -->
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/> <!-- Margins: 1 inch (1440 twips) -->
    </w:sectPr>
  </w:body>
</w:document>`;
  zip.folder('word')?.file('document.xml', documentXml);

  return await zip.generateAsync({ type: 'blob' });
}
