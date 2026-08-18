import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const generateInvoicePDF = (order) => {
  return new Promise((resolve, reject) => {
    try {
      const invoiceNumber = `INV-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const invoicesDir = path.join(__dirname, '..', 'uploads', 'invoices');
      if (!fs.existsSync(invoicesDir)) {
        fs.mkdirSync(invoicesDir, { recursive: true });
      }
      const filePath = path.join(invoicesDir, `${invoiceNumber}.pdf`);
      const fileUrl = `/uploads/invoices/${invoiceNumber}.pdf`;

      const doc = new PDFDocument({ margin: 50 });
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // Header
      doc.fontSize(22).font('Helvetica-Bold').text('FARMORA MARKETPLACE', { align: 'center' });
      doc.fontSize(12).font('Helvetica').text('AI-Powered Smart Agriculture Platform', { align: 'center' });
      doc.moveDown(0.5);
      doc.moveTo(50, doc.y).lineTo(562, doc.y).strokeColor('#22c55e').lineWidth(2).stroke();
      doc.moveDown();

      // Invoice Details
      doc.fontSize(16).font('Helvetica-Bold').text('INVOICE', { align: 'left' });
      doc.fontSize(10).font('Helvetica');
      doc.text(`Invoice Number: ${invoiceNumber}`);
      doc.text(`Order ID: ${order._id}`);
      doc.text(`Date: ${new Date().toLocaleDateString('en-IN')}`);
      doc.moveDown();

      // Buyer & Farmer Info
      doc.fontSize(11).font('Helvetica-Bold').text('Buyer Information:');
      doc.fontSize(10).font('Helvetica');
      doc.text(`Name: ${order.buyerName || 'N/A'}`);
      if (order.deliveryAddress) {
        doc.text(`Delivery: ${order.deliveryAddress.village}, ${order.deliveryAddress.district}, ${order.deliveryAddress.state} - ${order.deliveryAddress.pincode}`);
      }
      doc.moveDown(0.5);

      doc.fontSize(11).font('Helvetica-Bold').text('Farmer/Seller:');
      doc.fontSize(10).font('Helvetica');
      doc.text(`Name: ${order.farmerName || 'N/A'}`);
      doc.moveDown();

      // Items Table
      doc.moveTo(50, doc.y).lineTo(562, doc.y).strokeColor('#e2e8f0').lineWidth(1).stroke();
      doc.moveDown(0.3);

      doc.fontSize(10).font('Helvetica-Bold');
      doc.text('Crop / Product', 50, doc.y, { width: 220 });
      doc.text('Quantity', 270, doc.y - doc.currentLineHeight(), { width: 80 });
      doc.text('Unit Price', 350, doc.y - doc.currentLineHeight(), { width: 100 });
      doc.text('Amount', 450, doc.y - doc.currentLineHeight(), { width: 100 });
      doc.moveDown(0.5);

      doc.moveTo(50, doc.y).lineTo(562, doc.y).strokeColor('#e2e8f0').lineWidth(1).stroke();
      doc.moveDown(0.3);

      const subtotal = order.subtotal || order.totalPrice || 0;
      const gst = order.gstAmount || 0;
      const grand = order.grandTotal || order.totalPrice || 0;
      const qty = order.quantityOrdered || 1;
      const unitPrice = qty > 0 ? Math.round(subtotal / qty) : subtotal;

      doc.fontSize(10).font('Helvetica');
      doc.text(order.productTitle || 'Crop Product', 50, doc.y, { width: 220 });
      doc.text(`${qty}`, 270, doc.y - doc.currentLineHeight(), { width: 80 });
      doc.text(`Rs. ${unitPrice.toLocaleString()}`, 350, doc.y - doc.currentLineHeight(), { width: 100 });
      doc.text(`Rs. ${subtotal.toLocaleString()}`, 450, doc.y - doc.currentLineHeight(), { width: 100 });
      doc.moveDown(1.5);

      doc.moveTo(50, doc.y).lineTo(562, doc.y).strokeColor('#e2e8f0').lineWidth(1).stroke();
      doc.moveDown(0.5);

      // Totals
      const rightX = 350;
      doc.fontSize(10).font('Helvetica');
      doc.text('Subtotal:', rightX, doc.y, { width: 100 });
      doc.text(`Rs. ${subtotal.toLocaleString()}`, rightX + 100, doc.y - doc.currentLineHeight(), { width: 100 });
      doc.moveDown(0.4);

      doc.text('GST (5%):', rightX, doc.y, { width: 100 });
      doc.text(`Rs. ${gst.toLocaleString()}`, rightX + 100, doc.y - doc.currentLineHeight(), { width: 100 });
      doc.moveDown(0.4);

      doc.moveTo(rightX, doc.y).lineTo(562, doc.y).strokeColor('#22c55e').lineWidth(1).stroke();
      doc.moveDown(0.3);

      doc.fontSize(12).font('Helvetica-Bold');
      doc.text('Grand Total:', rightX, doc.y, { width: 100 });
      doc.text(`Rs. ${grand.toLocaleString()}`, rightX + 100, doc.y - doc.currentLineHeight(), { width: 100 });
      doc.moveDown(1.5);

      // Payment Method
      doc.fontSize(10).font('Helvetica');
      doc.text(`Payment Method: ${order.paymentMethod || 'COD'}`);
      doc.text(`Payment Status: PAID`);
      doc.moveDown(2);

      // Footer
      doc.moveTo(50, doc.y).lineTo(562, doc.y).strokeColor('#22c55e').lineWidth(2).stroke();
      doc.moveDown(0.5);
      doc.fontSize(9).font('Helvetica').fillColor('#64748b').text('Thank you for trading on Farmora! This is a computer-generated invoice.', { align: 'center' });

      doc.end();

      stream.on('finish', () => {
        resolve({ invoiceNumber, fileUrl, subTotal: subtotal, gstAmount: gst, grandTotal: grand });
      });

      stream.on('error', (err) => {
        reject(err);
      });
    } catch (err) {
      reject(err);
    }
  });
};
