
import { jsPDF } from "jspdf";

export const basicTemplate = (payload: any): Buffer => {
  const doc = new jsPDF({ orientation: "portrait" }); // Landscape mode

  const pageWidth = doc.internal.pageSize.width;
  const rightMargin = 15; // Consistent right margin
  const leftMargin = 15; // Left margin
  const topMargin = 10;
  if (payload?.logoUrl) {
    doc.addImage(payload?.logoUrl, "PNG", 10, 10, 20, 20);
  }
  if (payload?.qrCode) {
    doc.addImage(payload?.qrCode ?? "", "PNG", 15, 25, 25, 25);
  }
  doc.setFont("Arial", 'normal');
  doc.setFontSize(11);
  // supplier value
  doc.text(payload?.supplierName ?? '', pageWidth - rightMargin, topMargin, { align: 'right' })
  doc.text(`(Company no: ${payload?.supplierRegistrationNo ?? ''})`, pageWidth - rightMargin, topMargin + 5, { align: 'right' })
  doc.text(payload?.supplierSplittedAddress[0] ?? '', pageWidth - rightMargin, topMargin + 10, { align: 'right' })
  doc.text(payload?.supplierSplittedAddress[1] ?? '', pageWidth - rightMargin, topMargin + 15, { align: 'right' })
  doc.text(payload?.supplierSplittedAddress[2] ?? '', pageWidth - rightMargin, topMargin + 20, { align: 'right' })
  doc.text(`${payload?.supplierSplittedAddress[3] ?? ''} , ${payload?.supplierSplittedAddress[4]}`, pageWidth - rightMargin, topMargin + 25, { align: 'right' })
  doc.text(`Telephone ${payload?.supplierContact ?? ''}`, pageWidth - rightMargin, topMargin + 30, { align: 'right' })
  doc.text(`SST Reg. No.  ${payload?.supplierSstRegistrationNumber ?? ''}`, pageWidth - rightMargin, topMargin + 35, { align: 'right' })

  const invoiceWidth = doc.getTextWidth('Invoice');
  doc.setFont("Arial", 'bold');
  doc.setFontSize(16);
  doc.text('INVOICE', (pageWidth - invoiceWidth) / 2, topMargin + 45);
  // buyer value
  doc.setFont("Arial", 'bold');
  doc.setFontSize(11);
  doc.text(payload?.buyerName ?? '', leftMargin, topMargin + 55, { align: 'left' })
  doc.setFont("Arial", 'normal');
  doc.text(payload?.buyerSplittedAddress[0] ?? '', leftMargin, topMargin + 60, { align: 'left' })
  doc.text(payload?.buyerSplittedAddress[1] ?? '', leftMargin, topMargin + 65, { align: 'left' })
  doc.text(payload?.buyerSplittedAddress[2] ?? '', leftMargin, topMargin + 70, { align: 'left' })
  doc.text(`${payload?.buyer?.country?.countryName ?? ''}`, leftMargin, topMargin + 75, { align: 'left' })

  const vendorContent = [{
    text: 'Vendor No.',
    value: payload?.vendorNo ?? 'xxxxx',
  },
  {
    text: 'EMEPMI Proj Mgr ',
    value: payload?.emepmiProjMgr
  },
  {
    text: 'PRW Project No. ',
    value: payload?.prwProjectNo
  },
  {
    text: 'SES Due Date ',
    value: payload?.sesDueDate ?? 'xxxxxx'
  },
  {
    text: 'SES Rep Email ',
    value: payload?.sesRepEmail
  },
  ]

  let vendorContentY = topMargin + 85;

  vendorContent.forEach((line, index) => {
    if (line.value) {
      doc.text(line.text, leftMargin, vendorContentY);
      doc.text(line.value, leftMargin + 30, vendorContentY);
      vendorContentY += 5; // 
    }
  })


  // Invoice 

  const invoiceContent = [
    {
      text: 'Invoice No. ',
      value: payload?.eInvoiceCode
    },
    {
      text: 'Invoice Date ',
      value: payload?.eInvoiceDate
    },
    {
      text: 'Contract No. ',
      value: payload?.supplierContact
    },
    {
      text: 'PO No.',
      value: payload?.poNo
    },
    {
      text: 'AFS No. ',
      value: payload?.afsNo
    },
    {
      text: 'SES No. ',
      value: payload?.sesNo
    },
  ]


  let invoiceContentY = topMargin + 55;

  invoiceContent.forEach((line, index) => {
    if (line.value) {
      doc.text(line.text, leftMargin + 125, invoiceContentY);
      doc.text(line.value, leftMargin + 155, invoiceContentY);
      invoiceContentY += 5; // 
    }
  })

  doc.setFont("Arial", 'bold');
  const projectDesWidth = doc.getTextWidth('Project Description :')
  const projectDesY = vendorContent.length + vendorContentY
  doc.text('Project Description :', leftMargin, projectDesY, { align: 'left' })
  doc.text('xxxxxx', leftMargin + projectDesWidth + 5, projectDesY, { align: 'left' })

  // Manhours for Period Date	
  // Local Personnel Hours	
  // SST Tax Code	
  // Expenses Claim for Period Date	
  // Personnel	Service Tax	
  // Project	Vendor Name & Inv No.	
  // Delivery Date
  // Credit Note for	Manhour for Period Date	
  // Overcharge Hours for	
  // PAF No.	
  // DOH	
  // Fee (Profit)	
  // Fee (Non-Profit)	
  // Project	To Cancel / Offset Inv 	
  // Delivery Date:

  const tableValue = [
    {
      lable: 'Expenses Claim for Period Date',
      value: payload?.expenseClaimForPeriodDate ?? "+++",
      sstTaxCode: '',
      amount: ''
    },
    {
      lable: 'Personnel',
      value: payload?.personnel ?? '++++',
      sstTaxCode: payload?.personnelSstTaxCode ?? 'xxx',
      amount: payload?.personnelAmount ?? '235.5'
    },
    {
      lable: 'Manhours for Period Date',
      value: payload?.manhourForPeriodDate,
      sstTaxCode: payload?.manhourForPeriodDateSstTaxCode,
      amount: payload?.manhourForPeriodDateAmount
    },
    {
      lable: 'Local Personnel Hours',
      value: payload?.localPersonalHours,
      sstTaxCode: payload?.localPersonalHoursSstTaxCode,
      amount: payload?.localPersonalHoursAmount
    },
    {
      lable: 'Project',
      value: payload?.project,
      sstTaxCode: '',
      amount: ''
    },
    {
      lable: 'Vendor Name & Inv No.',
      value: (payload?.vandorName && payload?.invNo) ? `${payload?.vandorName} Invoice No. ${payload?.invNo}` : '',
      sstTaxCode: payload?.vandorNameSstTaxCode,
      amount: payload?.amount
    },
    {
      lable: 'Delivery Date',
      value: payload?.deliveryDate ?? 'ccc',
      sstTaxCode: '',
      amount: ''
    },
    {
      lable: 'Overcharge Hours for',
      value: payload?.overChargeHoursFor,
      sstTaxCode: '',
      amount: ''
    },
    {
      lable: 'PAF No.',
      value: payload?.pafNo,
      sstTaxCode: '',
      amount: ''
    },
    {
      lable: 'Credit Note for',
      value: payload?.creditNoteFor,
      sstTaxCode: '',
      amount: ''
    },
  ]

  //Table Header
  const tableHeaders = [
    "Description",
    "SST Tax Code",
    "Amount (MYR)",
  ];

  const tableStartY = projectDesY + 5;

  const itemsData: any[] = tableValue.map((inv: any) => [
    inv.value ? `${inv.lable} ${inv.value}` : '',
    inv.sstTaxCode,
    inv.amount
  ]);

  const columnWidths = [120, 40, 20];
  // //Table Header
  // autoTable(doc,{
  //   head: [tableHeaders],
  //   body: itemsData,
  //   theme: 'grid',
  //   startY: tableStartY, // Starting Y position for the table
  //   headStyles: {
  //     fillColor: 'white',
  //     textColor: 'black',
  //     fontStyle: 'bold',
  //     fontSize: 12, // Adjust the font size as needed
  //     font: 'times', // Set the font family
  //     halign: 'left',
  //   },
  //   columnStyles: {
  //     0: { cellWidth: columnWidths[0], halign: "left" }, // Adjust column widths as needed
  //     1: { cellWidth: columnWidths[1], halign: "center" },
  //     2: { cellWidth: columnWidths[2], halign: "right" },
  //   },
  //   bodyStyles: {
  //     fontSize: 12, // Adjust the font size for the body
  //     font: 'times', // Set the font family for the body
  //     cellPadding: { top: 1, right: 3, bottom: 1, left: 3 }, // Adjust cell padding
  //     textColor: [0, 0, 0], // Set text color for the body
  //   },
  //   margin: { top: 5, left: 15 },
  // });

  const desY = projectDesY + 5
  doc.rect(leftMargin, desY, 110, 8);
  doc.text('Description', leftMargin + 0.5, desY + 5)

  doc.rect(125, desY, 40, 8);
  doc.text('SST Tax Code', 145, desY + 5, { align: 'center' })

  doc.rect(165, desY, 30, 8);
  doc.text('Amount(MYR)', 180, desY + 5, { align: 'center' })

  let tableLengthY = desY + 13;
  let tableLength = 8;
  tableValue.forEach((line, index) => {
    if (line.value) {
      const lableLength = doc.getTextWidth(line.lable)
      doc.setFont("Arial", 'normal');
      doc.text(line.lable, leftMargin + 0.5, tableLengthY);
      doc.text(line.value, leftMargin + lableLength + 2.5, tableLengthY);
      doc.text(line.sstTaxCode, leftMargin + 125, tableLengthY, { align: 'center' });
      doc.text(line.amount, pageWidth - leftMargin - 2, tableLengthY, { align: 'right' });
      tableLengthY += 10; // 
      tableLength += 10;
    }
  })

  doc.rect(leftMargin, desY + 8, 110, tableLength)
  doc.rect(125, desY + 8, 40, tableLength)
  doc.rect(165, desY + 8, 30, tableLength)


  // total summary
  const totalAmountSummary = desY + 8 + tableLength;
  doc.rect(leftMargin, totalAmountSummary, 150, 16)
  doc.text('Total Excluding Service Tax', pageWidth - leftMargin - 32, totalAmountSummary + 5, { align: 'right' });
  doc.text(`Service Tax ${payload.taxType}`, pageWidth - leftMargin - 32, totalAmountSummary + 10, { align: 'right' });
  doc.setFont("Arial", 'bold');
  doc.text('Total Amount Due This Invoice', pageWidth - leftMargin - 32, totalAmountSummary + 15, { align: 'right' });


  doc.rect(165, totalAmountSummary, 30, 16)
  doc.setFont("Arial", 'normal');
  doc.text(payload.totalExcludingTax, pageWidth - leftMargin - 2, totalAmountSummary + 5, { align: 'right' });
  doc.text(payload.totalTaxAmount, pageWidth - leftMargin - 2, totalAmountSummary + 10, { align: 'right' });
  doc.setFont("Arial", 'bold');
  doc.text(payload.totalPayableAmount, pageWidth - leftMargin - 2, totalAmountSummary + 15, { align: 'right' });

  doc.text(`Amount due in words : Malaysian Ringgit ${payload.totalPayableAmountInWord}`, leftMargin, totalAmountSummary + 25, { align: 'left' });


  doc.setFont("Arial", 'italic', 'normal');
  doc.text(`Please direct payment to : `, leftMargin, totalAmountSummary + 45, { align: 'left' });
  doc.setFont("Arial", 'bold');
  doc.text(`HSBC BANK MALAYSIA BERHAD `, leftMargin, totalAmountSummary + 50, { align: 'left' });
  doc.setFont("Arial", 'italic', 'normal');
  doc.text(`Level 2, Menara IQ`, leftMargin, totalAmountSummary + 55, { align: 'left' });
  doc.text(`Lingkaran TRX `, leftMargin, totalAmountSummary + 60, { align: 'left' });
  doc.text(`55188 Tun Razak Exchange`, leftMargin, totalAmountSummary + 65, { align: 'left' });
  doc.setFont("Arial", 'bold');
  doc.text(`Kuala Lumpur, Malaysia`, leftMargin, totalAmountSummary + 70, { align: 'left' });
  doc.setFont("Arial", 'normal');
  doc.text(`Account No. 301-337564-001 (MYR) `, leftMargin, totalAmountSummary + 75, { align: 'left' });
  doc.text(`BIC : HBMBMYKL`, leftMargin, totalAmountSummary + 80, { align: 'left' });


  doc.rect(125, totalAmountSummary + 50, 70, 24);

  doc.text(`Perunding Ranhill Worley Sdn Bhd`, 160, totalAmountSummary + 78, { align: 'center' });
  doc.text(`Authorised Signatory`, 160, totalAmountSummary + 83, { align: 'center' });
  // Return the PDF as a buffer
  return Buffer.from(doc.output("arraybuffer"));
}
