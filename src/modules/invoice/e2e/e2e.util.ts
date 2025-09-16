import xlsx from 'xlsx';
import fs from 'fs';
import path from 'path';

/**
 * This function takes an `eInvoiceNo` as input, modifies the A3 cell of the Excel file
 * with the provided `eInvoiceNo`, and writes the changes to the file specified in `filePath`.
 * 
 * @param {string} filePath - The path to save the modified Excel file
 * @param {string} eInvoiceNo - The value to replace in cell A3
 */
export const dynamicEInvoiceNoForExcelFile = (filePath: string, eInvoiceNo: string) => {
  // Resolve the path to the original Excel file
  const originalFilePath = path.resolve('payloads', 'excel', 'e2e-Normal.xlsx');

  // Read the Excel file
  const workbook = xlsx.readFile(originalFilePath);
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];

  // Modify cell A3
  worksheet['A3'].v = eInvoiceNo;

  // Write the updated data to the specified filePath (new file)
  xlsx.writeFile(workbook, filePath);
};


export const prepareCSV = (filePath: string, eInvoiceNo: string, outputPath: string) => {
  // Read the file contents
  const fileContent = fs.readFileSync(filePath, 'utf-8');

  // Split the content into lines
  const lines = fileContent.split('\n');

  if (lines.length === 0) {
    throw new Error('CSV file is empty');
  }

  // Extract header and rows
  const header = lines[0].split(',');  // First line is the header
  const rows = lines.slice(1).map(line => line.split(','));  // Remaining lines are data rows

  // Identify index of eInvoiceNo column and columns containing 'tin'
  const eInvoiceNoIndex = header.indexOf('eInvoiceNo');
  const tinColumns = header.map((col, index) => (col.toLowerCase().includes('tin') ? index : -1)).filter(index => index !== -1);

  // Modify each row
  const updatedRows = rows.map(row => {
    if (eInvoiceNoIndex !== -1) {
      row[eInvoiceNoIndex] = eInvoiceNo; // Update eInvoiceNo
    }

    // Update all columns containing 'tin'
    tinColumns.forEach(index => {
      row[index] = 'e2e-TIN';
    });

    return row;
  });

  // Combine header and updated rows back to CSV format
  const updatedCSV = [header.join(','), ...updatedRows.map(row => row.join(','))].join('\n');


  // Ensure the output directory exists
  if (!fs.existsSync(outputPath)) {
    fs.mkdirSync(outputPath, { recursive: true });
  }

  // Get the original filename
  const fileName = 'e2e-normal.csv';

  // Construct the full output file path
  const outputFilePath = path.join(outputPath, fileName);

  // Write the updated CSV to the output directory
  fs.writeFileSync(outputFilePath, updatedCSV, 'utf-8');
}