const { jsPDF } = window.jspdf;
const { PDFDocument } = window.PDFLib;

export async function exportDivToPdf(div, filename) {
  const opt = {
    margin: [17, 15, 16, 15],
    filename: filename,
    pagebreak: {
      mode: "css",
      avoid: ".lg-heading"
    },
    image: {
      type: "jpeg",
      quality: 1
    },
    html2canvas: {
      scrollY: 0,
      y: 0,
      scale: 4,
      letterRendering: true
    }
  };

  /*
   * Generate the content PDF with html2pdf, but do not save it yet.
   * get("pdf") returns the underlying jsPDF document.
   */
  const generatedPdf = await html2pdf()
    .set(opt)
    .from(div)
    .toContainer()
    .toCanvas()
    .toPdf()
    .get("pdf");

  await saveWithCover(generatedPdf, filename);
}

export async function exportSvgToPdf(itemId, n) {
  const svgFiles = [];

  if (n === 1) {
    svgFiles.push(`img/mzsc/${itemId}.svg`);
  } else {
    for (let i = 1; i <= n; i++) {
      svgFiles.push(`img/mzsc/${itemId}-${i}.svg`);
    }
  }

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  for (const svgFile of svgFiles) {
    if (n > 1) pdf.addPage();

    const svgResponse = await fetch(svgFile);

    if (!svgResponse.ok) {
      throw new Error(`Could not load ${svgFile}`);
    }

    const svgText = await svgResponse.text();

    const parsed = new DOMParser().parseFromString(
      svgText,
      "image/svg+xml"
    );

    if (parsed.querySelector("parsererror")) {
      throw new Error(`Invalid SVG: ${svgFile}`);
    }

    const svg = parsed.documentElement;
    const vb = svg.viewBox.baseVal;

    if (!vb.width || !vb.height) {
      throw new Error(`SVG needs a valid viewBox: ${svgFile}`);
    }

    const scale = Math.min(190 / vb.width, 277 / vb.height);
    const width = vb.width * scale;
    const height = vb.height * scale;

    await pdf.svg(svg, {
      x: (210 - width) / 2,
      y: (297 - height) / 2,
      width,
      height
    });
  }

  await saveWithCover(pdf, itemId);
}

async function saveWithCover(pdf, itemId) {
  // jsPDF output
  const generatedPdfBytes = pdf.output('arraybuffer');

  // load cover PDF
  const coverBytes = await fetch('templates/pdf_heading.pdf').then(r => r.arrayBuffer());

  const finalPdf = await PDFDocument.create();

  // add cover pages
  const coverDoc = await PDFDocument.load(coverBytes);
  const coverPages = await finalPdf.copyPages(
    coverDoc,
    coverDoc.getPageIndices()
  );
  coverPages.forEach(page => finalPdf.addPage(page));

  // add generated pages
  const generatedDoc = await PDFDocument.load(generatedPdfBytes);
  const generatedPages = await finalPdf.copyPages(
    generatedDoc,
    generatedDoc.getPageIndices()
  );
  generatedPages.forEach(page => finalPdf.addPage(page));

  const mergedBytes = await finalPdf.save();

  const blob = new Blob([mergedBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `${itemId}.pdf`;
  a.click();
}