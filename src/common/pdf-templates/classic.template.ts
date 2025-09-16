
import { jsPDF } from "jspdf";
import { IMarkupPayload } from "../../modules/invoice/services/pdf-invoice.service";
export const classicTemplate = (payload: IMarkupPayload): Buffer => {
  const doc = new jsPDF();

  // Add logo
  if (payload?.logoUrl) {
    doc.addImage(payload?.logoUrl, "PNG", 10, 10, 20, 20);
  }
  // Set common properties
  const pageWidth = doc.internal.pageSize.width;
  const rightMargin = 10; // Consistent right margin
  const leftMargin = 10; // Left margin

  // Define header text lines
  const headerLines = [
    `${payload?.supplier?.name}`, // Bold
    `${payload?.supplierSplittedAddress[0]}`, // Bold
    `${payload?.supplierSplittedAddress[1]}`,
    `${payload?.supplierSplittedAddress[2]}`,
    `${payload?.supplierSplittedAddress[3]}`,
    `${payload?.supplierSplittedAddress[4]}`,
    `Tel : ${payload?.supplierContact} Fax : ${payload?.supplierWebsite ?? ""}`,
  ];

  // Adjust header font size
  const headerFontSize = 10; // Smaller font size for the header
  const lineHeight = headerFontSize * 0.35; // Adjust line height for smaller font
  const textWidth = Math.max(...headerLines.map((line) => {
    doc.setFontSize(headerFontSize); // Ensure font size is applied
    return doc.getTextWidth(line + 2);
  }));
  const borderX = pageWidth - textWidth - leftMargin * 3; // Ensure consistent right margin
  const borderY = 10; // Top margin
  const borderWidth = textWidth + leftMargin + rightMargin; // No extra padding
  const borderHeight = headerLines.length * lineHeight + 0.5; // No extra padding

  // Draw header border
  doc.setDrawColor(0); // Black border
  doc.rect(borderX, borderY, borderWidth, borderHeight);

  // Add text inside the header border
  headerLines.forEach((line, i) => {
    doc.setFontSize(headerFontSize); // Smaller font size
    if (i < 2) {
      doc.setFont("helvetica", "bold"); // Bold font for the first two lines
    } else {
      doc.setFont("helvetica", "normal"); // Normal font for the rest
    }
    doc.text(line, borderX + 1, borderY + (i + 1) * lineHeight, { align: "left" });
  });

  // Add TAX INVOICE section with a full-width border
  const taxInvoiceText = payload?.invoiceTypeCode == '02' ? `CREDIT NOTE ${payload?.eInvoiceCode}` : `TAX INVOICE ${payload?.eInvoiceCode}`;
  const pageText = "Page 1 of 1";

  // Position the full-width border immediately below the header
  const fullBorderY = borderY + borderHeight; // Position right after header
  const fullBorderHeight = 8; // Border height with no padding

  // Draw the full-width border with no padding
  doc.rect(leftMargin, fullBorderY, pageWidth - leftMargin - rightMargin - 35, fullBorderHeight);

  // Add TAX INVOICE text inside the border (aligned left)
  doc.setFont("helvetica", 'bold');
  doc.setFontSize(16);
  doc.text(taxInvoiceText, leftMargin + 1, fullBorderY + 6, { align: "left" }); // Slight adjustment to fit within the border

  // Add Page number inside the border (aligned right)

  doc.rect(165, fullBorderY, pageWidth - 165 - rightMargin, fullBorderHeight);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(pageText, pageWidth - rightMargin, fullBorderY + 5, { align: "right" }); // Align page text inside the border

  // REGISTRATION title
  const regHeight = borderY + fullBorderY + 2;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("REGISTRATION #:", leftMargin, regHeight, { align: "left" });

  // REGISTRATION details (buyer name)
  const regDetailsHeight = borderY + regHeight - 5;
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(11);
  doc.text(`${payload?.buyer?.name}`, leftMargin + 11, regDetailsHeight, { align: "left" });

  // REGISTRATION details (buyer address 0)
  const regDetailsbuyerAddress0Height = borderY + regDetailsHeight - 5;
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(11);
  doc.text(`${payload?.buyerSplittedAddress[0]}`, leftMargin + 11, regDetailsbuyerAddress0Height, { align: "left" });

  // REGISTRATION details (buyer address 1)
  const regDetailsbuyerAddress1Height = borderY + regDetailsbuyerAddress0Height - 5;
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(11);
  doc.text(`${payload?.buyerSplittedAddress[1]}`, leftMargin + 11, regDetailsbuyerAddress1Height, { align: "left" });

  // REGISTRATION details (buyer address 2)
  const regDetailsbuyerAddress2Height = borderY + regDetailsbuyerAddress1Height - 5;
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(11);
  doc.text(`${payload?.buyer?.postCode} ${payload?.buyer?.state?.stateName}`, leftMargin + 11, regDetailsbuyerAddress2Height, { align: "left" });

  // REGISTRATION details (buyer address 3)
  const regDetailsbuyerAddress3Height = borderY + regDetailsbuyerAddress2Height - 5;
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(11);
  doc.text(`${payload?.buyer?.country?.countryName}`, leftMargin + 11, regDetailsbuyerAddress3Height, { align: "left" });

  // invoice date title
  const invX = 125;
  const invoiceDate = borderY + regHeight - 5;
  doc.rect(invX, invoiceDate - 3, pageWidth - 170, 4);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("INVOICE DATE", invX + 0.5, invoiceDate + 0.5, { align: "left" });

  // invoice date value
  const invoiceDateValue = borderY + regHeight - 5;
  const invDateValueWidth = pageWidth - 165 - rightMargin;
  doc.rect(165, invoiceDateValue - 3, invDateValueWidth, 4);
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(9);
  doc.text(`${payload?.eInvoiceDate}`, 165.5, invoiceDateValue + 0.5, { align: "left" });

  // customer id title
  const custId = borderY + regDetailsHeight - 5;
  doc.rect(invX, custId - 3.5, pageWidth - 170, 4);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("CUSTOMER ID", invX + 0.5, custId, { align: "left" });

  // customer id value
  const customerIdValue = borderY + regDetailsHeight - 5;
  const customerIdValueWidth = pageWidth - 165 - rightMargin;
  doc.rect(165, customerIdValue - 3.5, customerIdValueWidth, 4);
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(9);
  doc.text(`${payload?.extraFields?.customerId ? payload?.extraFields?.customerId : ""}`, 165.5, customerIdValue, { align: "left" });


  if (payload.invoiceTypeCode != '02') {
    // SHIPMENT title
    const shipmentId = borderY + regDetailsbuyerAddress0Height - 5;
    doc.rect(invX, shipmentId - 4, pageWidth - 170, 4);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("SHIPMENT", invX + 0.5, shipmentId - 1, { align: "left" });

    // shipmentId value
    const shipmentIdValue = borderY + regDetailsbuyerAddress0Height - 5;
    const shipmentIdValueWidth = pageWidth - 165 - rightMargin;
    doc.rect(165, shipmentIdValue - 4, shipmentIdValueWidth, 4);
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(`${payload?.extraFields?.operator?.ID ? payload?.extraFields?.operator?.ID : ""} `, 165.5, shipmentIdValue - 1, { align: "left" });

    // DUE DATE title
    const dueDateId = borderY + regDetailsbuyerAddress1Height - 5;
    doc.rect(invX, dueDateId - 4, pageWidth - 170, 4);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("DUE DATE", invX + 0.5, dueDateId - 1, { align: "left" });

    // DUE DATE value
    const dueDateIdValue = borderY + regDetailsbuyerAddress1Height - 5;
    const dueDateIdValueWidth = pageWidth - 165 - rightMargin;
    doc.rect(165, dueDateIdValue - 4, dueDateIdValueWidth, 4);
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(`${payload?.extraFields?.invoiceDueDate ? payload?.extraFields?.invoiceDueDate : ""}`, 165.5, dueDateIdValue - 1, { align: "left" });

    // TERMS title
    const termsId = borderY + regDetailsbuyerAddress2Height - 5;
    doc.rect(invX, termsId - 4, pageWidth - 170, 4);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("TERMS", invX + 0.5, termsId - 1, { align: "left" });

    // TERMS value
    const termsIdValue = borderY + regDetailsbuyerAddress2Height - 5;
    const termsIdValueValueWidth = pageWidth - 165 - rightMargin;
    doc.rect(165, termsIdValue - 4, termsIdValueValueWidth, 4);
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(`${payload?.extraFields?.terms ? payload?.extraFields?.terms : ""}`, 165.5, termsIdValue - 1, { align: "left" });
  } else {
    // DECLARATION title
    const declarationId = borderY + regDetailsbuyerAddress0Height - 5;
    doc.rect(invX, declarationId - 4, pageWidth - 170, 4);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("DECLARATION", invX + 0.5, declarationId - 1, { align: "left" });

    // DECLARATION value
    const declarationIdValue = borderY + regDetailsbuyerAddress0Height - 5;
    const interComsIdValueValueValueWidth = pageWidth - 165 - rightMargin;
    doc.rect(165, declarationIdValue - 4, interComsIdValueValueValueWidth, 4);
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(`${payload?.incoterms ? payload?.incoterms : ""}`, 165.5, declarationIdValue - 1, { align: "left" });

  }
  // INCOTERM title
  let interComsId
  let interComsIdValue
  if (payload.invoiceTypeCode == '02') {
    interComsId = borderY + regDetailsbuyerAddress1Height - 5;
  } else {
    interComsId = borderY + regDetailsbuyerAddress3Height - 5;
  }
  doc.rect(invX, interComsId - 4, pageWidth - 170, 4);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("INCOTERM", invX + 0.5, interComsId - 1, { align: "left" });

  // INCOTERM value
  if (payload.invoiceTypeCode == '02') {
    interComsIdValue = borderY + regDetailsbuyerAddress1Height - 5;
  } else {
    interComsIdValue = borderY + regDetailsbuyerAddress3Height - 5;
  }
  const interComsIdValueValueValueWidth = pageWidth - 165 - rightMargin;
  doc.rect(165, interComsIdValue - 4, interComsIdValueValueValueWidth, 4);
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(9);
  doc.text(`${payload?.incoterms ? payload?.incoterms : ""}`, 165.5, interComsIdValue - 1, { align: "left" });

  const referencesHeight = borderY + interComsIdValue - 5;
  const consoleNoIdValue = borderY + referencesHeight - 2;
  // const referencesHeight = borderY + interComsIdValue - 5;
  if (payload.invoiceTypeCode != '02') {
    //References 
    doc.rect(leftMargin, interComsIdValue, pageWidth - leftMargin - rightMargin, 8);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(8);
    doc.text("References", leftMargin + 0.5, referencesHeight - 2, { align: "left" });

    // reference value
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(8);
    doc.text(payload?.extraFields?.reference ?? "N/A", leftMargin + 0.5, referencesHeight + 2, { align: "left" });

    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text('**Try the GEODIS e-Booking tool available for you through the IRIS portal**', leftMargin, borderY + referencesHeight - 4, { align: "left" });
    doc.text('*********************************************************************', leftMargin, borderY + referencesHeight - 1, { align: "left" });
    // CONSOL NUMBER  title
    const consoleNoHeight = borderY + referencesHeight - 2;
    doc.rect(invX, consoleNoHeight - 4, pageWidth - 170, 4);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("CONSOL NUMBER", invX + 0.5, consoleNoHeight - 1, { align: "left" });

    // CONSOL NUMBER  value
    const consoleNoValueValueValueWidth = pageWidth - 165 - rightMargin;
    doc.rect(165, consoleNoIdValue - 4, consoleNoValueValueValueWidth, 4);
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(`${payload?.extraFields?.consolNumber ? payload?.extraFields?.consolNumber : ""}`, 165.5, consoleNoIdValue - 1, { align: "left" });
  }


  //SHIPMENT DETAILS
  const shipmentDetailsHeight = borderY + consoleNoIdValue - 5;
  doc.rect(leftMargin, shipmentDetailsHeight - 4, pageWidth - leftMargin - rightMargin, 4);
  doc.setFont("LiberationSans_cn", "bold");
  if (payload.invoiceTypeCode == '02') {
    doc.text("BROKERAGE DETAILS", leftMargin + 0.5, (shipmentDetailsHeight - 1), { align: "left" });
  } else {
    doc.text("SHIPMENT DETAILS", leftMargin + 0.5, (shipmentDetailsHeight - 1), { align: "left" });
  }

  //SHIPMENT DETAILS value
  doc.setFontSize(8);
  doc.text(`Issued By  ${payload?.extraFields?.operator.ID ?? ''} Phone: ${payload?.extraFields?.operator?.ContactNumber ?? ''} ${payload?.extraFields?.operator?.OperatorEmail ?? ''}`, pageWidth - rightMargin - 1, (shipmentDetailsHeight - 1), { align: "right" });

  // Shipper title
  const shipperHeight = shipmentDetailsHeight + 0.5;
  doc.rect(leftMargin, shipperHeight, (pageWidth - leftMargin - rightMargin) / 2, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("SHIPPER", leftMargin + 0.5, (shipperHeight + 3), { align: "left" });

  // Shipper value
  doc.setFont("LiberationSans_cn", "normal");
  doc.text(`${payload?.extraFields?.shipper ?? ''}`, leftMargin + 0.5, (shipperHeight + 6), { align: "left" });

  // CONSIGNEE title
  const consigneeX = ((pageWidth - leftMargin - rightMargin) / 2) + 10;
  doc.rect(consigneeX, shipperHeight, ((pageWidth - leftMargin - rightMargin) / 2), 4);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("CONSIGNEE", consigneeX + 0.5, (shipperHeight + 3), { align: "left" });

  // CONSIGNEE value
  doc.rect(consigneeX, shipperHeight + 4, ((pageWidth - leftMargin - rightMargin) / 2), 4);
  doc.setFont("LiberationSans_cn", "normal");
  doc.text(`${payload?.extraFields?.consignee ?? ''}`, consigneeX + 1, (shipperHeight + 7), { align: "left" });


  let referenceHeight = borderY + shipperHeight - 1;
  const goodsdesHeight = borderY + referenceHeight - 1;

  if (payload.invoiceTypeCode == '02') {
    //SUPPLIER'S INVOICE NUMBER(S)
    const supplierInvNoHeight = borderY + shipperHeight - 1;
    doc.rect(leftMargin, supplierInvNoHeight, (pageWidth - leftMargin - rightMargin) / 2, 8);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("SUPPLIER'S INVOICE NUMBER(S)", leftMargin + 0.5, (supplierInvNoHeight + 3), { align: "left" });

    ///SUPPLIER'S INVOICE NUMBER(S) value
    doc.setFont("LiberationSans_cn", "normal");
    doc.text(`${payload?.extraFields?.supplierInvNo ?? ''}`, leftMargin + 0.5, (supplierInvNoHeight + 6), { align: "left" });

    // creditNote Goods Description
    const goodsDesX = ((pageWidth - leftMargin - rightMargin) / 2) + 10;
    doc.rect(goodsDesX, supplierInvNoHeight, ((pageWidth - leftMargin - rightMargin) / 2), 8);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("GOODS DESCRIPTION", goodsDesX + 0.5, (supplierInvNoHeight + 3), { align: "left" });

    ///SUPPLIER'S INVOICE NUMBER(S) value
    doc.setFont("LiberationSans_cn", "normal");
    doc.text(`${payload?.extraFields?.goodsDescription ?? ''}`, goodsDesX + 0.5, (supplierInvNoHeight + 6), { align: "left" });

  } else {
    //Reference 
    doc.rect(leftMargin, referenceHeight - 0.5, pageWidth - leftMargin - rightMargin, 4);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("REFERENCE", leftMargin + 0.5, referenceHeight + 2.5, { align: "left" });

    // reference value
    doc.rect(leftMargin, referenceHeight + 3.5, pageWidth - leftMargin - rightMargin, 4);
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(8);
    doc.text("", leftMargin + 0.5, referenceHeight + 6, { align: "left" });

    //GOODS DESCRIPTION 
    doc.rect(leftMargin, goodsdesHeight - 1, pageWidth - leftMargin - rightMargin, 4);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("GOODS DESCRIPTION", leftMargin + 0.5, goodsdesHeight + 1.5, { align: "left" });

    // GOODS DESCRIPTION value
    doc.rect(leftMargin, goodsdesHeight + 3, pageWidth - leftMargin - rightMargin, 4);
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(8);
    doc.text(`${payload?.extraFields?.goodsDescription ?? ''}`, leftMargin + 0.5, goodsdesHeight + 5.5, { align: "left" });
  }

  // IMPORT CUSTOMS BROKER
  let importY;
  if (payload.invoiceTypeCode == '02') {
    importY = goodsdesHeight;
  } else {
    importY = borderY + goodsdesHeight - 2;
  }

  if (payload.invoiceTypeCode == '02') {
    //SUPPLIER'S INVOICE NUMBER(S)
    doc.rect(leftMargin, importY - 0.5, (pageWidth - leftMargin - rightMargin) / 2, 8);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("ORDER NUMBERS / REFERENCE", leftMargin + 0.5, (importY + 3), { align: "left" });

    ///SUPPLIER'S INVOICE NUMBER(S) value
    doc.setFont("LiberationSans_cn", "normal");
    doc.text(`${payload?.extraFields?.supplierInvNo ?? ''}`, leftMargin + 0.5, (importY + 6), { align: "left" });

  }
  else {

    const importWidth = ((pageWidth - leftMargin - rightMargin) / 2) * 0.66;
    doc.rect(leftMargin, importY - 0.5, importWidth - 0.5, 8);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("IMPORT CUSTOMS BROKER", leftMargin + 0.5, importY + 3, { align: "left" });

    // WEIGHT
    const weightX = leftMargin + importWidth + 0.5;
    const weightWidth = ((pageWidth - leftMargin - rightMargin) / 2) * 0.33;
    doc.rect(weightX, importY - 0.5, weightWidth - 0.5, 8);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("WEIGHT", weightX + 0.5, importY + 3, { align: "left" });
    doc.rect(weightX, importY - 0.5, weightWidth - 0.5, 8);

    // WEIGHT value
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(`${payload?.extraFields?.actualWeight ?? ''} KG`, weightX + 0.5, importY + 6, { align: "left" });
  }


  // VOLUME
  const volumeX = ((pageWidth - leftMargin - rightMargin) / 2) + 10;
  const volumeWidth = ((pageWidth - leftMargin - rightMargin) / 2) * 0.33;
  doc.rect(volumeX, importY - 0.5, volumeWidth - 0.5, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("VOLUME", volumeX + 0.5, importY + 3, { align: "left" });

  // VOLUME value
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(9);
  doc.text(`${payload?.extraFields?.actualVolume ?? ''} ${payload?.extraFields?.unitOfVolume ?? ''}`, volumeX + 0.5, importY + 6, { align: "left" });

  if (payload.invoiceTypeCode == '02') {

    // WEIGHT
    const weightX = volumeX + volumeWidth + 0.5;
    const weightWidth = ((pageWidth - leftMargin - rightMargin) / 2) * 0.33;
    doc.rect(weightX, importY - 0.5, weightWidth - 0.5, 8);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("WEIGHT", weightX + 0.5, importY + 3, { align: "left" });
    doc.rect(weightX, importY - 0.5, weightWidth - 0.5, 8);

    // WEIGHT value
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(`${payload?.extraFields?.actualWeight ?? ''} KG`, weightX + 0.5, importY + 6, { align: "left" });

  } else {
    // CHARGEABLE
    const chargeableX = volumeX + volumeWidth + 0.5;
    const chargeableWidth = ((pageWidth - leftMargin - rightMargin) / 2) * 0.33;
    doc.rect(chargeableX, importY - 0.5, chargeableWidth - 0.5, 8);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("CHARGEABLE", chargeableX + 0.5, importY + 3, { align: "left" });

    // CHARGEABLE value
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(`${payload?.extraFields?.chargebleWeight ?? ''} ${payload?.extraFields?.unitOfVolume ?? ''}`, chargeableX + 0.5, importY + 6, { align: "left" });
  }


  // PACKAGES

  const packageWidth = ((pageWidth - leftMargin - rightMargin) / 2) * 0.33;
  const packageX = (volumeX + volumeWidth + 0.5) + packageWidth + 0.5;
  doc.rect(packageX, importY - 0.5, packageWidth, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("PACKAGES", packageX + 0.5, importY + 3, { align: "left" });

  // PACKAGES value
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(9);
  doc.text(`${payload?.extraFields?.totalPackageCount ?? ''} PLT`, packageX + 0.5, importY + 6, { align: "left" });

  // VESSEL
  const vesselY = borderY + importY - 2;
  const vesselWidth = ((pageWidth - leftMargin - rightMargin) / 2) + 1;
  doc.rect(leftMargin, vesselY, vesselWidth - 1, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("VESSEL / VOYAGE /IMO(LLOYDS)", leftMargin + 0.5, vesselY + 3, { align: "left" });

  // VESSEL value
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(9);
  doc.text(`${payload?.extraFields?.vessel ?? ''} ${payload?.extraFields?.voyage ? '/' : ''} ${payload?.extraFields?.voyage ?? ''}`, leftMargin + 0.5, vesselY + 6, { align: "left" });

  // OCEAN
  const oceanX = leftMargin + vesselWidth - 0.5;
  const oceanWidth = (pageWidth - leftMargin - rightMargin) / 4;
  doc.rect(oceanX, vesselY, oceanWidth - 1, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("OCEAN BILL OF LADING", oceanX + 0.5, vesselY + 3, {
    align: "left",
  });

  // OCEAN value
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(9);
  doc.text(
    `${payload?.extraFields?.masterBills ?? ""} `,
    oceanX + 0.5,
    vesselY + 6,
    { align: "left" }
  );

  // HOUSE BILL
  const houseBillX = oceanX + oceanWidth;
  const houseBillWidth = (pageWidth - leftMargin - rightMargin) / 4;
  doc.rect(houseBillX, vesselY, houseBillWidth - 0.25, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("HOUSE BILL OF LADING", houseBillX, vesselY + 3, {
    align: "left",
  });

  // HOUSE value
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(9);
  doc.text(
    `${payload?.extraFields?.jobHouseBill ?? ""} `,
    houseBillX + 0.5,
    vesselY + 6,
    { align: "left" }
  );

  // GOODS COLLECTED FROM
  const goodsCollectFromY = borderY + vesselY - 2;
  const goodsCollectFromWidth =
    ((pageWidth - leftMargin - rightMargin) / 2) * 0.75;
  doc.rect(leftMargin, goodsCollectFromY, goodsCollectFromWidth - 0.5, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(7);
  doc.text("GOODS COLLECTED FROM", leftMargin + 0.5, goodsCollectFromY + 3, {
    align: "left",
  });

  // OODS COLLECTED FROM value
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(7);
  doc.text(
    `${payload?.extraFields?.supplierPort ?? ""}   = ${payload?.supplier?.city ?? ""
    }`,
    doc.getTextWidth("GOODS COLLECTED FROM") + leftMargin + 5,
    goodsCollectFromY + 3,
    { align: "left" }
  );
  doc.text(
    ` ${payload?.supplier?.country?.countryName ?? ""}`,
    goodsCollectFromWidth - 12,
    goodsCollectFromY + 6,
    { align: "left" }
  );

  //ETD goods collected from
  const ETDX = leftMargin + goodsCollectFromWidth;
  const ETDWidth = ((pageWidth - leftMargin - rightMargin) / 2) * 0.25 + 0.5;
  doc.rect(ETDX, goodsCollectFromY, ETDWidth - 1, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(7);
  doc.text("ETD", ETDX + 0.5, goodsCollectFromY + 3, { align: "left" });

  //ETD goods collected from value
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(7);
  doc.text(`${null}`, ETDX + 7.5, goodsCollectFromY + 3, { align: "left" });

  // GOODS COLLECTED TO
  const goodsCollectToX = ETDX + ETDWidth - 0.5;
  const goodsCollectToWidth =
    ((pageWidth - leftMargin - rightMargin) / 2) * 0.75;
  doc.rect(goodsCollectToX, goodsCollectFromY, goodsCollectToWidth - 1, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(7);
  doc.text("GOODS COLLECTED TO", goodsCollectToX + 0.5, goodsCollectFromY + 3, {
    align: "left",
  });

  // GOODS COLLECTED To value
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(6);
  doc.text(
    `${payload?.extraFields?.customerPort ?? ""} = ${payload?.buyer?.city ?? ""
    }`,
    doc.getTextWidth("GOODS COLLECTED TO") + goodsCollectToX + 12,
    goodsCollectFromY + 3,
    { align: "left" }
  );
  doc.text(
    ` ${payload?.buyer?.country?.countryName ?? ""}`,
    doc.getTextWidth("GOODS COLLECTED TO") + goodsCollectToX + 22,
    goodsCollectFromY + 6,
    { align: "left" }
  );

  //ETA goods collected TO
  const ETAX = goodsCollectToWidth + goodsCollectToX - 0.5;
  const ETAWidth = ((pageWidth - leftMargin - rightMargin) / 2) * 0.25;
  doc.rect(ETAX, goodsCollectFromY, ETAWidth + 0.25, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(7);
  doc.text("ETA", ETAX + 0.5, goodsCollectFromY + 3, { align: "left" });

  //ETA goods collected from value
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(7);
  doc.text(`${null}`, ETAX + 7.5, goodsCollectFromY + 3, { align: "left" });

  // Origin
  const originY = borderY + goodsCollectFromY - 2;
  const originWidth = ((pageWidth - leftMargin - rightMargin) / 2) * 0.75;
  doc.rect(leftMargin, originY, originWidth - 0.5, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(7);
  doc.text("ORIGIN", leftMargin + 0.5, originY + 3, { align: "left" });

  // OODS COLLECTED FROM value
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(7);
  doc.text(
    `${payload?.extraFields?.shipmentOriginPortCode ?? ""}  ${payload?.extraFields?.shipmentOriginPortName ? "=" : ""
    } ${payload?.extraFields?.shipmentOriginPortName ?? ""}`,
    doc.getTextWidth("GOODS COLLECTED FROM") + leftMargin + 5,
    originY + 3,
    { align: "left" }
  );

  //ETD Origin
  const ETDOriginX = leftMargin + goodsCollectFromWidth;
  const ETDOriginWidth =
    ((pageWidth - leftMargin - rightMargin) / 2) * 0.25 + 0.5;
  doc.rect(ETDOriginX, originY, ETDOriginWidth - 1, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(7);
  doc.text("ETD", ETDOriginX + 0.5, originY + 3, { align: "left" });

  //ETD Origin value
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(7);
  doc.text(
    `${payload?.extraFields?.estimatedVoyageDepartureTime}`,
    ETDOriginX + 7.5,
    originY + 3,
    { align: "left" }
  );

  // DESTINATION
  doc.rect(goodsCollectToX, originY, goodsCollectToWidth - 0.5, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(7);
  doc.text("DESTINATION", goodsCollectToX + 0.5, originY + 3, {
    align: "left",
  });

  // DESTINATION value
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(6);
  doc.text(
    `${payload?.extraFields?.shipmentDestinationPortCode ?? ""} ${payload?.extraFields?.shipmentDestinationPortName ? "=" : ""
    } ${payload?.extraFields?.shipmentDestinationPortName ?? ""}`,
    doc.getTextWidth("GOODS COLLECTED TO") + goodsCollectToX + 12,
    originY + 3,
    { align: "left" }
  );

  //ETA goods collected TO
  const ETADestinationX = goodsCollectToWidth + goodsCollectToX - 0.5;
  const ETADestinationWidth =
    ((pageWidth - leftMargin - rightMargin) / 2) * 0.25;
  doc.rect(ETADestinationX, originY, ETADestinationWidth + 0.25, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(7);
  doc.text("ETA", ETADestinationX + 0.5, originY + 3, { align: "left" });

  //ETA goods collected from value
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(7);
  doc.text(
    `${payload?.extraFields?.estimatedVoyageArrival}`,
    ETADestinationX + 7.5,
    originY + 3,
    { align: "left" }
  );

  let containersY;
  let customEntryDetailsHeight: number;
  if (payload.invoiceTypeCode == "02") {
    customEntryDetailsHeight = borderY + originY;
    containersY = borderY + customEntryDetailsHeight - 1;
  } else {
    containersY = borderY + originY;
  }
  if (payload.invoiceTypeCode == "02") {
    customEntryDetailsHeight = borderY + originY;
    //CUSTOMS ENTRY DETAILS
    doc.rect(
      leftMargin,
      customEntryDetailsHeight - 0.5,
      (pageWidth - leftMargin - rightMargin) / 2,
      8
    );
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text(
      "CUSTOMS ENTRY DETAILS",
      leftMargin + 0.5,
      customEntryDetailsHeight + 3,
      { align: "left" }
    );

    //CUSTOMS ENTRY DETAILS value
    doc.setFont("LiberationSans_cn", "normal");
    doc.text(
      `${payload?.extraFields?.supplierInvNo ?? ""}`,
      leftMargin + 0.5,
      customEntryDetailsHeight + 6,
      { align: "left" }
    );

    // creditNote IMPORT CUSTOMS BROKER
    const importCustomsBrokerX =
      (pageWidth - leftMargin - rightMargin) / 2 + 10;
    doc.rect(
      importCustomsBrokerX,
      customEntryDetailsHeight - 0.5,
      (pageWidth - leftMargin - rightMargin) / 2,
      8
    );
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text(
      "IMPORT CUSTOMS BROKER",
      importCustomsBrokerX + 0.5,
      customEntryDetailsHeight + 3,
      { align: "left" }
    );

    //IMPORT CUSTOMS BROKER value
    doc.setFont("LiberationSans_cn", "normal");
    doc.text(
      `${payload?.extraFields?.goodsDescription ?? ""}`,
      importCustomsBrokerX + 0.5,
      customEntryDetailsHeight + 6,
      { align: "left" }
    );
  }

  // CONTAINERS
  doc.rect(
    leftMargin,
    containersY - 1,
    pageWidth - leftMargin - rightMargin,
    4
  );
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("CONTAINERS", leftMargin + 0.5, containersY + 2, { align: "left" });

  // CONTAINERS value
  const containersValueY = borderY + containersY - 5;
  doc.rect(
    leftMargin,
    containersValueY - 1.5,
    pageWidth - leftMargin - rightMargin,
    4
  );
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text(
    `${payload?.extraFields?.containers ?? ""}`,
    leftMargin + 0.5,
    containersValueY + 2,
    { align: "left" }
  );

  // CHARGES
  const chargesY = borderY + containersValueY - 5;
  doc.rect(leftMargin, chargesY - 1.5, pageWidth - leftMargin - rightMargin, 4);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("CHARGES", leftMargin + 0.5, chargesY + 1.5, { align: "left" });

  // DESCRIPTION
  const descriptionY = borderY + chargesY - 5;
  doc.rect(
    leftMargin,
    descriptionY - 1.5,
    pageWidth - leftMargin - rightMargin,
    4
  );
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("DESCRIPTION", leftMargin + 0.5, descriptionY + 1.5);

  let invoicedesY = borderY + descriptionY - 9;
  payload?.invoiceDetails?.forEach((details: { productDescription: any }) => {
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(
      `${details?.productDescription}`,
      leftMargin + 0.5,
      (invoicedesY += 4)
    );
  });

  // CHARGES IN MYR
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("CHARGES IN MYR", 200, descriptionY + 1.5, { align: "right" });

  let invoicedesChagesY = borderY + descriptionY - 9;
  // CHARGES IN MYR value
  payload?.invoiceDetails?.forEach((details: any) => {
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(`${details?.totalAmount}`, 200, (invoicedesChagesY += 4), {
      align: "right",
    });
  });

  // SERVICE TAX IN MYR
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("SERVICE TAX IN MYR", 150, descriptionY + 1.5, { align: "right" });

  let invoicedesServiceTaxY = borderY + descriptionY - 9;
  // SERVICE TAX IN MYR value
  payload?.invoiceDetails?.forEach((details: any) => {
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(
      `${details?.taxTypeDescription} ${details.taxRate} %= ${details.taxAmount}`,
      150,
      (invoicedesServiceTaxY += 4),
      { align: "right" }
    );
  });

  // TOTAL CHARGES
  const totalChargesY = borderY + descriptionY + payload.invoiceDetails.length + 20;
  doc.rect(leftMargin, totalChargesY - 1.5, pageWidth - leftMargin - rightMargin, 4);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("TOTAL CHARGES", leftMargin + 0.5, (totalChargesY + 1.5), { align: "left" });

  // long description
  const longDescriptionY = borderY + totalChargesY - 6;
  const longDescriptionWidth = (pageWidth - leftMargin - rightMargin) * 0.66;
  doc.rect(leftMargin, longDescriptionY - 0.5, longDescriptionWidth, 16);
  doc.setFont("LiberationSans_cn", "normal");
  doc.setFontSize(7);
  if (payload.invoiceTypeCode == '02') {
    doc.text(`Please contact us within 7 days should there be any discrepancies.`, leftMargin + 1, (longDescriptionY + 1.5), { align: "left" });

  } else {
    doc.text(`Important: ALL CHEQUE SHOULD BE CROSSED AND MADE PAYABLE TO "Geodis Malaysia Sdn Bhd" Any dispute,`, leftMargin + 1, (longDescriptionY + 1.5), { align: "left" });
    doc.text(`discrepancy or any supporting documents required must be noticed within 14 days. Failing which the invoice will be treated `, leftMargin + 1, (longDescriptionY + 3.5), { align: "left" });
    doc.text(`as true and correct. Any interest of 2% per month will be charged on invoice over due. `, leftMargin + 1, (longDescriptionY + 5.5), { align: "left" });
  }

  // sub total
  const subTotalX = leftMargin + longDescriptionWidth + 0.5;
  const subTotalWidth = ((pageWidth - leftMargin - rightMargin) * 0.33) * 0.4;
  const subTotalValueWidth = ((pageWidth - leftMargin - rightMargin) * 0.33) * 0.6;
  doc.rect(subTotalX, longDescriptionY - 0.5, subTotalWidth, 4);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("SUBTOTAL", (pageWidth - rightMargin - subTotalValueWidth) - 1.5, (longDescriptionY + 2.5), { align: "right" });

  // sub total value
  const subTotalValueX = subTotalWidth + subTotalX + 0.5;
  doc.rect(subTotalValueX, longDescriptionY - 0.5, subTotalValueWidth + 1, 4);
  doc.setFont("LiberationSans_cn", "normal");
  doc.text(`${payload?.totalExcludingTax ?? ''}`, pageWidth - rightMargin - 0.5, (longDescriptionY + 2.5), { align: "right" });


  // SERVICE TAX
  const serviceTaxY = borderY + longDescriptionY - 5;
  doc.rect(subTotalX, serviceTaxY - 1.5, subTotalWidth, 4);
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(9);
  doc.text("SERVICE TAX", (pageWidth - rightMargin - subTotalValueWidth) - 1.5, (serviceTaxY + 2), { align: "right" });

  //  SERVICE TAX value
  doc.rect(subTotalValueX, serviceTaxY - 1.5, subTotalValueWidth + 1, 4);
  doc.setFont("LiberationSans_cn", "normal");
  doc.text(`${payload?.totalTaxAmount ?? ''}`, pageWidth - rightMargin - 1, (serviceTaxY + 2), { align: "right" });

  // totalMYR
  const totalMYRY = borderY + serviceTaxY - 5;
  doc.rect(subTotalX, totalMYRY - 2.5, subTotalWidth, 8);
  doc.setFont("LiberationSans_cn", "bold");
  doc.text("TOTAL MYR", (pageWidth - rightMargin - subTotalValueWidth) - 1.5, (totalMYRY + 3), { align: "right" });

  // totalMYR value
  doc.rect(subTotalValueX, totalMYRY - 2.5, subTotalValueWidth + 1, 8);
  doc.setFontSize(10);
  doc.text(`${payload?.totalPayableAmount ?? ''}`, pageWidth - rightMargin - 1, (totalMYRY + 2.5), { align: "right" });


  const transferFundsToY = borderY + totalMYRY - 4;
  const blankSmallY = borderY + transferFundsToY - 6;
  const bankAccY = borderY + blankSmallY - 6;
  const hsbBankY = borderY + bankAccY - 5.5;
  const payRefY = borderY + hsbBankY - 1.5;
  const amtDueY = borderY + payRefY - 6;

  if (payload.invoiceTypeCode == '02') {

    const transferFundsToWidth = (pageWidth - leftMargin - rightMargin);
    const totalTextWidth = doc.getTextWidth('THIS IS A CREDIT NOTE, NO PAYMENT REQUIRED');
    doc.rect(leftMargin, transferFundsToY, transferFundsToWidth, 4);
    doc.setFontSize(9);
    doc.text("THIS IS A CREDIT NOTE, NO PAYMENT REQUIRED", (pageWidth - totalTextWidth) / 2, (transferFundsToY + 3), { align: "left" });
  } else {
    // Transfer Funds To:
    const transferFundsToWidth = (pageWidth - leftMargin - rightMargin) * 0.5;
    doc.rect(leftMargin, transferFundsToY, transferFundsToWidth, 4);
    doc.setFontSize(9);
    doc.text("Transfer Funds To:", leftMargin + 0.5, (transferFundsToY + 3), { align: "left" });

    // Mail Payments To:
    const mailPaymentsToX = leftMargin + transferFundsToWidth;
    doc.rect(mailPaymentsToX, transferFundsToY, transferFundsToWidth, 4);
    doc.setFontSize(9);
    doc.text("Mail Payments To:", mailPaymentsToX + 0.5, (transferFundsToY + 3), { align: "left" });

    // blank small box:
    const blankSmallWidth = (((pageWidth - leftMargin - rightMargin) * 0.5) * 0.5) * 0.33;
    doc.rect(leftMargin, blankSmallY, blankSmallWidth, 4);

    // blank big box:
    const blankbigX = leftMargin + blankSmallWidth;
    const blankBigWidth = (((pageWidth - leftMargin - rightMargin) * 0.5) * 0.5) * 0.66;
    doc.rect(blankbigX, blankSmallY, blankBigWidth, 4);

    // SWIFT CODE
    const swiftX = blankbigX + blankBigWidth + 0.5;
    doc.rect(swiftX, blankSmallY, blankSmallWidth, 4);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("SWIFT", ((pageWidth - rightMargin) * 0.5) - blankBigWidth, (blankSmallY + 2.5), { align: "right" });

    // SWIFT CODE value
    const swiftValueX = swiftX + blankSmallWidth + 0.5;
    doc.rect(swiftValueX, blankSmallY, blankBigWidth, 4);
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(`HBMBMYKL`, swiftValueX + 0.5, (blankSmallY + 2.5), { align: "left" });

    //bank acc
    const bankAccWidth = ((pageWidth - leftMargin - rightMargin) * 0.5) * 0.33;
    const bankAccValueWidth = ((pageWidth - leftMargin - rightMargin) * 0.5) * 0.67;
    doc.rect(leftMargin, bankAccY, bankAccWidth, 4);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text(`Bank Account`, ((pageWidth - rightMargin) * 0.5) - bankAccValueWidth + 2.5, (bankAccY + 2.5), { align: "right" });

    //bank acc value
    const bankAccValueX = leftMargin + bankAccWidth + 0.5;
    doc.rect(bankAccValueX, bankAccY, bankAccValueWidth - 0.5, 4);
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(`${payload?.bankAccountNumber ?? ''}`, bankAccValueX + 0.5, (bankAccY + 2.5), { align: "left" });

    // HSBC BANK MALAYSIA BERHAD
    doc.rect(leftMargin, hsbBankY, transferFundsToWidth, 8);
    doc.setFontSize(8);
    doc.text(`HSBC BANK MALAYSIA BERHAD`, leftMargin + 1, (hsbBankY + 2.5), { align: "left" });
    doc.text(`MENARA IQ, LINGKARAN TRX, TUN RAZAK EXCHANGE, 55188, KUAL`, leftMargin + 1, (hsbBankY + 5.5), { align: "left" });

    // Pay Ref box:
    const payRefWidth = (((pageWidth - leftMargin - rightMargin) * 0.5) * 0.5) * 0.33;
    const payRefValueWidth = ((pageWidth - leftMargin - rightMargin) * 0.5) - payRefWidth;
    doc.rect(leftMargin, payRefY, payRefWidth, 4);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text(`Pay Ref`, ((pageWidth - rightMargin) * 0.5) - payRefValueWidth + 2.5, (payRefY + 2.5), { align: "right" });

    //Pay Ref value
    const payRefX = leftMargin + payRefWidth + 0.5;
    doc.rect(payRefX, payRefY, payRefValueWidth - 0.5, 4);
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(`${payload?.extraFields?.customerId ?? ''} ${payload?.eInvoiceCode ?? ""}`, payRefX + 0.5, (payRefY + 2.5), { align: "left" });

    // amt due
    doc.rect(leftMargin, amtDueY, blankSmallWidth, 4);
    doc.setFont("LiberationSans_cn", "bold");
    doc.text(`Amt Due`, ((pageWidth - rightMargin) * 0.5) - payRefValueWidth + 2.5, (amtDueY + 2.5), { align: "right" });

    // amt due value
    doc.rect(blankbigX, amtDueY, blankBigWidth, 4);
    doc.text(`${payload?.totalPayableAmount ? 'MYR' : ''} ${payload?.totalPayableAmount ?? " "}`, blankbigX + 0.5, (amtDueY + 2.5), { align: "left" });

    // Invoiced
    doc.rect(swiftX, amtDueY, blankSmallWidth, 4);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text("Invoiced", ((pageWidth - rightMargin) * 0.5) - blankBigWidth + 2.5, (amtDueY + 2.5), { align: "right" });

    // Invoiced value
    doc.rect(swiftValueX, amtDueY, blankBigWidth, 4);
    doc.setFont("LiberationSans_cn", "bold");
    doc.setFontSize(9);
    doc.text(`${payload?.totalPayableAmount ? 'MYR' : ''} ${payload?.totalPayableAmount ?? " "}`, swiftValueX + 0.5, (amtDueY + 2.5), { align: "left" });

    // bottom supplier value
    doc.rect(mailPaymentsToX, blankSmallY, transferFundsToWidth, 21);
    doc.setFont("LiberationSans_cn", "normal");
    doc.setFontSize(9);
    doc.text(headerLines[0], mailPaymentsToX + 0.5, blankSmallY + 2.5, { align: "left" });
    headerLines.forEach((line, i) => {
      if (i > 0 && i < headerLines.length - 1) {
        doc.text(line, mailPaymentsToX + 0.5, blankSmallY + (i + 0.5) * lineHeight, { align: "left" });
      }
    });
    doc.rect(mailPaymentsToX, amtDueY, transferFundsToWidth, 4);
  }

  let bCompanyInfoY
  if (payload.invoiceTypeCode == '02') {

    bCompanyInfoY = borderY + transferFundsToY - 5;
  } else {

    bCompanyInfoY = borderY + amtDueY - 5;
  }
  // company info
  doc.setFont("LiberationSans_cn", "bold");
  doc.setFontSize(8);
  doc.text(`${payload?.supplierName ?? " "}`, leftMargin + 0.5, (bCompanyInfoY + 2.5), { align: "left" });
  doc.setFont("LiberationSans_cn", "normal");
  doc.text(`${payload?.supplierAddress ?? " "}`, leftMargin + 0.5, (bCompanyInfoY + 5.5), { align: "left" });
  doc.text(`Phone: ${payload?.supplierContact ?? ""} - Fax: - ${payload?.supplierWebsite ?? ""}`, leftMargin + 0.5, (bCompanyInfoY + 8.5), { align: "left" });
  doc.text(`${payload?.extraFields?.supplierSstRegistrationNumber ?? ""}  ${payload?.extraFields?.supplierIdentificationNumber ?? ""}`, leftMargin + 0.5, (bCompanyInfoY + 11.5), { align: "left" });
  doc.setFont("LiberationSans_cn", "bold");
  doc.text(`This is an electronically generated document and authorized signature is not required`, leftMargin + 0.5, (bCompanyInfoY + 14.5), { align: "left" });

  doc.addImage(payload?.qrCode, "PNG", 186, bCompanyInfoY + 2.5, 15, 15);

  return Buffer.from(doc.output("arraybuffer"));
};
