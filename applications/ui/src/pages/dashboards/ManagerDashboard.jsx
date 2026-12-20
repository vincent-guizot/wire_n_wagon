import React, { useState, useEffect } from 'react';
import orderService from '../../services/order.service.js';
import vehicleService from '../../services/vehicle.service.js';
import accService from '../../services/acc.service.js';
import StatusBadge from '../../components/StatusBadge';
import WaybillModal from '../../components/WaybillModal';
import { formatCurrency, formatDate, getEligibleVehicles } from '../../helpers/formatters';
import { Truck, CheckCircle, RotateCcw, ShieldCheck, DollarSign, Package, Printer, BookOpen, Activity, X } from 'lucide-react';

export default function ManagerDashboard() {
  const [orders, setOrders] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Waybill Preview Modal state
  const [viewingWaybill, setViewingWaybill] = useState(null);

  // Daily Ledger Modal state
  const [showDailyLedger, setShowDailyLedger] = useState(false);

  // Vehicle assignment state per order
  const [selectedVehicle, setSelectedVehicle] = useState({});
  const [customPrice, setCustomPrice] = useState({});

  const fetchData = async () => {
    try {
      setLoading(true);
      const [ordersRes, vehiclesRes, analyticsRes] = await Promise.all([
        orderService.getOrders(),
        vehicleService.getVehicles(),
        accService.getAnalytics()
      ]);
      setOrders(ordersRes.data);
      setVehicles(vehiclesRes.data);
      setAnalytics(analyticsRes.data);
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Failed to fetch manager operations data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleManagerVehicleAcc = async (orderId) => {
    const vehicleId = selectedVehicle[orderId];
    const price = customPrice[orderId];

    if (!vehicleId) {
      alert('Pilih armada kendaraan terlebih dahulu!');
      return;
    }
    const parsedPrice = Number(price);
    if (
      price === undefined ||
      price === '' ||
      !/^\d+$/.test(String(price).trim()) ||
      !Number.isInteger(parsedPrice) ||
      parsedPrice <= 0
    ) {
      alert('Tentukan tarif ekspedisi yang valid (harus berupa bilangan bulat positif)!');
      return;
    }

    setError('');
    setSuccess('');

    try {
      const res = await accService.managerVehicleAcc(orderId, {
        vehicleId,
        price: parseInt(price, 10)
      });
      setSuccess(res.message || 'Vehicle assigned and ACC approved!');
      fetchData();
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Failed to submit vehicle ACC');
    }
  };

  const handleFinalizeExpedition = async (orderId) => {
    if (!window.confirm('ACC Finalisasi Ekspedisi ini dan tutup buku order?')) return;
    setError('');
    setSuccess('');

    try {
      const res = await accService.managerFinalizeAcc(orderId);
      setSuccess(res.message || 'Expedition finalized! Status is now Completed.');
      fetchData();
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Failed to finalize expedition');
    }
  };

  const awaitingVehicleAcc = orders.filter((o) => o.status === 'Payment_Verified');
  const awaitingFinalAcc = orders.filter((o) => o.status === 'Verified');

  // Gauge & Ledger Metrics
  const totalFleetCapacity = vehicles.reduce((sum, v) => sum + (v.capacityKg || 0), 0);
  const activeOrders = orders.filter((o) => !['Completed', 'Cancelled'].includes(o.status));
  const utilizedCapacity = activeOrders.reduce((sum, o) => sum + (o.weightKg || 0), 0);
  const utilizationPercentage = totalFleetCapacity > 0 ? Math.min(100, Math.round((utilizedCapacity / totalFleetCapacity) * 100)) : 0;
  const completedOrders = orders.filter((o) => o.status === 'Completed');
  const totalCompletedWeight = completedOrders.reduce((sum, o) => sum + (o.weightKg || 0), 0);
  const totalCompletedRevenue = completedOrders.reduce((sum, o) => sum + (o.price || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 font-serif">
      {/* Page Title */}
      <div className="text-center mb-8">
        <h1 className="text-3xl sm:text-4xl font-heading font-bold text-[#1a140d] tracking-wide uppercase drop-shadow-2xs">
          MANAGER EXPEDITION OPERATIONS & TARIFFS
        </h1>
        <div className="flex items-center justify-center gap-3 my-2">
          <div className="h-[1px] w-16 bg-[#caa455]"></div>
          <span className="text-[#caa455] text-xs">❖</span>
          <div className="h-[1px] w-16 bg-[#caa455]"></div>
        </div>
        <p className="text-xs font-mono font-semibold text-[#66533c] uppercase tracking-widest">
          ARMADA ALLOCATION &nbsp;·&nbsp; FREIGHT TARIFFING &nbsp;·&nbsp; EXPEDITION FINALIZATION
        </p>

        {/* Daily Ledger Action Trigger */}
        <div className="flex justify-center mt-3.5">
          <button
            onClick={() => setShowDailyLedger(true)}
            className="px-4 py-2 bg-gradient-to-b from-[#3a2211] to-[#201107] hover:from-[#4d2f19] hover:to-[#2e1a0d] text-[#ecd89f] text-xs font-mono font-bold tracking-wider uppercase rounded border-2 border-[#caa455] shadow flex items-center gap-2 cursor-pointer transition"
          >
            <BookOpen className="w-4 h-4 text-[#ffd885]" />
            <span>Warta Tutup Buku Harian (Daily Ledger)</span>
          </button>
        </div>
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

      {/* Analytics Metric Cards */}
      {analytics && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-[#fdfbf6] border-2 border-[#cfc1a5] p-5 rounded-lg shadow-sm" style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}>
            <span className="text-xs font-mono text-[#735e46] uppercase tracking-wider block font-bold">
              Total Revenue (Completed)
            </span>
            <div className="text-2xl font-bold font-heading text-[#784315] mt-1">
              {formatCurrency(analytics.totalRevenue)}
            </div>
            <span className="text-[11px] text-[#85735c] italic">Accumulated freight tariffs</span>
          </div>

          <div className="bg-[#fdfbf6] border-2 border-[#cfc1a5] p-5 rounded-lg shadow-sm" style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}>
            <span className="text-xs font-mono text-[#735e46] uppercase tracking-wider block font-bold">
              Active Manifests in Transit
            </span>
            <div className="text-2xl font-bold font-heading text-[#1b5087] mt-1">
              {analytics.totalActiveOrders}
            </div>
            <span className="text-[11px] text-[#85735c] italic">Excluding Completed & Cancelled</span>
          </div>

          <div className="bg-[#fdfbf6] border-2 border-[#cfc1a5] p-5 rounded-lg shadow-sm" style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}>
            <span className="text-xs font-mono text-[#735e46] uppercase tracking-wider block font-bold">
              Completed Expeditions
            </span>
            <div className="text-2xl font-bold font-heading text-[#136336] mt-1">
              {analytics.totalCompleted}
            </div>
            <span className="text-[11px] text-[#85735c] italic">Successfully signed off</span>
          </div>
        </div>
      )}

      {/* Fleet Capacity Utilization Gauge */}
      <div
        className="mb-8 p-5 rounded-lg border-2 border-[#caa455] bg-[#fbf9f4] shadow-sm"
        style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <Activity className="w-5 h-5 text-[#853c12]" />
            <h3 className="font-heading font-bold text-sm tracking-wide text-[#2c1d11] uppercase">
              STATION FLEET TONNAGE UTILIZATION GAUGE
            </h3>
          </div>
          <div className="text-xs font-mono font-bold text-[#735e46]">
            Muatan Dalam Transit: <strong className="text-[#853c12]">{utilizedCapacity} kg</strong> / {totalFleetCapacity} kg ({utilizationPercentage}%)
          </div>
        </div>

        {/* Progress gauge bar */}
        <div className="w-full bg-[#dfd4bf] h-4 rounded-full p-0.5 border border-[#caa455] shadow-inner overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              utilizationPercentage > 85
                ? 'bg-gradient-to-r from-[#d98214] to-[#8c1d18]'
                : 'bg-gradient-to-r from-[#136336] to-[#caa455]'
            }`}
            style={{ width: `${utilizationPercentage}%` }}
          />
        </div>

        <div className="flex justify-between items-center text-[10px] font-mono text-[#735e46] mt-2">
          <span>0 kg (Depot Standby)</span>
          <span className="italic">
            {utilizationPercentage > 85
              ? '⚠️ Beban Armada Stasiun Mendekati Batas Maksimum'
              : '✓ Kapasitas Armada Stasiun Tersedia Prima'}
          </span>
          <span>Kapasitas Total Armada: {totalFleetCapacity} kg</span>
        </div>
      </div>

      {/* Section 1: Final Audit Sign-Off Queue */}
      <div className="rounded-lg shadow-md overflow-hidden mb-8">
        <div className="bg-[#0e271f] text-[#ecd89f] border-2 border-[#caa455] p-3 sm:p-3.5 flex items-center justify-between rounded-t-lg shadow-sm">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#ecd89f]" />
            <h2 className="font-heading font-bold text-sm sm:text-base tracking-wider uppercase text-[#fff0c9]">
              FINAL AUDIT SIGN-OFF QUEUE (STATUS: VERIFIED) ({awaitingFinalAcc.length})
            </h2>
          </div>
          <button
            onClick={fetchData}
            className="text-xs font-mono font-bold text-[#ecd89f] hover:text-white flex items-center gap-1 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Refresh Operations</span>
          </button>
        </div>

        <div
          className="border-x-2 border-b-2 border-[#cfc1a5] bg-[#fbf9f4] p-5 sm:p-6 rounded-b-lg space-y-4"
          style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}
        >
          {awaitingFinalAcc.length === 0 ? (
            <div className="text-xs font-mono text-[#735e46] italic p-4 bg-white/70 rounded border border-[#dfd4bf]">
              Tidak ada pesanan yang menunggu finalisasi saat ini.
            </div>
          ) : (
            awaitingFinalAcc.map((order) => (
              <div
                key={order.id}
                className="bg-white/95 p-4 rounded-md border-2 border-[#16a34a] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-[#784315]">{order.receiptNumber}</span>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="text-xs text-stone-800 mt-1">
                    <strong>Cargo:</strong> {order.itemName} ({order.weightKg} kg) | <strong>Tarif:</strong> {formatCurrency(order.price)}
                  </div>
                  <div className="text-xs text-[#735e46] font-mono mt-0.5">
                    Armada: {order.vehicle?.name} | Kurir: {order.courier?.username} | Klien: {order.client?.username}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setViewingWaybill(order)}
                    className="px-3.5 py-2.5 bg-white hover:bg-stone-100 text-stone-700 text-xs font-bold rounded border border-stone-300 shadow-2xs flex items-center gap-1.5 cursor-pointer"
                    title="Lihat Dokumen Surat Jalan"
                  >
                    <Printer className="w-3.5 h-3.5 text-stone-600" />
                    <span>Surat Jalan</span>
                  </button>

                  <button
                    onClick={() => handleFinalizeExpedition(order.id)}
                    className="px-5 py-2.5 bg-gradient-to-b from-[#136336] to-[#0c4023] text-white text-xs font-heading font-bold uppercase tracking-wider rounded border border-[#caa455] shadow flex items-center gap-2 transition cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4 text-[#a7f3d0]" />
                    ACC Finalisasi Ekspedisi
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Section 2: Armada Assignment & Freight Tariffing */}
      <div className="rounded-lg shadow-md overflow-hidden mb-8">
        <div className="bg-[#0e271f] text-[#ecd89f] border-2 border-[#caa455] p-3 sm:p-3.5 flex items-center justify-between rounded-t-lg shadow-sm">
          <div className="flex items-center gap-2.5">
            <Truck className="w-5 h-5 text-[#ecd89f]" />
            <h2 className="font-heading font-bold text-sm sm:text-base tracking-wider uppercase text-[#fff0c9]">
              ARMADA ALLOCATION & TARIFFING (STATUS: PAYMENT_VERIFIED) ({awaitingVehicleAcc.length})
            </h2>
          </div>
        </div>

        <div
          className="border-x-2 border-b-2 border-[#cfc1a5] bg-[#fbf9f4] p-5 sm:p-6 rounded-b-lg space-y-4"
          style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}
        >
          {awaitingVehicleAcc.length === 0 ? (
            <div className="text-xs font-mono text-[#735e46] italic p-4 bg-white/70 rounded border border-[#dfd4bf]">
              Tidak ada pesanan baru yang menunggu penetapan armada saat ini.
            </div>
          ) : (
            awaitingVehicleAcc.map((order) => {
              const eligibleVehicles = getEligibleVehicles(vehicles, order.weightKg);

              return (
              <div
                key={order.id}
                className="bg-white/95 p-5 rounded-md border border-[#dfd4bf] shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5dcce] pb-2">
                  <div>
                    <span className="font-mono font-bold text-sm text-[#784315]">{order.receiptNumber}</span>
                    <span className="ml-2 text-xs text-[#735e46] font-mono">
                      Merchant: {order.client?.username}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setViewingWaybill(order)}
                      className="px-2.5 py-1 bg-white hover:bg-stone-100 text-stone-700 text-xs font-medium rounded border border-stone-300 shadow-2xs flex items-center gap-1 cursor-pointer"
                      title="Lihat Dokumen Surat Jalan"
                    >
                      <Printer className="w-3 h-3 text-stone-600" />
                      <span>Surat Jalan</span>
                    </button>
                    <StatusBadge status={order.status} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-[#f7f2e7] p-3 rounded border border-[#dfd4bf]">
                  <div>
                    <span className="text-[#735e46] font-mono block">CARGO & WEIGHT</span>
                    <strong>{order.itemName}</strong> ({order.weightKg} kg)
                  </div>
                  <div>
                    <span className="text-[#735e46] font-mono block">ROUTE TERRITORY</span>
                    <span className="uppercase font-semibold">{order.routeType.replace('_', ' ')}</span>
                  </div>
                  <div>
                    <span className="text-[#735e46] font-mono block">STATION PATH</span>
                    {order.origin} &rarr; {order.destination}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                  <div className="flex-1">
                    <label className="block text-[11px] font-bold text-[#4d3a24] uppercase tracking-wider mb-1 font-mono">
                      PILIH ARMADA ERA 1900-AN:
                    </label>
                    <select
                      value={selectedVehicle[order.id] || ''}
                      onChange={(e) => {
                        const vId = e.target.value;
                        setSelectedVehicle({ ...selectedVehicle, [order.id]: vId });
                      }}
                      className="w-full px-3 py-1.5 bg-white border border-[#c5b597] rounded text-xs text-[#241c14] focus:ring-2 focus:ring-[#853c12] font-serif shadow-inner"
                    >
                      <option value="">-- Pilih Armada Kendaraan --</option>
                      {eligibleVehicles.length === 0 ? (
                        <option value="" disabled>
                          -- Tidak ada armada tersedia/mencukupi ({order.weightKg} kg) --
                        </option>
                      ) : (
                        eligibleVehicles.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} · {v.type} (Kapasitas: {v.capacityKg} kg, Biaya: Rp {v.costPerKm}/km)
                          </option>
                        ))
                      )}
                    </select>
                    {eligibleVehicles.length === 0 && (
                      <span className="text-[10px] text-[#8c1d18] font-mono block mt-1">
                        ⚠️ Tidak ada armada tersedia dengan kapasitas &ge; {order.weightKg} kg.
                      </span>
                    )}
                  </div>

                  <div className="w-full sm:w-48">
                    <label className="block text-[11px] font-bold text-[#4d3a24] uppercase tracking-wider mb-1 font-mono">
                      TARIF EKSPEDISI (RP):
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={customPrice[order.id] || ''}
                      onKeyDown={(e) => {
                        if (['-', '+', '.', 'e', 'E'].includes(e.key)) {
                          e.preventDefault();
                        }
                      }}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '') {
                          setCustomPrice({ ...customPrice, [order.id]: '' });
                          return;
                        }
                        if (/^\d+$/.test(val)) {
                          const num = parseInt(val, 10);
                          if (num > 0) {
                            setCustomPrice({ ...customPrice, [order.id]: String(num) });
                          }
                        }
                      }}
                      placeholder="e.g. 50000"
                      className="w-full px-3 py-1.5 bg-white border border-[#c5b597] rounded text-xs text-[#241c14] focus:ring-2 focus:ring-[#853c12] font-serif shadow-inner"
                    />
                  </div>

                  <div className="sm:self-end">
                    <button
                      onClick={() => handleManagerVehicleAcc(order.id)}
                      className="w-full sm:w-auto px-4 py-2 bg-gradient-to-b from-[#873e16] to-[#59260a] text-[#fff0cf] text-xs font-heading font-bold uppercase tracking-wider rounded border border-[#caa455] shadow flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <CheckCircle className="w-4 h-4 text-[#ffd885]" />
                      ACC Kendaraan & Tarif
                    </button>
                  </div>
                </div>
              </div>
              );
            })
          )}
        </div>
      </div>

      {/* Daily End-of-Day Ledger Modal */}
      {showDailyLedger && (
        <div className="fixed inset-0 bg-[#0e1612]/75 backdrop-blur-2xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div
            className="bg-[#fdfbf6] border-4 border-[#3d2c1c] rounded-lg max-w-4xl w-full p-6 sm:p-8 shadow-2xl space-y-6 my-8"
            style={{
              backgroundImage: `url('/parchment-paper.png')`,
              backgroundSize: 'cover'
            }}
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b-2 border-[#caa455] pb-4">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#853c12] block">
                  STAAT DER VRACHT & ONTVANGSTEN · BATAVIA CENTRAL STATION
                </span>
                <h2 className="text-2xl font-heading font-bold text-[#1c140d] tracking-wide uppercase mt-1">
                  WARTA BESAR TUTUP BUKU HARIAN EKSPEDISI
                </h2>
                <p className="text-xs text-[#735e46] font-mono mt-0.5">
                  Tanggal Pembukuan: {new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })} · Kode Ledger: WNW-LEDGER-{new Date().getFullYear()}
                </p>
              </div>
              <button
                onClick={() => setShowDailyLedger(false)}
                className="p-1.5 text-stone-500 hover:text-stone-900 rounded-md hover:bg-black/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Financial & Tonnage Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
              <div className="p-3 bg-white/80 rounded border border-[#dfd4bf]">
                <span className="text-[11px] font-mono text-[#735e46] uppercase block">Total Omset Selesai</span>
                <strong className="text-lg font-heading text-[#784315] block mt-0.5">
                  {formatCurrency(totalCompletedRevenue)}
                </strong>
              </div>
              <div className="p-3 bg-white/80 rounded border border-[#dfd4bf]">
                <span className="text-[11px] font-mono text-[#735e46] uppercase block">Total Tonase Terkirim</span>
                <strong className="text-lg font-heading text-[#136336] block mt-0.5">
                  {totalCompletedWeight} kg
                </strong>
              </div>
              <div className="p-3 bg-white/80 rounded border border-[#dfd4bf]">
                <span className="text-[11px] font-mono text-[#735e46] uppercase block">Ekspedisi Tutup Buku</span>
                <strong className="text-lg font-heading text-[#1b5087] block mt-0.5">
                  {completedOrders.length} Pesanan
                </strong>
              </div>
            </div>

            {/* Ledger Manifest Table */}
            <div className="border border-[#dfd4bf] rounded overflow-hidden">
              <div className="bg-[#ebdcc4] px-4 py-2 text-xs font-heading font-bold text-[#3a2211] uppercase tracking-wider flex justify-between">
                <span>Daftar Manifes Selesai Hari Ini</span>
                <span>{completedOrders.length} Transaksi Tercatat</span>
              </div>
              <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-left text-xs font-serif">
                  <thead className="bg-[#f7f2e7] border-b border-[#dfd4bf] font-mono text-[11px] text-[#735e46]">
                    <tr>
                      <th className="p-2.5">No. Resi</th>
                      <th className="p-2.5">Merchant</th>
                      <th className="p-2.5">Kargo & Rute</th>
                      <th className="p-2.5">Armada</th>
                      <th className="p-2.5 text-right">Tarif Kasir</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5dcce]">
                    {completedOrders.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="p-6 text-center text-[#735e46] italic font-serif">
                          Belum ada manifes kargo yang ditutup buku hari ini.
                        </td>
                      </tr>
                    ) : (
                      completedOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-white/60">
                          <td className="p-2.5 font-mono font-bold text-[#784315]">{o.receiptNumber}</td>
                          <td className="p-2.5">{o.client?.username}</td>
                          <td className="p-2.5">
                            <div>{o.itemName} ({o.weightKg} kg)</div>
                            <div className="text-[10px] text-[#735e46] font-mono">{o.origin} &rarr; {o.destination}</div>
                          </td>
                          <td className="p-2.5 font-mono text-[11px]">{o.vehicle?.name || '-'}</td>
                          <td className="p-2.5 text-right font-mono font-bold text-[#136336]">
                            {formatCurrency(o.price)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Official Station Signatures */}
            <div className="grid grid-cols-2 gap-8 pt-4 border-t border-[#dfd4bf] text-xs font-mono text-center">
              <div>
                <span className="text-stone-500 block mb-12">Disiapkan oleh Operator Stasiun,</span>
                <div className="border-t border-stone-400 pt-1 font-bold">[ Kasir & Logistik ]</div>
              </div>
              <div>
                <span className="text-stone-500 block mb-12">Disahkan oleh Manajer Operasional,</span>
                <div className="border-t border-stone-400 pt-1 font-bold text-[#853c12]">[ Cap Stempel Resmi Manajer ]</div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4 border-t border-[#dfd4bf]">
              <button
                type="button"
                onClick={() => setShowDailyLedger(false)}
                className="px-4 py-2 text-xs font-semibold text-[#4d3a24] bg-[#ebdcc4] hover:bg-[#decbb1] rounded border border-[#caa455] cursor-pointer"
              >
                Tutup Warta
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2 text-xs font-heading font-bold uppercase tracking-wider bg-gradient-to-b from-[#873e16] to-[#59260a] text-[#fff0cf] rounded border border-[#caa455] shadow flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-[#ffd885]" />
                <span>Cetak Warta Tutup Buku</span>
              </button>
            </div>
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
