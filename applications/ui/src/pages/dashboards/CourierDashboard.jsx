import React, { useState, useEffect } from 'react';
import orderService from '../../services/order.service.js';
import accService from '../../services/acc.service.js';
import StatusBadge, { ProgressStepper } from '../../components/StatusBadge';
import WaybillModal from '../../components/WaybillModal';
import { formatDate } from '../../helpers/formatters';
import { Truck, CheckCircle, Image, RotateCcw, Search, Printer, AlertTriangle, PenTool, X } from 'lucide-react';

export default function CourierDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Proof Modal state
  const [activeProofOrder, setActiveProofOrder] = useState(null);
  const [courierProofUrl, setCourierProofUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Digital Signature Pad state
  const canvasRef = React.useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSigned, setHasSigned] = useState(false);

  // Field Incident Report Modal state
  const [activeIncidentOrder, setActiveIncidentOrder] = useState(null);
  const [incidentCategory, setIncidentCategory] = useState('Kerusakan Armada / As Roda Patah');
  const [incidentDetail, setIncidentDetail] = useState('');
  const [isSubmittingIncident, setIsSubmittingIncident] = useState(false);

  // Waybill Preview Modal state
  const [viewingWaybill, setViewingWaybill] = useState(null);

  const fetchAssignedOrders = async () => {
    try {
      setLoading(true);
      const res = await orderService.getOrders();
      setOrders(res.data);
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Failed to fetch courier deliveries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignedOrders();
  }, []);

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#2b1809';
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    setIsDrawing(true);
    setHasSigned(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const startDrawingTouch = (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#2b1809';
    ctx.beginPath();
    ctx.moveTo(touch.clientX - rect.left, touch.clientY - rect.top);
    setIsDrawing(true);
    setHasSigned(true);
  };

  const drawTouch = (e) => {
    e.preventDefault();
    if (!isDrawing) return;
    const touch = e.touches[0];
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(touch.clientX - rect.left, touch.clientY - rect.top);
    ctx.stroke();
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSigned(false);
  };

  const handleSubmitIncident = async (e) => {
    e.preventDefault();
    if (!activeIncidentOrder) return;
    if (!incidentDetail.trim()) {
      alert('Tuliskan rincian kendala jalanan terlebih dahulu!');
      return;
    }
    setError('');
    setSuccess('');
    setIsSubmittingIncident(true);

    try {
      const fullMessage = `[Kategori: ${incidentCategory}] ${incidentDetail.trim()}`;
      await orderService.reportIncident(activeIncidentOrder.id, fullMessage);
      setSuccess('Warta kendala jalanan berhasil dicatat & dikirim ke Stasiun!');
      setActiveIncidentOrder(null);
      setIncidentDetail('');
      fetchAssignedOrders();
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Gagal melaporkan kendala rute');
    } finally {
      setIsSubmittingIncident(false);
    }
  };

  const handleSubmitCourierAcc = async (e) => {
    e.preventDefault();
    if (!activeProofOrder) return;
    setError('');
    setSuccess('');
    setIsSubmitting(true);

    try {
      const res = await accService.courierDeliverAcc(activeProofOrder.id, {
        courierProofUrl: courierProofUrl
      });
      setSuccess(res.message || 'Delivery completion submitted successfully!');
      setActiveProofOrder(null);
      setCourierProofUrl('');
      fetchAssignedOrders();
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Failed to submit courier delivery ACC');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const matchesFilter = filterStatus === 'ALL' || o.status === filterStatus;
    const matchesSearch =
      o.receiptNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.origin.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.destination.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 font-serif">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-3xl sm:text-4xl font-heading font-bold text-[#1a140d] tracking-wide uppercase drop-shadow-2xs">
          COURIER WAYBILL & TRANSIT MANIFEST
        </h1>
        <div className="flex items-center justify-center gap-3 my-2">
          <div className="h-[1px] w-16 bg-[#caa455]"></div>
          <span className="text-[#caa455] text-xs">❖</span>
          <div className="h-[1px] w-16 bg-[#caa455]"></div>
        </div>
        <p className="text-xs font-mono font-semibold text-[#66533c] uppercase tracking-widest">
          ASSIGNED DISPATCHES &nbsp;·&nbsp; FLEET OPERATIONS &nbsp;·&nbsp; DUAL-ACC HANDOVER
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-[#fdf2f2] border-l-4 border-[#8c1d18] text-[#8c1d18] text-xs rounded shadow-xs flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-[#8c1d18] font-bold text-sm cursor-pointer">&times;</button>
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-[#e6f8ee] border-l-4 border-[#16a34a] text-[#136336] text-xs rounded shadow-xs flex items-center justify-between">
          <span>{success}</span>
          <button onClick={() => setSuccess('')} className="text-[#136336] font-bold text-sm cursor-pointer">&times;</button>
        </div>
      )}

      {/* Manifest Box */}
      <div className="rounded-lg shadow-md overflow-hidden">
        <div className="bg-[#0e271f] text-[#ecd89f] border-2 border-[#caa455] p-3 sm:p-3.5 flex items-center justify-between rounded-t-lg shadow-sm">
          <div className="flex items-center gap-2.5">
            <Truck className="w-5 h-5 text-[#ecd89f]" />
            <h2 className="font-heading font-bold text-sm sm:text-base tracking-wider uppercase text-[#fff0c9]">
              ASSIGNED DISPATCHES ({orders.length})
            </h2>
          </div>
          <button
            onClick={fetchAssignedOrders}
            className="text-xs font-mono font-bold text-[#ecd89f] hover:text-white flex items-center gap-1 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Refresh Manifest</span>
          </button>
        </div>

        <div
          className="border-x-2 border-b-2 border-[#cfc1a5] bg-[#fbf9f4] p-5 sm:p-6 space-y-5 rounded-b-lg min-h-[400px]"
          style={{
            backgroundImage: `url('/parchment-paper.png')`,
            backgroundSize: 'cover'
          }}
        >
          {/* Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pb-3 border-b border-[#dfd4bf]">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#85735c]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari resi / nama barang / stasiun..."
                className="w-full pl-8 pr-3 py-1.5 bg-white/90 border border-[#c5b597] rounded text-xs text-[#241c14] focus:ring-1 focus:ring-[#853c12] font-serif shadow-inner"
              />
            </div>
            <div className="flex items-center gap-1 overflow-x-auto text-[11px] font-mono">
              {['ALL', 'On_Delivery', 'Waiting_Verification', 'Verified', 'Completed'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`px-2.5 py-1 rounded border transition cursor-pointer whitespace-nowrap ${
                    filterStatus === st
                      ? 'bg-[#784315] text-[#fff0cf] border-[#59260a] font-bold shadow-xs'
                      : 'bg-white/80 text-[#735e46] border-[#cfc1a5] hover:bg-white'
                  }`}
                >
                  {st === 'ALL' ? 'Semua' : st.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-[#735e46] font-mono text-sm">
              Retrieving Courier Route Roster...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-12 text-center text-[#735e46] font-serif italic border-2 border-dashed border-[#cfc1a5] rounded-md">
              {orders.length === 0
                ? 'No expeditions currently assigned to your route roster. Check back after Supervisor dispatch.'
                : 'Tidak ada tugas yang sesuai dengan filter atau kata kunci pencarian.'}
            </div>
          ) : (
            filteredOrders.map((order) => (
              <div
                key={order.id}
                className="p-5 bg-white/95 border-2 border-[#d5c7ad] rounded-md shadow-xs space-y-4 hover:border-[#b58c42] transition"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5dcce] pb-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-sm text-[#784315] px-3 py-1 bg-[#fffcf5] border border-[#cca663] rounded shadow-2xs">
                      {order.receiptNumber}
                    </span>
                    <span className="text-xs text-[#735e46] font-mono">
                      Assigned: {formatDate(order.updatedAt)}
                    </span>
                  </div>
                  <StatusBadge status={order.status} />
                </div>

                <ProgressStepper currentStatus={order.status} />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs bg-[#f7f2e7]/80 p-4 rounded border border-[#dfd4bf]">
                  <div>
                    <span className="text-[#735e46] font-mono block mb-1">CARGO SPECIFICATION</span>
                    <strong className="text-stone-900 text-sm font-semibold">{order.itemName}</strong>
                    <div className="text-stone-600 mt-0.5">Weight: {order.weightKg} kg · Route: {order.routeType}</div>
                  </div>

                  <div>
                    <span className="text-[#735e46] font-mono block mb-1">STATION ROUTE</span>
                    <div><strong>From:</strong> {order.origin}</div>
                    <div><strong>To:</strong> {order.destination}</div>
                  </div>

                  <div>
                    <span className="text-[#735e46] font-mono block mb-1">ASSIGNED ARMADA & CLIENT</span>
                    <div><strong>Armada:</strong> {order.vehicle ? order.vehicle.name : 'N/A'}</div>
                    <div><strong>Merchant:</strong> {order.client?.username} ({order.client?.email})</div>
                  </div>
                </div>

                {/* Station Incident Notes / Revision Instruction */}
                {order.issueNotes && (
                  <div className="p-3 bg-[#fff8e7] border-l-4 border-[#d98214] rounded-r text-xs text-[#784315] font-serif flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#d98214] shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-heading uppercase block text-[11px] text-[#853c12]">Catatan Stasiun / Instruksi Revisi:</strong>
                      <span className="whitespace-pre-line">{order.issueNotes}</span>
                    </div>
                  </div>
                )}

                {/* Dual Verification State Bar */}
                <div className="p-3 bg-[#fffcf5] rounded border border-[#cca663] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-4 font-mono">
                    <span>
                      Courier ACC:{' '}
                      {order.isCourierAcc ? (
                        <strong className="text-[#136336]">✓ Completed (URL Sent)</strong>
                      ) : (
                        <strong className="text-[#853c12]">⏳ Pending Proof Upload</strong>
                      )}
                    </span>
                    <span>
                      Client ACC:{' '}
                      {order.isClientAcc ? (
                        <strong className="text-[#136336]">✓ Completed</strong>
                      ) : (
                        <strong className="text-stone-500">⏳ Pending Client Receipt</strong>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {['Vehicle_Assigned', 'On_Delivery'].includes(order.status) && (
                      <button
                        onClick={() => {
                          setActiveIncidentOrder(order);
                          setIncidentCategory('Kerusakan Armada / As Roda Patah');
                          setIncidentDetail('');
                        }}
                        className="px-3 py-2 bg-white hover:bg-[#fff5f5] text-[#8c1d18] text-xs font-bold rounded border border-[#f7a29e] shadow-2xs flex items-center gap-1.5 cursor-pointer"
                        title="Laporkan Kendala atau Hambatan di Jalan"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-[#dc2626]" />
                        <span>Laporkan Kendala</span>
                      </button>
                    )}

                    <button
                      onClick={() => setViewingWaybill(order)}
                      className="px-3.5 py-2 bg-white hover:bg-stone-100 text-stone-700 text-xs font-bold rounded border border-stone-300 shadow-2xs flex items-center gap-1.5 cursor-pointer"
                      title="Lihat / Cetak Dokumen Surat Jalan"
                    >
                      <Printer className="w-3.5 h-3.5 text-stone-600" />
                      <span>Surat Jalan</span>
                    </button>

                    {order.status === 'On_Delivery' && !order.isCourierAcc && (
                      <button
                        onClick={() => {
                          setActiveProofOrder(order);
                          setCourierProofUrl('');
                          setTimeout(() => clearSignature(), 100);
                        }}
                        className="px-4 py-2 bg-gradient-to-b from-[#873e16] to-[#59260a] text-[#fff0cf] font-heading font-bold text-xs uppercase tracking-wider rounded border border-[#caa455] shadow flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <CheckCircle className="w-3.5 h-3.5 text-[#ffd885]" />
                        ACC Selesai Tugas
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Proof Modal */}
      {activeProofOrder && (
        <div className="fixed inset-0 bg-[#0e1612]/75 backdrop-blur-2xs flex items-center justify-center p-4 z-50">
          <div
            className="bg-[#fdfbf6] border-4 border-[#3d2c1c] rounded-lg max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-4"
            style={{
              backgroundImage: `url('/parchment-paper.png')`,
              backgroundSize: 'cover'
            }}
          >
            <div className="border-b border-[#d8caba] pb-3">
              <h3 className="text-xl font-heading font-bold text-[#21170d] tracking-wide">
                ACC SELESAI PENGIRIMAN KURIR
              </h3>
              <p className="text-xs text-[#735e46] font-mono mt-0.5">
                Waybill: <strong className="text-[#853c12]">{activeProofOrder.receiptNumber}</strong>
              </p>
            </div>

            <form onSubmit={handleSubmitCourierAcc} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-[#4d3a24] uppercase tracking-wider mb-1 font-mono">
                  URL Bukti Foto Serah Terima Kurir
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#735e46]">
                    <Image className="w-4 h-4" />
                  </span>
                  <input
                    type="url"
                    required
                    value={courierProofUrl}
                    onChange={(e) => setCourierProofUrl(e.target.value)}
                    placeholder="https://example.com/courier-handover-photo.jpg"
                    className="w-full pl-9 pr-3 py-2 bg-white/90 border border-[#c5b597] rounded text-sm text-[#241c14] focus:ring-2 focus:ring-[#853c12] focus:outline-none font-serif shadow-inner"
                  />
                </div>
                <p className="text-[11px] text-[#735e46] mt-1 italic font-serif">
                  Tautkan URL foto penyerahan kargo untuk verifikasi ganda bersama Klien.
                </p>
              </div>

              {/* Digital Signature Pad */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-[#4d3a24] uppercase tracking-wider font-mono flex items-center gap-1">
                    <PenTool className="w-3.5 h-3.5 text-[#853c12]" />
                    <span>Tanda Tangan Digital Penerima / Kurir</span>
                  </label>
                  <button
                    type="button"
                    onClick={clearSignature}
                    className="text-[10px] text-[#853c12] hover:underline font-mono cursor-pointer"
                  >
                    Hapus Goresan
                  </button>
                </div>
                <div className="border-2 border-dashed border-[#caa455] rounded bg-[#fffefc] p-1 shadow-inner relative">
                  <canvas
                    ref={canvasRef}
                    width={380}
                    height={100}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawingTouch}
                    onTouchMove={drawTouch}
                    onTouchEnd={stopDrawing}
                    className="w-full h-24 touch-none cursor-crosshair bg-transparent"
                  />
                  {!hasSigned && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-stone-300 text-xs italic font-serif">
                      Bubuhkan tanda tangan di sini...
                    </div>
                  )}
                </div>
                <p className="text-[10px] text-[#735e46] mt-1 italic font-serif">
                  Goreskan tanda tangan langsung pada area perkamen di atas dengan kursor mouse atau sentuhan jari.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#d8caba]">
                <button
                  type="button"
                  onClick={() => setActiveProofOrder(null)}
                  className="px-4 py-2 text-xs font-semibold text-[#4d3a24] bg-[#ebdcc4] hover:bg-[#decbb1] rounded border border-[#caa455] transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-heading font-bold uppercase tracking-wider bg-gradient-to-b from-[#873e16] to-[#59260a] text-[#fff0cf] rounded border border-[#caa455] shadow transition cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit ACC Pengiriman'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Field Route Incident Report Modal */}
      {activeIncidentOrder && (
        <div className="fixed inset-0 bg-[#0e1612]/75 backdrop-blur-2xs flex items-center justify-center p-4 z-50">
          <div
            className="bg-[#fdfbf6] border-4 border-[#8c1d18] rounded-lg max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-4"
            style={{
              backgroundImage: `url('/parchment-paper.png')`,
              backgroundSize: 'cover'
            }}
          >
            <div className="border-b border-[#e5dcce] pb-3 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 text-[#8c1d18]">
                  <AlertTriangle className="w-5 h-5 text-[#dc2626]" />
                  <h3 className="text-lg font-heading font-bold uppercase tracking-wide">
                    LAPORAN KENDALA RUTE JALAN
                  </h3>
                </div>
                <p className="text-xs text-[#735e46] font-mono mt-0.5">
                  Waybill: <strong className="text-[#853c12]">{activeIncidentOrder.receiptNumber}</strong>
                </p>
              </div>
              <button
                onClick={() => setActiveIncidentOrder(null)}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitIncident} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-[#4d3a24] uppercase tracking-wider mb-1 font-mono">
                  KATEGORI KENDALA / HAMBATAN:
                </label>
                <select
                  value={incidentCategory}
                  onChange={(e) => setIncidentCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#c5b597] rounded text-xs text-[#241c14] font-serif shadow-inner"
                >
                  <option value="Kerusakan Armada / As Roda Patah">Kerusakan Armada / As Roda Patah</option>
                  <option value="Jembatan / Rute Terputus Banjir">Jembatan / Rute Terputus Banjir</option>
                  <option value="Kondisi Cuaca Ekstrem / Badai Tropis">Kondisi Cuaca Ekstrem / Badai Tropis</option>
                  <option value="Penerima Belum Berada di Tempat">Penerima Belum Berada di Tempat</option>
                  <option value="Kemasan Rusak Terguncang di Jalan">Kemasan Rusak Terguncang di Jalan</option>
                  <option value="Kendala Lainnya">Kendala Lainnya</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#4d3a24] uppercase tracking-wider mb-1 font-mono">
                  RINCIAN WARTA KENDALA KURIR:
                </label>
                <textarea
                  rows={3}
                  required
                  value={incidentDetail}
                  onChange={(e) => setIncidentDetail(e.target.value)}
                  placeholder="Deskripsikan situasi di lapangan dan tindakan sementara yang diambil..."
                  className="w-full px-3 py-2 bg-white border border-[#c5b597] rounded text-xs text-[#241c14] font-serif shadow-inner focus:ring-1 focus:ring-[#8c1d18]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#e5dcce]">
                <button
                  type="button"
                  onClick={() => setActiveIncidentOrder(null)}
                  className="px-4 py-2 text-xs font-semibold text-[#4d3a24] bg-[#ebdcc4] hover:bg-[#decbb1] rounded border border-[#caa455] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingIncident}
                  className="px-4 py-2 text-xs font-heading font-bold uppercase tracking-wider bg-[#8c1d18] hover:bg-[#a8231e] text-white rounded border border-[#f7a29e] shadow transition cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-[#ffdcd9]" />
                  <span>{isSubmittingIncident ? 'Mengirim...' : 'Kirim Warta Kendala'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Waybill Modal */}
      {viewingWaybill && (
        <WaybillModal
          order={viewingWaybill}
          onClose={() => setViewingWaybill(null)}
        />
      )}
    </div>
  );
}
