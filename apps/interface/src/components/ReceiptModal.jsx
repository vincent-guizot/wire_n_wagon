import React from 'react';
import { formatCurrency, formatDate } from '../helpers/formatters';
import { Printer, X, Receipt, CheckCircle } from 'lucide-react';

export default function ReceiptModal({ order, onClose }) {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-[#0c1612]/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 z-50 overflow-y-auto">
      <div className="relative max-w-2xl w-full my-auto space-y-3">
        {/* Modal Controls (No Print) */}
        <div className="no-print flex items-center justify-between text-[#ecd89f] px-1">
          <div className="flex items-center gap-2 text-xs font-mono">
            <Receipt className="w-4 h-4 text-[#ecd89f]" />
            <span>KASIR PERBENDAHARAAN · KUITANSI PELUNASAN RESMI</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-[#873e16] hover:bg-[#a14918] text-[#fff0cf] text-xs font-heading font-bold uppercase tracking-wider rounded border border-[#caa455] shadow flex items-center gap-1.5 cursor-pointer transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Kuitansi (Print / PDF)</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 bg-black/40 hover:bg-black/70 text-[#ecd89f] rounded border border-[#8f753e] cursor-pointer transition"
              title="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* The Printable Cashier Receipt */}
        <div
          className="printable-document bg-[#fdfbf6] text-[#1c140d] border-4 border-[#3d2c1c] p-6 sm:p-8 rounded-lg shadow-2xl space-y-5 font-serif relative overflow-hidden"
          style={{
            backgroundImage: `url('/parchment-paper.png')`,
            backgroundSize: 'cover'
          }}
        >
          {/* Header */}
          <div className="text-center border-b-2 border-[#b58c42] pb-4 relative">
            <div className="flex items-center justify-center gap-2.5 mb-1">
              <div className="w-8 h-8 rounded bg-[#382613] border border-[#a17638] p-1 flex items-center justify-center shadow">
                <img src="/compass.png" alt="Compass" className="w-full h-full object-contain filter drop-shadow" />
              </div>
              <div className="font-heading font-bold text-lg tracking-widest text-[#2e1d10] uppercase">
                WIRE & WAGON
              </div>
            </div>
            <div className="text-xs font-heading font-bold text-[#873e16] uppercase tracking-wider">
              KANTOR PERBENDAHARAAN & KASIR STASIUN EKSPEDISI
            </div>
            <div className="text-[10px] font-mono text-[#66533c] uppercase tracking-widest">
              TANDA BUKTI PEMBAYARAN LUNAS (OFFICIAL TREASURY RECEIPT)
            </div>
          </div>

          {/* Receipt Number & Date */}
          <div className="flex flex-wrap items-center justify-between text-xs font-mono border-b border-[#dfd4bf] pb-3 gap-2">
            <div>
              <span className="text-[#735e46] block text-[10px]">NOMOR KUITANSI:</span>
              <strong className="text-[#784315]">KWT-1900-{order.receipt_number?.replace('WW-1900-', '') || order.id}</strong>
            </div>
            <div>
              <span className="text-[#735e46] block text-[10px]">REFERENSI MANIFEST:</span>
              <strong className="text-stone-900">{order.receipt_number}</strong>
            </div>
            <div className="text-right">
              <span className="text-[#735e46] block text-[10px]">TANGGAL PELUNASAN:</span>
              <strong className="text-stone-900">{formatDate(order.updatedAt || order.createdAt)}</strong>
            </div>
          </div>

          {/* Payment Statement Fields */}
          <div className="bg-[#f7f2e7] p-4 rounded border border-[#dfd4bf] space-y-3 text-xs leading-relaxed">
            <div className="flex flex-col sm:flex-row sm:items-center">
              <span className="text-[#735e46] font-mono w-40 shrink-0 font-bold uppercase">TELAH DITERIMA DARI:</span>
              <strong className="text-[#2b2014] text-sm uppercase">{order.client?.username || 'Saudagar Terdaftar'}</strong>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center">
              <span className="text-[#735e46] font-mono w-40 shrink-0 font-bold uppercase">JUMLAH NOMINAL:</span>
              <span className="font-mono text-base font-bold text-[#136336] px-3 py-1 bg-white rounded border border-[#a7f3d0] shadow-2xs">
                {formatCurrency(order.price)}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-start">
              <span className="text-[#735e46] font-mono w-40 shrink-0 font-bold uppercase pt-0.5">UNTUK PEMBAYARAN:</span>
              <div className="text-stone-800">
                Ongkos kirim ekspedisi kargo <strong>{order.item_name}</strong> (Bobot: {order.weight_kg} kg) dari <strong>{order.origin}</strong> menuju <strong>{order.destination}</strong>.
                {order.vehicle && <span className="block text-[11px] text-[#735e46] font-mono mt-0.5">Armada: {order.vehicle.name}</span>}
              </div>
            </div>
          </div>

          {/* Large Paid Watermark / Seal */}
          <div className="p-3 bg-[#eaf7ee] border-2 border-[#16a34a] rounded-lg text-center text-[#136336] space-y-1">
            <div className="flex items-center justify-center gap-1.5 font-heading font-bold text-sm tracking-wider uppercase">
              <CheckCircle className="w-4 h-4 text-[#16a34a]" />
              <span>STATUS: SAH & TELAH LUNAS DI PERBENDAHARAAN</span>
            </div>
            <div className="text-[10px] font-mono text-[#1f7243]">
              Faktur telah diverifikasi oleh petugas loket perbendaharaan stasiun.
            </div>
          </div>

          {/* Signatures */}
          <div className="pt-4 border-t border-[#dfd4bf] flex items-center justify-between text-xs text-center">
            <div className="text-left font-mono text-[10px] text-[#85735c]">
              <div>Diterbitkan di Kantor Kasir Stasiun</div>
              <div>Wire & Wagon Freight Express</div>
            </div>

            <div className="space-y-8 w-48">
              <div className="text-[10px] font-mono uppercase text-[#735e46] font-bold">
                KASIR PERBENDAHARAAN
              </div>
              <div className="border-t border-[#735e46] pt-1 font-mono text-[10px] text-stone-600">
                ( Petugas Loket Kasir Stasiun )
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
