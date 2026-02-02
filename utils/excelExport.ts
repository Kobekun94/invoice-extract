
import * as XLSX from 'xlsx';
import { InvoiceLineItem } from '../types';

export const exportToExcel = (data: InvoiceLineItem[]) => {
  const worksheetData = data.map((item, index) => ({
    'STT': index + 1,
    'Số hóa đơn': item.invoiceNumber,
    'Ngày phát hành': item.issueDate,
    'Tên người bán': item.vendorName,
    'Mã số thuế': item.taxCode,
    'Mô tả sản phẩm': item.description,
    'Số lượng': item.quantity,
    'Đơn giá': item.unitPrice,
    'Tổng tiền': item.totalBeforeTax,
    'Thuế VAT (%)': item.vatPercentage,
    'Tiền thuế': item.vatAmount,
    'Thành tiền': item.totalAmount,
  }));

  const worksheet = XLSX.utils.json_to_sheet(worksheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Invoice Data");

  // Format headers (simple style if possible, but standard xlsx is basic)
  XLSX.writeFile(workbook, `Bao_cao_hoa_don_${new Date().getTime()}.xlsx`);
};
