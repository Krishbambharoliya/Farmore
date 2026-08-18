import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

export const generateInvoicePDF = (bill, order, farmer, buyer) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const filename = `invoice-${bill.billNumber}.pdf`;
      const dirPath = './uploads';
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }
      const filePath = path.join(dirPath, filename);
      const writeStream = fs.createWriteStream(filePath);

      doc.pipe(writeStream);

      // --- PDF Header / Logo Mock ---
      doc
        .fillColor('#10B981') // Green Theme Color
        .fontSize(26)
        .text('FARMORA', 50, 45, { bold: true })
        .fontSize(10)
        .fillColor('#6B7280')
        .text('AI-Powered Smart Agriculture Marketplace', 50, 75)
        .moveDown();

      doc
        .fillColor('#1F2937')
        .fontSize(14)
        .text('TAX INVOICE', 400, 45, { align: 'right', bold: true })
        .fontSize(10)
        .text(`Invoice No: ${bill.billNumber}`, 400, 65, { align: 'right' })
        .text(`Date: ${new Date().toLocaleDateString()}`, 400, 80, { align: 'right' })
        .text(`Order Ref: ${order._id.toString().substring(0, 8)}`, 400, 95, { align: 'right' })
        .moveDown();

      // Divider line
      doc.moveTo(50, 115).lineTo(550, 115).strokeColor('#E5E7EB').stroke();

      // --- Farmer & Buyer Profile Details ---
      doc
        .fillColor('#111827')
        .fontSize(11)
        .text('FROM (Seller / Farmer):', 50, 130, { underline: true, bold: true })
        .text(`Name: ${farmer.name}`)
        .text(`Phone: ${farmer.phone}`)
        .text(`Address: ${farmer.address.village}, ${farmer.address.district}, ${farmer.address.state}`);

      doc
        .text('TO (Buyer / Company):', 300, 130, { underline: true, bold: true })
        .text(`Name: ${buyer.name}`)
        .text(`Company: ${buyer.companyName || 'N/A'}`)
        .text(`GSTIN: ${buyer.gstNo || 'N/A'}`)
        .text(`Delivery Address: ${order.deliveryAddress.village}, ${order.deliveryAddress.district}, ${order.deliveryAddress.state} - ${order.deliveryAddress.pincode}`);

      doc.moveTo(50, 220).lineTo(550, 220).strokeColor('#E5E7EB').stroke();

      // --- Product Details Table ---
      let tableTop = 240;
      doc
        .fillColor('#111827')
        .fontSize(11)
        .text('Product Description', 50, tableTop, { bold: true })
        .text('Quantity', 250, tableTop, { bold: true })
        .text('Unit Price (INR)', 350, tableTop, { bold: true })
        .text('Total (INR)', 450, tableTop, { bold: true });

      doc.moveTo(50, 255).lineTo(550, 255).strokeColor('#F3F4F6').stroke();

      let itemY = 270;
      doc
        .fontSize(10)
        .fillColor('#374151')
        .text(order.productTitle, 50, itemY)
        .text(`${order.quantityOrdered} Unit(s)`, 250, itemY)
        .text(`Rs. ${order.totalPrice / order.quantityOrdered}`, 350, itemY)
        .text(`Rs. ${order.totalPrice}`, 450, itemY);

      doc.moveTo(50, 290).lineTo(550, 290).strokeColor('#E5E7EB').stroke();

      // --- Totals Section ---
      let totalTop = 310;
      doc
        .fontSize(10)
        .fillColor('#1F2937')
        .text('Subtotal:', 350, totalTop)
        .text(`Rs. ${bill.subTotal}`, 480, totalTop, { align: 'right' })
        
        .text(`GST (${bill.gstRate}%):`, 350, totalTop + 20)
        .text(`Rs. ${bill.gstAmount}`, 480, totalTop + 20, { align: 'right' })

        .fontSize(12)
        .text('Grand Total:', 350, totalTop + 40, { bold: true })
        .text(`Rs. ${bill.grandTotal}`, 480, totalTop + 40, { align: 'right', bold: true });

      // --- Bottom Terms / Seal / QR Code / Signatures ---
      doc
        .fontSize(9)
        .fillColor('#9CA3AF')
        .text('This is an electronically generated receipt. No physical signature is required.', 50, 420);

      // Payment QR Mockup
      doc
        .strokeColor('#10B981')
        .lineWidth(2)
        .rect(50, 450, 80, 80)
        .stroke()
        .fontSize(8)
        .fillColor('#10B981')
        .text('[ FARMORA PAY ]', 55, 485, { width: 70, align: 'center' });

      doc
        .fontSize(10)
        .fillColor('#374151')
        .text('Authorized Signature', 400, 500, { overline: true, align: 'right' });

      doc.end();

      writeStream.on('finish', () => {
        resolve(`/uploads/${filename}`);
      });

      writeStream.on('error', (err) => {
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
};
