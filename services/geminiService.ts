
import { GoogleGenAI, Type } from "@google/genai";
import { InvoiceLineItem } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });

const INVOICE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    invoice_number: { type: Type.STRING, description: "Số hóa đơn" },
    issue_date: { type: Type.STRING, description: "Ngày phát hành (DD/MM/YYYY)" },
    vendor_name: { type: Type.STRING, description: "Tên người bán" },
    tax_code: { type: Type.STRING, description: "Mã số thuế" },
    line_items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          description: { type: Type.STRING, description: "Mô tả sản phẩm/dịch vụ" },
          quantity: { type: Type.NUMBER, description: "Số lượng" },
          unit_price: { type: Type.NUMBER, description: "Đơn giá" },
          total_before_tax: { type: Type.NUMBER, description: "Tổng tiền trước thuế của dòng này" },
          vat_percentage: { type: Type.NUMBER, description: "Thuế VAT (%)" },
          vat_amount: { type: Type.NUMBER, description: "Tiền thuế của dòng này" },
          total_amount: { type: Type.NUMBER, description: "Thành tiền của dòng này" }
        },
        required: ["description", "quantity", "unit_price", "total_amount"]
      }
    },
    total_before_tax_summary: { type: Type.NUMBER, description: "Tổng tiền trước thuế của hóa đơn" },
    total_vat_summary: { type: Type.NUMBER, description: "Tổng tiền thuế VAT của hóa đơn" },
    grand_total: { type: Type.NUMBER, description: "Tổng cộng thành tiền" }
  },
  required: ["invoice_number", "issue_date", "vendor_name", "line_items"]
};

export const extractInvoiceData = async (file: File): Promise<InvoiceLineItem[]> => {
  const base64Data = await fileToBase64(file);
  const mimeType = file.type;

  const prompt = `
    Bạn là chuyên gia kế toán Việt Nam. Hãy trích xuất thông tin từ hóa đơn này một cách chính xác nhất.
    Yêu cầu:
    1. Trích xuất đúng số hóa đơn, ngày phát hành (định dạng DD/MM/YYYY), tên người bán và mã số thuế.
    2. Bóc tách chi tiết từng mặt hàng trong bảng danh sách hàng hóa/dịch vụ.
    3. Nếu hóa đơn có nhiều trang, hãy tổng hợp dữ liệu từ tất cả các trang.
    4. Đảm bảo các con số (số lượng, đơn giá, thành tiền) là kiểu số nguyên hoặc số thập phân.
    5. Trả về kết quả theo cấu trúc JSON được yêu cầu.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: base64Data.split(',')[1],
                mimeType: mimeType
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: INVOICE_SCHEMA,
      }
    });

    const rawJson = JSON.parse(response.text || "{}");
    
    // Flatten the nested structure into row-based data for Excel as required in the FSD
    return rawJson.line_items.map((item: any, index: number) => ({
      id: `${rawJson.invoice_number}-${index}`,
      invoiceNumber: rawJson.invoice_number,
      issueDate: rawJson.issue_date,
      vendorName: rawJson.vendor_name,
      taxCode: rawJson.tax_code || "",
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      totalBeforeTax: item.total_before_tax || (item.quantity * item.unit_price),
      vatPercentage: item.vat_percentage || 0,
      vatAmount: item.vat_amount || 0,
      totalAmount: item.total_amount
    }));
  } catch (error) {
    console.error("Gemini Extraction Error:", error);
    throw new Error("Không thể trích xuất dữ liệu từ tệp này. Vui lòng kiểm tra lại chất lượng ảnh/PDF.");
  }
};

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};
