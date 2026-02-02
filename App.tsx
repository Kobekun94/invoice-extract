
import React, { useState } from 'react';
import { 
  FileUp, 
  Download, 
  FileText, 
  Trash2, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  ShieldCheck,
  Zap,
  RefreshCw
} from 'lucide-react';
import { FileProcessingState, InvoiceLineItem } from './types';
import { extractInvoiceData } from './services/geminiService';
import { exportToExcel } from './utils/excelExport';

const App: React.FC = () => {
  const [files, setFiles] = useState<FileProcessingState[]>([]);
  const [isProcessingAll, setIsProcessingAll] = useState(false);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      const newFiles = Array.from(event.target.files).map(file => ({
        file,
        status: 'idle' as const,
        progress: 0
      }));
      setFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const processAllFiles = async () => {
    setIsProcessingAll(true);
    
    const updatedFiles = [...files];
    
    for (let i = 0; i < updatedFiles.length; i++) {
      if (updatedFiles[i].status === 'completed') continue;

      try {
        setFiles(prev => {
          const next = [...prev];
          next[i].status = 'processing';
          return next;
        });

        const results = await extractInvoiceData(updatedFiles[i].file);
        
        setFiles(prev => {
          const next = [...prev];
          next[i].status = 'completed';
          next[i].results = results;
          return next;
        });
      } catch (error) {
        setFiles(prev => {
          const next = [...prev];
          next[i].status = 'error';
          next[i].error = error instanceof Error ? error.message : "Lỗi không xác định";
          return next;
        });
      }
    }
    
    setIsProcessingAll(false);
  };

  const handleExport = () => {
    const allResults = files.flatMap(f => f.results || []);
    if (allResults.length > 0) {
      exportToExcel(allResults);
    }
  };

  const handleNewSession = () => {
    if (files.length > 0) {
      if (window.confirm("Bạn có chắc chắn muốn tạo phiên mới? Toàn bộ dữ liệu hiện tại sẽ bị xóa.")) {
        window.location.reload();
      }
    } else {
      window.location.reload();
    }
  };

  const completedCount = files.filter(f => f.status === 'completed').length;
  const hasResults = files.some(f => f.status === 'completed');

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="https://tuananh.tot1media.com/wp-content/uploads/2026/01/cropped-master_gg_tools.png" 
              alt="Logo" 
              className="w-10 h-10 object-contain"
            />
            <div>
              <h1 className="text-xl font-bold text-slate-900 leading-tight">AI Invoice Extractor</h1>
              <p className="text-xs text-[#4a3fa2] font-semibold">Master Google Tools</p>
            </div>
          </div>
          
          <div className="flex gap-3">
            <button
              onClick={handleNewSession}
              className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg font-semibold transition-all border border-slate-200 active:scale-95"
              title="Làm mới ứng dụng"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">Phiên mới</span>
            </button>

            {hasResults && (
              <button
                onClick={handleExport}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-semibold transition-all shadow-sm active:scale-95"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Xuất Excel</span>
              </button>
            )}
            
            <label className="flex items-center gap-2 bg-[#4a3fa2] hover:bg-[#3d348b] text-white px-4 py-2 rounded-lg font-semibold cursor-pointer transition-all shadow-sm active:scale-95">
              <FileUp className="w-4 h-4" />
              <span>Thêm Hóa Đơn</span>
              <input 
                type="file" 
                multiple 
                className="hidden" 
                accept=".pdf,image/jpeg,image/png,image/tiff"
                onChange={handleFileSelect} 
              />
            </label>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Upload Queue */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#4a3fa2]" />
                Danh sách hàng đợi
              </h2>
              
              {files.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-lg">
                  <FileUp className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500 text-sm">Chưa có tệp nào được chọn</p>
                  <p className="text-slate-400 text-xs mt-1">Hỗ trợ PDF, JPG, PNG, TIFF</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
                  {files.map((fileState, index) => (
                    <div 
                      key={index}
                      className="group relative p-4 bg-slate-50 rounded-lg border border-slate-100 hover:border-[#4a3fa2]/30 transition-all"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-700 truncate">
                            {fileState.file.name}
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            {(fileState.file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                          
                          <div className="mt-3 flex items-center gap-2">
                            {fileState.status === 'idle' && (
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Sẵn sàng</span>
                            )}
                            {fileState.status === 'processing' && (
                              <div className="flex items-center gap-2">
                                <Loader2 className="w-3 h-3 text-[#4a3fa2] animate-spin" />
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#4a3fa2]">Đang xử lý AI...</span>
                              </div>
                            )}
                            {fileState.status === 'completed' && (
                              <div className="flex items-center gap-2 text-emerald-600">
                                <CheckCircle2 className="w-3 h-3" />
                                <span className="text-[10px] font-bold uppercase tracking-wider">Hoàn tất</span>
                              </div>
                            )}
                            {fileState.status === 'error' && (
                              <div className="flex items-center gap-2 text-rose-600">
                                <AlertCircle className="w-3 h-3" />
                                <span className="text-[10px] font-bold uppercase tracking-wider">Lỗi</span>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <button 
                          onClick={() => removeFile(index)}
                          className="text-slate-400 hover:text-rose-500 transition-colors p-1"
                          disabled={fileState.status === 'processing'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {files.length > 0 && (
                <div className="mt-6 pt-6 border-t border-slate-100">
                  <button
                    onClick={processAllFiles}
                    disabled={isProcessingAll || files.every(f => f.status === 'completed')}
                    className="w-full bg-[#4a3fa2] hover:bg-[#3d348b] text-white py-3 rounded-lg font-bold flex items-center justify-center gap-2 disabled:bg-slate-300 transition-all shadow-md active:scale-95"
                  >
                    {isProcessingAll ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Zap className="w-5 h-5 fill-current" />
                    )}
                    <span>Xử lý {files.filter(f => f.status !== 'completed').length} tệp tin</span>
                  </button>
                </div>
              )}
            </div>

            {/* Application Benefits Summary */}
            <div className="bg-gradient-to-br from-[#4a3fa2] to-[#3d348b] p-6 rounded-xl text-white shadow-lg">
              <h3 className="font-bold mb-3 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5" />
                Đặc quyền ứng dụng
              </h3>
              <ul className="space-y-3 text-sm text-indigo-100">
                <li className="flex gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-white mt-1.5 shrink-0" />
                  Tiết kiệm 90% thời gian nhập liệu thủ công.
                </li>
                <li className="flex gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-white mt-1.5 shrink-0" />
                  AI độ chính xác cao cho hóa đơn Việt Nam.
                </li>
                <li className="flex gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-white mt-1.5 shrink-0" />
                  Hỗ trợ xuất Excel chuẩn nghiệp vụ kế toán.
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column: Detailed Results Table */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h2 className="text-lg font-bold text-slate-800">Dữ liệu đã trích xuất</h2>
                <span className="text-xs font-bold text-slate-500 bg-slate-200 px-2 py-1 rounded-full">
                  {completedCount} tệp đã hoàn thành
                </span>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] font-bold tracking-wider">
                    <tr>
                      <th className="px-6 py-4">Số HĐ</th>
                      <th className="px-6 py-4">Ngày HĐ</th>
                      <th className="px-6 py-4">Người bán</th>
                      <th className="px-6 py-4">Mô tả SP</th>
                      <th className="px-6 py-4 text-right">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {files.flatMap(f => f.results || []).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-20 text-center text-slate-400">
                          <p>Dữ liệu sau khi xử lý sẽ hiển thị tại đây.</p>
                          <p className="text-xs mt-1">Vui lòng tải lên và nhấn "Xử lý tệp tin".</p>
                        </td>
                      </tr>
                    ) : (
                      files.flatMap(f => f.results || []).map((item, idx) => (
                        <tr key={idx} className="hover:bg-[#4a3fa2]/5 transition-colors">
                          <td className="px-6 py-4 font-mono font-medium text-slate-900">{item.invoiceNumber}</td>
                          <td className="px-6 py-4 text-slate-600 whitespace-nowrap">{item.issueDate}</td>
                          <td className="px-6 py-4">
                            <div className="max-w-[150px] truncate font-medium text-slate-800" title={item.vendorName}>
                              {item.vendorName}
                            </div>
                            <div className="text-[10px] text-slate-500">{item.taxCode}</div>
                          </td>
                          <td className="px-6 py-4 text-slate-600 italic text-xs leading-relaxed">
                            {item.description}
                          </td>
                          <td className="px-6 py-4 text-right font-bold text-[#4a3fa2]">
                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(item.totalAmount)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            
            {/* Legend/Info */}
            <div className="flex flex-wrap gap-6 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#4a3fa2]" />
                <span>Số hóa đơn giữ nguyên định dạng gốc</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-600" />
                <span>Ngày chuẩn hóa DD/MM/YYYY</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-slate-900" />
                <span>Loại bỏ ký tự lạ trong MST</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Floating Action Button for Mobile Export */}
      {hasResults && (
        <div className="fixed bottom-6 right-6 lg:hidden">
          <button
            onClick={handleExport}
            className="bg-emerald-600 text-white p-4 rounded-full shadow-2xl hover:bg-emerald-700 transition-transform active:scale-95"
          >
            <Download className="w-6 h-6" />
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
