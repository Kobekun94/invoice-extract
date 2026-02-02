
export interface InvoiceLineItem {
  id: string;
  invoiceNumber: string;
  issueDate: string;
  vendorName: string;
  taxCode: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalBeforeTax: number;
  vatPercentage: number;
  vatAmount: number;
  totalAmount: number;
}

export interface FileProcessingState {
  file: File;
  status: 'idle' | 'processing' | 'completed' | 'error';
  progress: number;
  error?: string;
  results?: InvoiceLineItem[];
}

export enum ExtractionStatus {
  IDLE = 'idle',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  ERROR = 'error'
}
