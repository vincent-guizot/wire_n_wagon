import React, { useState, useEffect } from 'react';
import orderService from '../../services/order.service.js';
import userService from '../../services/user.service.js';
import accService from '../../services/acc.service.js';
import StatusBadge from '../../components/StatusBadge';
import WaybillModal from '../../components/WaybillModal';
import {
  UserCheck,
  CheckSquare,
  Eye,
  Truck,
  CheckCircle,
  RotateCcw,
  AlertTriangle,
  Printer,
  XCircle
} from 'lucide-react';

export default function SupervisorDashboard() {
  const [orders, setOrders] = useState([]);
  const [couriers, setCouriers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Selected courier mapping per orderId
  const [selectedCourier, setSelectedCourier] = useState({});

  // Inspection modal state for Waiting_Verification side-by-side view
  const [inspectingOrder, setInspectingOrder] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);

  // Physical cargo inspection checklist
  const [inspectionChecklist, setInspectionChecklist] = useState({
    sealIntact: false,
    weightVerified: false,
    packagingDry: false
  });

  // Active Tab
  const [activeTab, setActiveTab] = useState('inspections'); // 'inspections' | 'roster'

  // Rejection & revision state
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectTarget, setRejectTarget] = useState('both');
  const [isRejecting, setIsRejecting] = useState(false);

  // Waybill preview modal state
  const [viewingWaybill, setViewingWaybill] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [ordersRes, couriersRes] = await Promise.all([
        orderService.getOrders(),
        userService.getUsers('courier')
      ]);
      setOrders(ordersRes.data);
      setCouriers(couriersRes.data);
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Failed to fetch supervisor dispatch data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAssignCourier = async (orderId) => {
    const courierId = selectedCourier[orderId];
    if (!courierId) {
      alert('Pilih kurir terlebih dahulu dari dropdown!');
      return;
    }

    setError('');
    setSuccess('');
    try {
      const res = await accService.supervisorAssignCourier(orderId, { courierId });
      setSuccess(res.message || 'Courier assigned. Expedition is now On_Delivery!');
      fetchData();
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Failed to assign courier');
    }
  };

  const handleSupervisorVerify = async (orderId) => {
    setError('');
    setSuccess('');
    setIsVerifying(true);
    try {
      const res = await accService.supervisorVerifyAcc(orderId);
      setSuccess(res.message || 'Field verification approved! Order is now Verified.');
      setInspectingOrder(null);
      fetchData();
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Failed to verify dual-proof');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSupervisorReject = async (orderId) => {
    if (!rejectReason.trim()) {
      alert('Tuliskan alasan penolakan / catatan revisi terlebih dahulu!');
      return;
    }
    setError('');
    setSuccess('');
    setIsRejecting(true);
    try {
      const res = await accService.supervisorRejectAcc(orderId, {
        reason: rejectReason.trim(),
        target: rejectTarget
      });
      setSuccess(res.message || 'Verifikasi ditolak. Status kargo dikembalikan ke On_Delivery untuk revisi bukti.');
      setInspectingOrder(null);
      setShowRejectForm(false);
      setRejectReason('');
      fetchData();
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Gagal menolak verifikasi');
    } finally {
      setIsRejecting(false);
    }
  };

  const waitingAssignment = orders.filter((o) => o.status === 'Vehicle_Assigned');
  const waitingVerification = orders.filter((o) => o.status === 'Waiting_Verification');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 font-serif">
      {/* Page Title */}
      <div className="text-center mb-8">
        <h1 className="text-3xl sm:text-4xl font-heading font-bold text-[#1a140d] tracking-wide uppercase drop-shadow-2xs">
          SUPERVISOR FIELD INSPECTION & DISPATCH
        </h1>
        <div className="flex items-center justify-center gap-3 my-2">
          <div className="h-[1px] w-16 bg-[#caa455]"></div>
          <span className="text-[#caa455] text-xs">❖</span>
          <div className="h-[1px] w-16 bg-[#caa455]"></div>
        </div>
        <p className="text-xs font-mono font-semibold text-[#66533c] uppercase tracking-widest">
          COURIER DISPATCH &nbsp;·&nbsp; DUAL PHOTO AUDIT &nbsp;·&nbsp; FIELD VERIFICATION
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

      {/* Supervisor Navigation Tabs */}
      <div className="flex border-b-2 border-[#caa455] mb-6">
        <button
          onClick={() => setActiveTab('inspections')}
          className={`px-5 py-2.5 font-heading text-xs font-bold uppercase tracking-wider transition cursor-pointer border-t-2 border-x-2 rounded-t-md ${
            activeTab === 'inspections'
              ? 'bg-[#0e271f] text-[#ecd89f] border-[#caa455]'
              : 'bg-white/60 text-[#735e46] border-transparent hover:bg-white'
          }`}
        >
          Antrean Inspeksi Lapangan ({waitingVerification.length + waitingAssignment.length})
        </button>
        <button
          onClick={() => setActiveTab('roster')}
          className={`px-5 py-2.5 font-heading text-xs font-bold uppercase tracking-wider transition cursor-pointer border-t-2 border-x-2 rounded-t-md ml-2 ${
            activeTab === 'roster'
              ? 'bg-[#0e271f] text-[#ecd89f] border-[#caa455]'
              : 'bg-white/60 text-[#735e46] border-transparent hover:bg-white'
          }`}
        >
          Monitor Roster Kurir Stasiun ({couriers.length})
        </button>
      </div>

      {activeTab === 'inspections' ? (
        <>
          {/* Section 1: Side-by-Side Dual-ACC Audit Queue */}
      <div className="rounded-lg shadow-md overflow-hidden mb-8">
        <div className="bg-[#0e271f] text-[#ecd89f] border-2 border-[#caa455] p-3 sm:p-3.5 flex items-center justify-between rounded-t-lg shadow-sm">
          <div className="flex items-center gap-2.5">
            <CheckSquare className="w-5 h-5 text-[#ecd89f]" />
            <h2 className="font-heading font-bold text-sm sm:text-base tracking-wider uppercase text-[#fff0c9]">
              DUAL-PROOF AUDIT QUEUE (STATUS: WAITING_VERIFICATION) ({waitingVerification.length})
            </h2>
          </div>
          <button
            onClick={fetchData}
            className="text-xs font-mono font-bold text-[#ecd89f] hover:text-white flex items-center gap-1 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Refresh Manifest</span>
          </button>
        </div>

        <div
          className="border-x-2 border-b-2 border-[#cfc1a5] bg-[#fbf9f4] p-5 sm:p-6 rounded-b-lg"
          style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}
        >
          {waitingVerification.length === 0 ? (
            <div className="text-xs font-mono text-[#735e46] italic p-4 bg-white/70 rounded border border-[#dfd4bf]">
              Saat ini tidak ada pesanan yang menunggu audit verifikasi ganda.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {waitingVerification.map((order) => (
                <div key={order.id} className="bg-white/95 p-4 rounded-md border-2 border-[#cca663] shadow-xs space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-mono font-bold text-sm text-[#784315]">{order.receiptNumber}</span>
                      <div className="text-xs text-stone-700 font-medium mt-0.5">
                        {order.itemName} ({order.weightKg} kg) · {order.origin} &rarr; {order.destination}
                      </div>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>

                  <div className="bg-[#f7f2e7] p-2.5 rounded border border-[#dfd4bf] text-xs space-y-1">
                    <div><strong>Armada:</strong> {order.vehicle?.name}</div>
                    <div><strong>Kurir:</strong> {order.courier?.username}</div>
                    <div><strong>Klien:</strong> {order.client?.username}</div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setViewingWaybill(order)}
                      className="px-3 py-2 bg-white hover:bg-stone-100 text-stone-700 text-xs font-bold rounded border border-stone-300 shadow-2xs flex items-center gap-1.5 cursor-pointer"
                      title="Lihat Dokumen Surat Jalan Manifest"
                    >
                      <Printer className="w-3.5 h-3.5 text-stone-600" />
                      <span>Surat Jalan</span>
                    </button>
                    <button
                      onClick={() => {
                        setInspectingOrder(order);
                        setShowRejectForm(false);
                        setRejectReason('');
                        setInspectionChecklist({
                          sealIntact: false,
                          weightVerified: false,
                          packagingDry: false
                        });
                      }}
                      className="flex-1 py-2 bg-gradient-to-b from-[#873e16] to-[#59260a] text-[#fff0cf] text-xs font-heading font-bold uppercase tracking-wider rounded border border-[#caa455] shadow flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <Eye className="w-4 h-4 text-[#ffd885]" />
                      Review Dual Proof & ACC
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Section 2: Assign Courier Queue */}
      <div className="rounded-lg shadow-md overflow-hidden mb-8">
        <div className="bg-[#0e271f] text-[#ecd89f] border-2 border-[#caa455] p-3 sm:p-3.5 flex items-center justify-between rounded-t-lg shadow-sm">
          <div className="flex items-center gap-2.5">
            <Truck className="w-5 h-5 text-[#ecd89f]" />
            <h2 className="font-heading font-bold text-sm sm:text-base tracking-wider uppercase text-[#fff0c9]">
              COURIER ASSIGNMENT QUEUE (STATUS: VEHICLE_ASSIGNED) ({waitingAssignment.length})
            </h2>
          </div>
        </div>

        <div
          className="border-x-2 border-b-2 border-[#cfc1a5] bg-[#fbf9f4] p-5 sm:p-6 rounded-b-lg space-y-4"
          style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}
        >
          {waitingAssignment.length === 0 ? (
            <div className="text-xs font-mono text-[#735e46] italic p-4 bg-white/70 rounded border border-[#dfd4bf]">
              Tidak ada pesanan yang menunggu penugasan kurir saat ini.
            </div>
          ) : (
            waitingAssignment.map((order) => (
              <div
                key={order.id}
                className="bg-white/95 p-4 rounded-md border border-[#dfd4bf] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-[#784315]">{order.receiptNumber}</span>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="text-xs text-stone-800 mt-1">
                    <strong>Cargo:</strong> {order.itemName} ({order.weightKg} kg) | <strong>Route:</strong> {order.origin} &rarr; {order.destination}
                  </div>
                  <div className="text-xs text-[#853c12] font-mono mt-0.5">
                    <strong>Armada:</strong> {order.vehicle?.name} (Tarif: Rp {order.price?.toLocaleString()})
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={selectedCourier[order.id] || ''}
                    onChange={(e) =>
                      setSelectedCourier({ ...selectedCourier, [order.id]: e.target.value })
                    }
                    className="px-3 py-1.5 bg-white border border-[#c5b597] rounded text-xs text-[#241c14] focus:ring-2 focus:ring-[#853c12] font-serif shadow-inner"
                  >
                    <option value="">-- Pilih Kurir Armada --</option>
                    {couriers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.username} ({c.email})
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => handleAssignCourier(order.id)}
                    className="px-3.5 py-1.5 bg-gradient-to-b from-[#873e16] to-[#59260a] text-[#fff0cf] text-xs font-heading font-bold uppercase tracking-wider rounded border border-[#caa455] shadow flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-[#ffd885]" />
                    Assign & Dispatch
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
        </>
      ) : (
        /* Section: Courier Roster Monitor */
        <div className="rounded-lg shadow-md overflow-hidden mb-8">
          <div className="bg-[#0e271f] text-[#ecd89f] border-2 border-[#caa455] p-3 sm:p-3.5 flex items-center justify-between rounded-t-lg shadow-sm">
            <div className="flex items-center gap-2.5">
              <UserCheck className="w-5 h-5 text-[#ecd89f]" />
              <h2 className="font-heading font-bold text-sm sm:text-base tracking-wider uppercase text-[#fff0c9]">
                DAFTAR ROSTER & STATUS KURIR STASIUN AKTIF ({couriers.length})
              </h2>
            </div>
            <button
              onClick={fetchData}
              className="text-xs font-mono font-bold text-[#ecd89f] hover:text-white flex items-center gap-1 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Refresh Roster</span>
            </button>
          </div>

          <div
            className="border-x-2 border-b-2 border-[#cfc1a5] bg-[#fbf9f4] p-5 sm:p-6 rounded-b-lg space-y-4"
            style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}
          >
            {couriers.length === 0 ? (
              <div className="text-xs font-mono text-[#735e46] italic p-4 bg-white/70 rounded border border-[#dfd4bf]">
                Belum ada kurir lapangan yang terdaftar di roster stasiun.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {couriers.map((courier) => {
                  const courierActiveOrders = orders.filter(
                    (o) => o.courierId === courier.id && ['Vehicle_Assigned', 'On_Delivery', 'Waiting_Verification'].includes(o.status)
                  );
                  const courierCompletedOrders = orders.filter(
                    (o) => o.courierId === courier.id && o.status === 'Completed'
                  );
                  const isOnRoute = courierActiveOrders.some((o) => o.status === 'On_Delivery');

                  return (
                    <div
                      key={courier.id}
                      className="bg-white/95 p-4 rounded-md border-2 border-[#d5c7ad] shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2 border-b border-[#e5dcce] pb-2">
                        <div>
                          <strong className="text-sm font-heading text-[#1c140d] block">{courier.username}</strong>
                          <span className="text-[11px] font-mono text-[#735e46]">{courier.email}</span>
                        </div>
                        <span
                          className={`px-2.5 py-1 text-[10px] font-mono font-bold uppercase rounded border ${
                            isOnRoute
                              ? 'bg-[#fff8e7] text-[#853c12] border-[#d98214]'
                              : courierActiveOrders.length > 0
                              ? 'bg-[#eff6ff] text-[#1b5087] border-[#93c5fd]'
                              : 'bg-[#e6f8ee] text-[#136336] border-[#16a34a]'
                          }`}
                        >
                          {isOnRoute
                            ? '🚶 Sedang di Rute Jalan'
                            : courierActiveOrders.length > 0
                            ? '📦 Penugasan Baru'
                            : '✓ Standby di Stasiun'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-[#fbf9f4] p-2.5 rounded border border-[#dfd4bf]">
                        <div>
                          <span className="text-stone-500 text-[10px] block">Tugas Aktif:</span>
                          <strong className="text-stone-900">{courierActiveOrders.length} Pesanan</strong>
                        </div>
                        <div>
                          <span className="text-stone-500 text-[10px] block">Total Selesai:</span>
                          <strong className="text-[#136336]">{courierCompletedOrders.length} Pesanan</strong>
                        </div>
                      </div>

                      {courierActiveOrders.length > 0 && (
                        <div className="text-[11px] font-mono text-[#735e46] space-y-1">
                          <span className="font-bold block text-[10px] uppercase text-[#853c12]">Manifes Yang Dibawa:</span>
                          {courierActiveOrders.map((o) => (
                            <div key={o.id} className="flex justify-between items-center bg-stone-50 px-2 py-1 rounded border border-stone-200">
                              <span>{o.receiptNumber} ({o.origin} &rarr; {o.destination})</span>
                              <span className="text-[10px] font-semibold">{o.status}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Side-by-Side Dual Photo Audit Modal */}
      {inspectingOrder && (
        <div className="fixed inset-0 bg-[#0e1612]/75 backdrop-blur-2xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div
            className="bg-[#fdfbf6] border-4 border-[#3d2c1c] rounded-lg max-w-4xl w-full p-6 sm:p-8 shadow-2xl space-y-4"
            style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}
          >
            <div className="flex justify-between items-start border-b border-[#d8caba] pb-3">
              <div>
                <h3 className="text-xl font-heading font-bold text-[#21170d] tracking-wide">
                  DUAL EVIDENCE AUDIT (AUDIT BUKTI FOTO)
                </h3>
                <p className="text-xs font-mono text-[#735e46] mt-0.5">
                  Waybill: <strong className="text-[#853c12]">{inspectingOrder.receiptNumber}</strong> | Cargo: {inspectingOrder.itemName}
                </p>
              </div>
              <button
                onClick={() => setInspectingOrder(null)}
                className="text-[#735e46] hover:text-[#21170d] text-2xl font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Side-by-Side Photo Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-4 rounded border-2 border-[#b58c42] shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#4d3a24] font-heading uppercase">
                    1. Bukti Foto Serah Terima Kurir
                  </span>
                  <span className="text-[10px] font-mono bg-[#f5eeff] text-[#55278c] px-2 py-0.5 rounded font-semibold border border-[#cfb5f5]">
                    Kurir: {inspectingOrder.courier?.username}
                  </span>
                </div>
                <div className="aspect-video bg-stone-100 rounded border border-[#dfd4bf] flex items-center justify-center overflow-hidden mb-2">
                  {inspectingOrder.courierProofUrl ? (
                    <img
                      src={inspectingOrder.courierProofUrl}
                      alt="Courier Proof"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=600&auto=format&fit=crop&q=80';
                      }}
                    />
                  ) : (
                    <span className="text-xs text-stone-400 italic">No URL provided</span>
                  )}
                </div>
                <p className="text-[11px] font-mono text-[#735e46] truncate">
                  <strong>URL:</strong> {inspectingOrder.courierProofUrl}
                </p>
              </div>

              <div className="bg-white p-4 rounded border-2 border-[#16a34a] shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#136336] font-heading uppercase">
                    2. Bukti Foto Penerimaan Klien
                  </span>
                  <span className="text-[10px] font-mono bg-[#e6f8ee] text-[#136336] px-2 py-0.5 rounded font-semibold border border-[#7ed49d]">
                    Klien: {inspectingOrder.client?.username}
                  </span>
                </div>
                <div className="aspect-video bg-stone-100 rounded border border-[#dfd4bf] flex items-center justify-center overflow-hidden mb-2">
                  {inspectingOrder.clientProofUrl ? (
                    <img
                      src={inspectingOrder.clientProofUrl}
                      alt="Client Proof"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80';
                      }}
                    />
                  ) : (
                    <span className="text-xs text-stone-400 italic">No URL provided</span>
                  )}
                </div>
                <p className="text-[11px] font-mono text-[#735e46] truncate">
                  <strong>URL:</strong> {inspectingOrder.clientProofUrl}
                </p>
              </div>
            </div>

            {/* Physical Cargo Inspection Checklist */}
            <div className="p-3.5 bg-white/95 rounded border-2 border-[#caa455] shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-heading font-bold text-[#3a2211] uppercase tracking-wide flex items-center gap-1.5">
                  <CheckSquare className="w-3.5 h-3.5 text-[#853c12]" />
                  <span>CHECKLIST KELAYAKAN FISIK KARGO SEBELUM ACC:</span>
                </span>
                <span
                  className={`text-[10px] font-mono font-bold ${
                    inspectionChecklist.sealIntact && inspectionChecklist.weightVerified && inspectionChecklist.packagingDry
                      ? 'text-[#136336]'
                      : 'text-[#853c12]'
                  }`}
                >
                  {inspectionChecklist.sealIntact && inspectionChecklist.weightVerified && inspectionChecklist.packagingDry
                    ? '✓ 3/3 Poin Lolos Verifikasi'
                    : '⏳ Wajib Centang 3 Poin untuk Membuka Tombol ACC'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-serif">
                <label className="flex items-center gap-2 p-2 bg-[#fcfbf9] rounded border border-[#dfd4bf] cursor-pointer hover:bg-stone-50 select-none">
                  <input
                    type="checkbox"
                    checked={inspectionChecklist.sealIntact}
                    onChange={(e) => setInspectionChecklist({ ...inspectionChecklist, sealIntact: e.target.checked })}
                    className="rounded text-[#853c12] focus:ring-[#853c12]"
                  />
                  <span>Segel Timah Utuh & Terkunci</span>
                </label>
                <label className="flex items-center gap-2 p-2 bg-[#fcfbf9] rounded border border-[#dfd4bf] cursor-pointer hover:bg-stone-50 select-none">
                  <input
                    type="checkbox"
                    checked={inspectionChecklist.weightVerified}
                    onChange={(e) => setInspectionChecklist({ ...inspectionChecklist, weightVerified: e.target.checked })}
                    className="rounded text-[#853c12] focus:ring-[#853c12]"
                  />
                  <span>Timbangan Fisik Sesuai Manifes</span>
                </label>
                <label className="flex items-center gap-2 p-2 bg-[#fcfbf9] rounded border border-[#dfd4bf] cursor-pointer hover:bg-stone-50 select-none">
                  <input
                    type="checkbox"
                    checked={inspectionChecklist.packagingDry}
                    onChange={(e) => setInspectionChecklist({ ...inspectionChecklist, packagingDry: e.target.checked })}
                    className="rounded text-[#853c12] focus:ring-[#853c12]"
                  />
                  <span>Peti / Karung Kering & Kedap Air</span>
                </label>
              </div>
            </div>

            {/* Rejection Form Box (Expandable) */}
            {showRejectForm ? (
              <div className="p-4 bg-[#fdf2f2] rounded border-2 border-[#dc2626] space-y-3">
                <div className="flex items-center gap-2 text-[#8c1d18] font-heading font-bold text-xs uppercase tracking-wide">
                  <AlertTriangle className="w-4 h-4 text-[#dc2626]" />
                  <span>INSTRUKSI PENOLAKAN & PERMINTAAN REVISI BUKTI LAPANGAN</span>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-stone-800 uppercase mb-1">
                    ALASAN PENOLAKAN INSPEKSI (WAJIB):
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Contoh: Foto bukti kurir buram, segel timbangan peti tidak terlihat jelas. Harap unggah ulang foto fisik barang."
                    className="w-full px-3 py-2 bg-white border border-[#c5b597] rounded text-xs text-stone-900 focus:ring-1 focus:ring-[#8c1d18] font-serif shadow-inner"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-stone-700 font-bold">PIHAK YANG PERLU UNGGAH ULANG:</span>
                    <select
                      value={rejectTarget}
                      onChange={(e) => setRejectTarget(e.target.value)}
                      className="px-2.5 py-1 bg-white border border-[#c5b597] rounded text-xs text-stone-800 font-mono shadow-2xs"
                    >
                      <option value="both">Keduanya (Kurir & Klien)</option>
                      <option value="courier">Hanya Kurir Lapangan</option>
                      <option value="client">Hanya Klien (Saudagar)</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setShowRejectForm(false)}
                      className="px-3.5 py-1.5 bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-semibold rounded border border-stone-400 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSupervisorReject(inspectingOrder.id)}
                      disabled={isRejecting}
                      className="px-4 py-1.5 bg-[#8c1d18] hover:bg-[#a8231e] text-white text-xs font-heading font-bold uppercase tracking-wider rounded border border-[#f7a29e] shadow flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <XCircle className="w-3.5 h-3.5 text-[#ffdcd9]" />
                      {isRejecting ? 'Memproses...' : 'Konfirmasi Tolak & Minta Revisi'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Bottom bar */
              <div className="p-4 bg-[#fbf5e6] rounded border border-[#cca663] flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-xs text-[#593d1f]">
                  Periksa kedua bukti foto. Jika valid, klik ACC Verifikasi. Jika tidak memenuhi standar, tolak untuk meminta unggah ulang.
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewingWaybill(inspectingOrder)}
                    className="px-3.5 py-2 text-xs font-semibold text-[#784315] bg-white hover:bg-[#fff9ed] rounded border border-[#caa455] flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    title="Lihat Surat Jalan Manifest"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#853c12]" />
                    <span>Surat Jalan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRejectForm(true)}
                    className="px-4 py-2 text-xs font-heading font-bold uppercase tracking-wider text-[#8c1d18] bg-[#fdeeed] hover:bg-[#fbdad8] rounded border border-[#f7a29e] flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <XCircle className="w-3.5 h-3.5 text-[#8c1d18]" />
                    <span>Tolak & Revisi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSupervisorVerify(inspectingOrder.id)}
                    disabled={
                      isVerifying ||
                      !(inspectionChecklist.sealIntact && inspectionChecklist.weightVerified && inspectionChecklist.packagingDry)
                    }
                    className="px-5 py-2 bg-gradient-to-b from-[#136336] to-[#0c4023] text-white text-xs font-heading font-bold uppercase tracking-wider rounded border border-[#caa455] shadow flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    title={
                      inspectionChecklist.sealIntact && inspectionChecklist.weightVerified && inspectionChecklist.packagingDry
                        ? 'Setujui Verifikasi Lapangan'
                        : 'Centang 3 poin checklist di atas terlebih dahulu'
                    }
                  >
                    <CheckCircle className="w-4 h-4 text-[#a7f3d0]" />
                    {isVerifying ? 'Verifying...' : 'ACC Verifikasi Lapangan'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Waybill Printout Modal */}
      {viewingWaybill && (
        <WaybillModal order={viewingWaybill} onClose={() => setViewingWaybill(null)} />
      )}
    </div>
  );
}
