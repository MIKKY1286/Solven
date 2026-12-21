const PDFDocument = require('pdfkit');

function generateCertificatePdfStream(certificate, res) {
  const doc = new PDFDocument({
    layout: 'landscape',
    size: 'A4',
    margin: 40,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="SOLVENN-Certificate-${certificate.certificateId}.pdf"`
  );

  doc.pipe(res);

  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;

  // Background
  doc.rect(0, 0, pageWidth, pageHeight).fill('#F6F7FF');

  // Outer Royal Indigo frame
  doc.lineWidth(12).strokeColor('#18246A').rect(24, 24, pageWidth - 48, pageHeight - 48).stroke();

  // Inner Cobalt/Coral accent border
  doc.lineWidth(2).strokeColor('#2B44CC').rect(40, 40, pageWidth - 80, pageHeight - 80).stroke();

  // Top Royal Indigo header ribbon
  doc.rect(40, 40, pageWidth - 80, 92).fill('#18246A');

  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(26)
    .text('SOLVENN', 72, 62, { characterSpacing: 4 });

  doc
    .fillColor('#F05A1F')
    .font('Helvetica-Bold')
    .fontSize(11)
    .text('LEARN. BUILD. BECOME.', 72, 95, { characterSpacing: 2 });

  doc
    .fillColor('#C7CEFC')
    .font('Helvetica-Bold')
    .fontSize(10)
    .text(`CERTIFICATE ID: ${certificate.certificateId}`, pageWidth - 310, 78, {
      width: 240,
      align: 'right',
    });

  // Main body
  doc
    .fillColor('#F05A1F')
    .font('Helvetica-Bold')
    .fontSize(13)
    .text('CERTIFICATE OF COMPLETION', 0, 168, { align: 'center', characterSpacing: 3 });

  doc
    .fillColor('#6B7299')
    .font('Helvetica')
    .fontSize(13)
    .text('This certifies that', 0, 204, { align: 'center' });

  doc
    .fillColor('#182046')
    .font('Helvetica-Bold')
    .fontSize(34)
    .text(certificate.studentName, 80, 232, { align: 'center', width: pageWidth - 160 });

  // Subtle divider
  doc
    .moveTo(pageWidth / 2 - 140, 282)
    .lineTo(pageWidth / 2 + 140, 282)
    .lineWidth(1.5)
    .strokeColor('#2B44CC')
    .stroke();

  doc
    .fillColor('#334155')
    .font('Helvetica')
    .fontSize(13)
    .text('has successfully completed all academic, project, and assessment requirements for the programme', 100, 302, {
      align: 'center',
      width: pageWidth - 200,
    });

  doc
    .fillColor('#101C2C')
    .font('Helvetica-Bold')
    .fontSize(24)
    .text(certificate.programmeName, 80, 336, { align: 'center', width: pageWidth - 160 });

  if (certificate.cohortName) {
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(12)
      .text(`Cohort: ${certificate.cohortName}`, 0, 372, { align: 'center' });
  }

  const completionDateFormatted = new Date(certificate.completionDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Footer columns
  const footerY = pageHeight - 132;
  doc
    .fillColor('#101C2C')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text(completionDateFormatted, 80, footerY);
  doc
    .moveTo(80, footerY + 20)
    .lineTo(240, footerY + 20)
    .lineWidth(1)
    .strokeColor('#CBD5E1')
    .stroke();
  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(10)
    .text('Date of Completion', 80, footerY + 26);

  doc
    .fillColor('#101C2C')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('Academic Board, SOLVENN', pageWidth - 280, footerY, { width: 200, align: 'right' });
  doc
    .moveTo(pageWidth - 280, footerY + 20)
    .lineTo(pageWidth - 80, footerY + 20)
    .lineWidth(1)
    .strokeColor('#CBD5E1')
    .stroke();
  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(10)
    .text('Authorized Signatory', pageWidth - 280, footerY + 26, { width: 200, align: 'right' });

  // Verification URL
  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(9)
    .text(`Verify authenticity at: ${certificate.verificationUrl}`, 0, pageHeight - 66, {
      align: 'center',
    });

  doc.end();
}

module.exports = { generateCertificatePdfStream };
