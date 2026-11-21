import React from 'react';
import { formatCurrency, formatDate, formatRouteType } from '../helpers/formatters';
import StatusBadge from './StatusBadge';
import { Printer, X, FileText, Compass, ShieldCheck } from 'lucide-react';

export default function WaybillModal({ order, onClose }) {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-[#0c1612]/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 z-50 overflow-y-auto">
      <div className="relative max-w-3xl w-full my-auto space-y-3">
        {/* Modal Controls (No Print) */}
        <div className="no-print flex items-center justify-between text-[#ecd89f] px-1">
          <div className="flex items-center gap-2 text-xs font-mono">
            <FileText className="w-4 h-4 text-[#ecd89f]" />
            <span>PRINTOUT PREVIEW · TELEGRAPH WAYBILL MANIFEST</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-[#873e16] hover:bg-[#a14918] text-[#fff0cf] text-xs font-heading font-bold uppercase tracking-wider rounded border border-[#caa455] shadow flex items-center gap-1.5 cursor-pointer transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Dokumen (Print / PDF)</span>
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

        {/* The Printable Waybill Document */}
        <div
          className="printable-document bg-[#fdfbf6] text-[#1c140d] border-4 border-[#3d2c1c] p-6 sm:p-10 rounded-lg shadow-2xl space-y-6 font-serif relative overflow-hidden"
          style={{
            backgroundImage: `url('/parchment-paper.png')`,
            backgroundSize: 'cover'
          }}
        >
          {/* Decorative Corner Ornaments */}
          <div className="absolute top-2 left-2 text-[#caa455] text-xs font-mono select-none">╔══</div>
          <div className="absolute top-2 right-2 text-[#caa455] text-xs font-mono select-none">══╗</div>
          <div className="absolute bottom-2 left-2 text-[#caa455] text-xs font-mono select-none">╚══</div>
          <div className="absolute bottom-2 right-2 text-[#caa455] text-xs font-mono select-none">══╝</div>

          {/* Document Header */}
          <div className="text-center border-b-2 border-[#b58c42] pb-5 relative">
            <div className="flex items-center justify-center gap-3 mb-2">
              <div className="w-10 h-10 rounded bg-[#382613] border border-[#a17638] p-1 flex items-center justify-center shadow">
                <img src="/compass.png" alt="Compass" className="w-full h-full object-contain filter drop-shadow" />
              </div>
              <div className="text-left">
                <div className="font-heading font-bold text-xl sm:text-2xl tracking-widest text-[#2e1d10] uppercase">
                  WIRE & WAGON
                </div>
                <div className="text-[10px] font-mono tracking-widest text-[#7a582c] uppercase font-bold">
                  EXPEDITION FREIGHT & TELEGRAPH NETWORKS · EST. 1900
                </div>
              </div>
            </div>

            <div className="text-sm font-heading font-bold text-[#873e16] tracking-wider uppercase mt-3">
              OFFICIAL FREIGHT WAYBILL & CARGO MANIFEST
            </div>
            <div className="text-[10px] font-mono text-[#66533c] uppercase tracking-widest">
              SURAT JALAN RESMI ANGKUTAN LOGISTIK & PERBENDAHARAAN STASIUN
            </div>

            {/* Official Wax / Est 1900 Stamp Image */}
            <div className="absolute top-0 right-0 w-16 sm:w-20 opacity-80 pointer-events-none">
              <img src="/est-1900-stamp.png" alt="Official Stamp" className="w-full h-auto object-contain" />
            </div>
          </div>

          {/* Manifest Cipher Reference & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#f7f2e7] p-3 rounded border border-[#dfd4bf] text-xs font-mono">
            <div>
              <span className="text-[#735e46] block text-[10px] uppercase font-bold">WAYBILL CIPHER RESI:</span>
              <strong className="text-[#784315] text-sm tracking-wider">{order.receipt_number}</strong>
            </div>
            <div>
              <span className="text-[#735e46] block text-[10px] uppercase font-bold">TANGGAL PENDAFTARAN:</span>
              <span className="text-stone-800 font-bold">{formatDate(order.createdAt)}</span>
            </div>
            <div>
              <span className="text-[#735e46] block text-[10px] uppercase font-bold">STATUS EKSPEDISI:</span>
              <StatusBadge status={order.status} />
            </div>
          </div>

          {/* Waybill Manifest Details Table */}
          <div className="border border-[#cfc1a5] rounded overflow-hidden text-xs">
            <div className="bg-[#ebdcc2] px-3 py-2 font-heading font-bold text-[#382613] uppercase tracking-wider text-[11px] border-b border-[#cfc1a5]">
              RINCIAN KOMODITAS & PERJALANAN STASIUN
            </div>
            <div className="divide-y divide-[#dfd4bf] bg-white/70">
              <div className="grid grid-cols-1 sm:grid-cols-2 p-2.5 gap-2">
                <div>
                  <span className="text-[#735e46] font-mono text-[10px] uppercase block font-semibold">SAUDAGAR PENGIRIM (CLIENT):</span>
                  <strong className="text-[#2b2014] text-sm">{order.client?.username || 'Saudagar Terdaftar'}</strong>
                  {order.client?.email && <div className="text-[11px] text-stone-500 font-mono">{order.client.email}</div>}
                </div>
                <div>
                  <span className="text-[#735e46] font-mono text-[10px] uppercase block font-semibold">TERITORI & RUTE PENGIRIMAN:</span>
                  <span className="text-[#784315] font-bold font-mono uppercase tracking-wider">
                    {formatRouteType(order.route_type)}
                  </span>
                  <div className="text-xs text-stone-800 font-semibold mt-0.5">
                    {order.origin} &rarr; {order.destination}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 p-2.5 gap-2">
                <div>
                  <span className="text-[#735e46] font-mono text-[10px] uppercase block font-semibold">KOMODITAS KARGO:</span>
                  <strong className="text-stone-900">{order.item_name}</strong>
                </div>
                <div>
                  <span className="text-[#735e46] font-mono text-[10px] uppercase block font-semibold">BOBOT MUATAN:</span>
                  <strong className="text-stone-900">{order.weight_kg} Kilogram</strong>
                </div>
                <div>
                  <span className="text-[#735e46] font-mono text-[10px] uppercase block font-semibold">TARIF ONGKOS ANGKUT:</span>
                  <strong className="text-[#136336] text-sm font-mono">{formatCurrency(order.price)}</strong>
                  <div className="text-[10px] text-stone-600 font-mono">
                    {order.is_paid ? '✓ Lunas Terverifikasi' : '⏳ Menunggu Pelunasan'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 p-2.5 gap-2">
                <div>
                  <span className="text-[#735e46] font-mono text-[10px] uppercase block font-semibold">ARMADA LOGISTIK 1900:</span>
                  {order.vehicle ? (
                    <div>
                      <strong className="text-[#136336]">{order.vehicle.name}</strong>
                      <span className="text-stone-600 font-mono text-[11px] block">
                        Kapasitas: {order.vehicle.capacity_kg} kg · Biaya Dasar: Rp {order.vehicle.cost_per_km}/km
                      </span>
                    </div>
                  ) : (
                    <span className="text-stone-500 italic">Belum dialokasikan</span>
                  )}
                </div>
                <div>
                  <span className="text-[#735e46] font-mono text-[10px] uppercase block font-semibold">KURIR LAPANGAN:</span>
                  {order.courier ? (
                    <strong className="text-[#2b2014]">{order.courier.username}</strong>
                  ) : (
                    <span className="text-stone-500 italic">Belum ditugaskan</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Dual-ACC Verification Seals */}
          <div className="bg-[#fbf9f4] border border-[#cfc1a5] p-3 rounded text-xs space-y-2">
            <span className="text-[10px] font-mono font-bold text-[#4d3a24] uppercase tracking-wider block">
              STATUS PEMERIKSAAN OTORISASI GANDA (DUAL-ACC):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
              <div className="flex items-center justify-between p-2 rounded bg-white border border-[#e5dcce]">
                <span>ACC Serah Terima Kurir:</span>
                <strong className={order.is_courier_acc ? 'text-[#16a34a]' : 'text-stone-400'}>
                  {order.is_courier_acc ? '✓ TERTANDA (TERKIRIM)' : 'BELUM'}
                </strong>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-white border border-[#e5dcce]">
                <span>ACC Penerimaan Klien:</span>
                <strong className={order.is_client_acc ? 'text-[#16a34a]' : 'text-stone-400'}>
                  {order.is_client_acc ? '✓ TERTANDA (DITERIMA)' : 'BELUM'}
                </strong>
              </div>
            </div>
          </div>

          {order.issue_notes && (
            <div className="p-3 bg-[#fff8e7] border border-[#d98214] rounded text-xs text-[#6e430f] font-mono">
              <strong>CATATAN KHUSUS STASIUN:</strong> {order.issue_notes}
            </div>
          )}

          {/* Three Signatures Box */}
          <div className="pt-6 border-t-2 border-[#b58c42] grid grid-cols-3 gap-4 text-center text-xs">
            <div className="space-y-12">
              <div className="text-[10px] font-mono uppercase text-[#735e46] font-bold">
                KASIR PERBENDAHARAAN
              </div>
              <div className="border-t border-[#735e46] pt-1 font-mono text-[10px] text-stone-600">
                ( Cap & Tanda Tangan Kasir )
              </div>
            </div>

            <div className="space-y-12">
              <div className="text-[10px] font-mono uppercase text-[#735e46] font-bold">
                INSPEKTUR LAPANGAN
              </div>
              <div className="border-t border-[#735e46] pt-1 font-mono text-[10px] text-stone-600">
                ( Cap Verifikasi Supervisor )
              </div>
            </div>

            <div className="space-y-12">
              <div className="text-[10px] font-mono uppercase text-[#735e46] font-bold">
                KEPALA STASIUN
              </div>
              <div className="border-t border-[#735e46] pt-1 font-mono text-[10px] text-stone-600">
                ( Finalisasi Manager )
              </div>
            </div>
          </div>

          {/* Footnote */}
          <div className="text-[9px] font-mono text-center text-[#85735c] border-t border-[#e5dcce] pt-3">
            Diterbitkan oleh Sistem Telegraf Wire & Wagon · Dokumen ini sah sebagai tanda perjalanan kargo muatan resmi.
          </div>
        </div>
      </div>
    </div>
  );
}
