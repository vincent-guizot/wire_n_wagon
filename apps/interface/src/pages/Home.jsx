import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../app/context/AuthContext';
import orderService from '../api/services/orderService';
import vehicleService from '../api/services/vehicleService';
import StatusBadge, { ProgressStepper } from '../components/StatusBadge';
import WaybillModal from '../components/WaybillModal';
import { formatCurrency, formatDate } from '../helpers/formatters';
import {
  Search,
  Package,
  Truck,
  ShieldCheck,
  CheckCircle,
  Clock,
  ArrowRight,
  MapPin,
  RotateCcw,
  FileText,
  Compass,
  Coins,
  Users,
  Award,
  Navigation,
  Anchor,
  AlertCircle,
  Printer
} from 'lucide-react';

export default function Home() {
  const { user } = useAuth();

  // Public tracker state
  const [receiptNumber, setReceiptNumber] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [viewingWaybill, setViewingWaybill] = useState(null);

  // Live database vehicles from Vehicles table
  const [dbVehicles, setDbVehicles] = useState([]);

  useEffect(() => {
    vehicleService
      .getVehicles()
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setDbVehicles(res.data);
        }
      })
      .catch(() => {});
  }, []);

  const getVehicleIcon = (v) => {
    const lower = (v.name || '').toLowerCase();
    if (lower.includes('bicycle') || lower.includes('sepeda')) return Navigation;
    if (lower.includes('horse') || lower.includes('kuda') || lower.includes('cart')) return Truck;
    if (lower.includes('wagon') || lower.includes('truk')) return Package;
    if (lower.includes('locomotive') || lower.includes('kereta')) return Award;
    if (lower.includes('boat') || lower.includes('kapal')) return Anchor;
    return Truck;
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!receiptNumber.trim()) {
      setError('Masukkan nomor resi telegraf terlebih dahulu.');
      return;
    }

    setLoading(true);
    setError('');
    setTrackedOrder(null);

    try {
      const res = await orderService.trackOrderByReceipt(receiptNumber.trim());
      setTrackedOrder(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Nomor resi manifest tidak ditemukan di arsip stasiun.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickSearch = (code) => {
    setReceiptNumber(code);
    setError('');
  };

  const fleets = [
    {
      name: 'Bicycle Messenger (Sepeda Onthel)',
      type: 'In-City',
      capacity: '15 kg',
      cost: 'Rp 5 / km',
      icon: Navigation,
      desc: 'Kurir sepeda kota tangkas untuk surat kawat berharga, dokumen manifest, dan sampel komoditas.'
    },
    {
      name: 'Horse-Drawn Cart (Gerobak Kuda)',
      type: 'In-City',
      capacity: '300 kg',
      cost: 'Rp 20 / km',
      icon: Truck,
      desc: 'Armada distrik perkotaan penarik bal kain, peti kayu, dan pasokan bahan pokok stasiun.'
    },
    {
      name: 'Steam Wagon (Truk Uap)',
      type: 'Sub-urban / Short Inter-City',
      capacity: '2.000 kg',
      cost: 'Rp 50 / km',
      icon: Package,
      desc: 'Mesin pembakar batu bara bertenaga uap untuk pengangkutan logistik mesin dan bijih tambang.'
    },
    {
      name: 'Steam Locomotive (Lokomotif Uap)',
      type: 'Inter-City',
      capacity: '50.000 kg',
      cost: 'Rp 150 / km',
      icon: Award,
      desc: 'Raksasa rel baja penghubung stasiun kota lintas teritori dengan gerbong muatan masif.'
    },
    {
      name: 'Steamboat (Kapal Uap Sungai)',
      type: 'River / Coastal',
      capacity: '20.000 kg',
      cost: 'Rp 100 / km',
      icon: Anchor,
      desc: 'Kapal roda lambung uap pengangkut rempah-rempah melintasi muara dan urat nadi sungai pedalaman.'
    }
  ];

  const steps = [
    { num: '01', title: 'Pemesanan Kawat', actor: 'Client (Saudagar)', desc: 'Pengirim mendaftarkan komoditas & stasiun tujuan via transmisi form kargo.' },
    { num: '02', title: 'Verifikasi Loket', actor: 'Admin (Kasir)', desc: 'Kasir memeriksa pembayaran faktur kargo di loket perbendaharaan.' },
    { num: '03', title: 'Alokasi Armada', actor: 'Manager (Kepala Stasiun)', desc: 'Memilih armada era 1900-an yang layak dan menetapkan tarif per kilometer.' },
    { num: '04', title: 'Penugasan Lapangan', actor: 'Supervisor (Inspektur)', desc: 'Inspektur menugaskan kurir stasiun yang siap jalan untuk ekspedisi.' },
    { num: '05', title: 'Otorisasi Ganda (Dual-ACC)', actor: 'Kurir & Klien', desc: 'Kurir dan Klien wajib sama-sama mengirimkan bukti serah-terima fisik.' },
    { num: '06', title: 'Audit Berdampingan', actor: 'Supervisor (Inspektur)', desc: 'Inspektur memeriksa foto bukti kedua pihak side-by-side & ACC lapangan.' },
    { num: '07', title: 'Tutup Buku Kas', actor: 'Manager (Kepala Stasiun)', desc: 'Finalisasi ekspedisi dan pembukuan keuntungan resmi ke kas stasiun.' }
  ];

  return (
    <div className="font-serif">
      {/* Hero Section */}
      <section
        className="relative py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-cover bg-center text-white"
        style={{
          backgroundImage: `linear-gradient(rgba(10, 24, 18, 0.85), rgba(6, 15, 11, 0.92)), url('/background.png')`
        }}
      >
        <div className="max-w-5xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#382613]/90 border border-[#b58c42] text-[#ecd89f] text-xs font-mono tracking-widest uppercase shadow-md">
            <Compass className="w-4 h-4 text-[#ecd89f] animate-spin-slow" />
            <span>EST. 1900 · KANTOR PERBENDAHARAAN & EKSPEDISI RESMI</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold text-[#fceec9] tracking-wider uppercase drop-shadow-md">
            WIRE & WAGON
          </h1>

          <p className="text-sm sm:text-lg text-[#ddd2be] max-w-3xl mx-auto leading-relaxed font-serif">
            Sistem manajemen ekspedisi kargo abad ke-20 bertenaga lokomotif uap dan transmisi kawat telegraf.
            Pemberhentian terpercaya saudagar untuk pengiriman komoditas dengan sistem otorisasi ganda (*Dual-ACC*).
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <a
              href="#waybill-tracker"
              className="px-6 py-3 bg-gradient-to-b from-[#873e16] to-[#59260a] text-[#fff0cf] text-xs sm:text-sm font-heading font-bold uppercase tracking-wider rounded border border-[#caa455] shadow-lg hover:brightness-110 transition flex items-center gap-2 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              Lacak Resi Kargo
            </a>

            {user ? (
              <Link
                to={`/dashboard/${user.role}`}
                className="px-6 py-3 bg-[#133d2c] hover:bg-[#1b523c] text-[#e8dbb5] text-xs sm:text-sm font-heading font-bold uppercase tracking-wider rounded border border-[#7ba987] shadow-lg transition flex items-center gap-2"
              >
                <FileText className="w-4 h-4 text-[#a7f3d0]" />
                Buka Manifest Deck ({user.username})
              </Link>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="px-5 py-3 bg-white/10 hover:bg-white/20 text-[#ecd89f] text-xs sm:text-sm font-heading font-bold uppercase tracking-wider rounded border border-[#b58c42] backdrop-blur-xs transition"
                >
                  Masuk Stasiun
                </Link>
                <Link
                  to="/register"
                  className="px-5 py-3 bg-[#7a4816] hover:bg-[#94571b] text-[#ffe8b3] text-xs sm:text-sm font-heading font-bold uppercase tracking-wider rounded border border-[#b57a2b] shadow transition"
                >
                  Daftar Saudagar
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Public Waybill Tracker Section */}
      <section id="waybill-tracker" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        <div
          className="bg-[#fdfbf7] border-2 border-[#caa455] rounded-xl shadow-2xl p-6 sm:p-8"
          style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#dfd4bf] pb-4 mb-6 gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-[#784315]" />
                <h2 className="text-xl sm:text-2xl font-heading font-bold text-[#1a140d] tracking-wide uppercase">
                  PELACAK MANIFEST RESI TELEGRAF
                </h2>
              </div>
              <p className="text-xs font-mono text-[#66533c] mt-1">
                Lacak status kargo langsung dari jaringan stasiun tanpa perlu masuk akun
              </p>
            </div>
            <div className="text-[11px] font-mono font-bold text-[#784315] bg-[#ebdcc2] px-3 py-1 rounded border border-[#caa455] self-start sm:self-auto">
              FORMAT: WW-1900-XXXX
            </div>
          </div>

          <form onSubmit={handleTrack} className="space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch gap-3">
              <div className="relative flex-1">
                <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#85735c]" />
                <input
                  type="text"
                  value={receiptNumber}
                  onChange={(e) => setReceiptNumber(e.target.value.toUpperCase())}
                  placeholder="Masukkan nomor resi, contoh: WW-1900-0001"
                  className="w-full pl-11 pr-4 py-3 bg-white border-2 border-[#c5b597] rounded-lg text-sm font-mono text-[#241c14] focus:ring-2 focus:ring-[#853c12] focus:border-[#853c12] shadow-inner font-bold uppercase tracking-wider"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-gradient-to-b from-[#873e16] to-[#59260a] text-[#fff0cf] text-xs sm:text-sm font-heading font-bold uppercase tracking-wider rounded-lg border border-[#caa455] shadow hover:brightness-110 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RotateCcw className="w-4 h-4 animate-spin" />
                    <span>Mentransmisi...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 text-[#ffd885]" />
                    <span>Lacak Kargo</span>
                  </>
                )}
              </button>
            </div>

            {error && (
              <div className="p-3 bg-[#fdf2f2] border-l-4 border-[#8c1d18] text-[#8c1d18] text-xs rounded flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </form>

          {/* Tracked Order Result Card */}
          {trackedOrder && (
            <div className="mt-8 pt-6 border-t-2 border-[#dfd4bf] space-y-6">
              <div className="bg-white/95 p-5 sm:p-6 rounded-lg border-2 border-[#caa455] shadow-md space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5dcce] pb-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-[#735e46] block font-bold">
                      NOMOR RESI MANIFEST RESMI
                    </span>
                    <span className="font-mono font-bold text-xl text-[#784315]">
                      {trackedOrder.receipt_number}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={trackedOrder.status} />
                    <button
                      type="button"
                      onClick={() => setViewingWaybill(trackedOrder)}
                      className="px-3 py-1.5 bg-[#873e16] hover:bg-[#a14918] text-[#fff0cf] text-xs font-heading font-bold uppercase tracking-wider rounded border border-[#caa455] shadow-xs flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Cetak Surat Jalan</span>
                    </button>
                  </div>
                </div>

                {/* Progress Stepper */}
                <div className="pt-2">
                  <span className="text-[11px] font-mono font-bold text-[#4d3a24] uppercase tracking-wider block mb-1">
                    PROGRESS OPERASIONAL EKSPEDISI:
                  </span>
                  <ProgressStepper currentStatus={trackedOrder.status} />
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-[#f7f2e7] p-4 rounded border border-[#dfd4bf]">
                  <div>
                    <span className="text-[#735e46] font-mono block text-[10px] uppercase">KOMODITAS & BOBOT</span>
                    <strong className="text-sm text-stone-900">{trackedOrder.item_name}</strong>
                    <div className="text-stone-700 font-mono mt-0.5">{trackedOrder.weight_kg} kg</div>
                  </div>
                  <div>
                    <span className="text-[#735e46] font-mono block text-[10px] uppercase">RUTE STASIUN</span>
                    <strong className="text-xs text-stone-900 block">{trackedOrder.origin} &rarr; {trackedOrder.destination}</strong>
                    <span className="text-[10px] font-mono uppercase text-[#784315] font-semibold">
                      Teritori: {trackedOrder.route_type?.replace('_', ' ')}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#735e46] font-mono block text-[10px] uppercase">ARMADA EKSPEDISI</span>
                    {trackedOrder.vehicle ? (
                      <div>
                        <strong className="text-xs text-[#136336]">{trackedOrder.vehicle.name}</strong>
                        <div className="text-[10px] text-stone-600 font-mono">
                          Kapasitas Max: {trackedOrder.vehicle.capacity_kg} kg
                        </div>
                      </div>
                    ) : (
                      <span className="text-stone-500 italic">Menunggu penetapan Kepala Stasiun</span>
                    )}
                  </div>
                </div>

                {/* Dual-ACC Verification Snapshot */}
                <div className="bg-white p-4 rounded border border-[#dfd4bf] space-y-2">
                  <span className="text-[11px] font-mono font-bold text-[#4d3a24] uppercase tracking-wider block">
                    STATUS OTORISASI GANDA (DUAL-ACC):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className={`p-2.5 rounded border flex items-center justify-between ${
                      trackedOrder.is_courier_acc ? 'bg-[#eef9f2] border-[#a7f3d0] text-[#136336]' : 'bg-stone-50 border-stone-200 text-stone-500'
                    }`}>
                      <div className="flex items-center gap-2">
                        <CheckCircle className={`w-4 h-4 ${trackedOrder.is_courier_acc ? 'text-[#16a34a]' : 'text-stone-300'}`} />
                        <span>ACC Serah Terima Kurir</span>
                      </div>
                      <span className="font-mono font-bold text-[11px]">
                        {trackedOrder.is_courier_acc ? 'SUDAH ACC' : 'MENUNGGU'}
                      </span>
                    </div>

                    <div className={`p-2.5 rounded border flex items-center justify-between ${
                      trackedOrder.is_client_acc ? 'bg-[#eef9f2] border-[#a7f3d0] text-[#136336]' : 'bg-stone-50 border-stone-200 text-stone-500'
                    }`}>
                      <div className="flex items-center gap-2">
                        <CheckCircle className={`w-4 h-4 ${trackedOrder.is_client_acc ? 'text-[#16a34a]' : 'text-stone-300'}`} />
                        <span>ACC Penerimaan Saudagar (Klien)</span>
                      </div>
                      <span className="font-mono font-bold text-[11px]">
                        {trackedOrder.is_client_acc ? 'SUDAH ACC' : 'MENUNGGU'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Complaint / Issue note if any */}
                {trackedOrder.issue_notes && (
                  <div className="p-3 bg-[#fff9ed] border border-[#f5cc7f] rounded text-xs text-[#8a5b12] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span><strong>Catatan Koreksi / Kendala Stasiun:</strong> {trackedOrder.issue_notes}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Fleet Showcase Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <span className="text-xs font-mono font-bold text-[#853c12] uppercase tracking-widest block">
            ARMADA EKSPEDISI REVOLUSI INDUSTRI
          </span>
          <h2 className="text-3xl sm:text-4xl font-heading font-bold text-[#1a140d] tracking-wide uppercase mt-1">
            LIMA ARMADA UAP & DARAT ERA 1900-AN
          </h2>
          <div className="flex items-center justify-center gap-3 my-3">
            <div className="h-[1px] w-16 bg-[#caa455]"></div>
            <span className="text-[#caa455] text-xs">❖</span>
            <div className="h-[1px] w-16 bg-[#caa455]"></div>
          </div>
          <p className="text-xs sm:text-sm text-[#66533c] max-w-2xl mx-auto">
            Dikelola dengan pemeliharaan teratur dan kapasitas angkut yang terkalibrasi secara presisi.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(dbVehicles.length > 0 ? dbVehicles : fleets).map((fleet, index) => {
            const IconComp = fleet.icon || getVehicleIcon(fleet);
            const capacityDisplay = fleet.capacity_kg ? `${fleet.capacity_kg.toLocaleString('id-ID')} kg` : fleet.capacity;
            const costDisplay = fleet.cost_per_km !== undefined ? `Rp ${fleet.cost_per_km} / km` : fleet.cost;
            const descDisplay = fleet.desc || `Armada stasiun berdaya muat ${capacityDisplay} untuk trayek ${fleet.type}.`;

            return (
              <div
                key={fleet.id || index}
                className="bg-[#fdfbf7] border-2 border-[#cfc1a5] p-6 rounded-lg shadow-sm hover:shadow-md transition flex flex-col justify-between"
                style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded bg-[#0e221b] border border-[#caa455] text-[#ecd89f] flex items-center justify-center shadow">
                      <IconComp className="w-6 h-6" />
                    </div>
                    {fleet.is_available !== undefined && (
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                        fleet.is_available
                          ? 'bg-[#e6f8ee] text-[#136336] border-[#86efac]'
                          : 'bg-[#fee2e2] text-[#991b1b] border-[#fca5a5]'
                      }`}>
                        {fleet.is_available ? '✓ Siap Operasi' : '🔧 Dalam Bengkel'}
                      </span>
                    )}
                  </div>
                  <h3 className="font-heading font-bold text-base text-[#1a140d] mb-1">
                    {fleet.name}
                  </h3>
                  <div className="text-[11px] font-mono text-[#784315] uppercase font-bold tracking-wider mb-3">
                    Teritori: {fleet.type}
                  </div>
                  <p className="text-xs text-[#52412e] leading-relaxed mb-4">
                    {descDisplay}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#dfd4bf] flex items-center justify-between text-xs font-mono">
                  <div>
                    <span className="text-[#735e46] block text-[10px]">KAPASITAS:</span>
                    <strong className="text-[#136336]">{capacityDisplay}</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-[#735e46] block text-[10px]">BIAYA DASAR:</span>
                    <strong className="text-[#784315]">{costDisplay}</strong>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* The 7 Steps Operational Journey */}
      <section className="bg-[#0e221b] text-white py-16 px-4 sm:px-6 lg:px-8 border-t-2 border-b-2 border-[#caa455]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-mono font-bold text-[#ecd89f] uppercase tracking-widest block">
              STATE MACHINE DETERMINISTIK
            </span>
            <h2 className="text-3xl sm:text-4xl font-heading font-bold text-[#fff0c9] tracking-wide uppercase mt-1">
              ALUR OPERASIONAL EKSPEDISI ("THE ACC JOURNEY")
            </h2>
            <div className="flex items-center justify-center gap-3 my-3">
              <div className="h-[1px] w-16 bg-[#caa455]"></div>
              <span className="text-[#caa455] text-xs">❖</span>
              <div className="h-[1px] w-16 bg-[#caa455]"></div>
            </div>
            <p className="text-xs sm:text-sm text-[#b8ab94] max-w-2xl mx-auto">
              Tujuh tahapan ketat memastikan setiap komoditas sampai dengan aman dan tercatat di buku kas stasiun.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {steps.map((st, i) => (
              <div
                key={i}
                className="bg-[#142f26] border border-[#8f753e] p-4 rounded-lg shadow space-y-2 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-[#caa455] font-mono font-bold text-xs mb-1">
                    <span>TAHAP {st.num}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[#382613] text-[#ecd89f] border border-[#a17638]">
                      {st.actor}
                    </span>
                  </div>
                  <h4 className="font-heading font-bold text-sm text-[#ecd89f]">
                    {st.title}
                  </h4>
                  <p className="text-xs text-[#c9bfa8] mt-1 leading-relaxed">
                    {st.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Access Roster Deck */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-[#fdfbf6] border-2 border-[#caa455] p-8 rounded-xl shadow-md text-center space-y-6" style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}>
          <h3 className="text-2xl sm:text-3xl font-heading font-bold text-[#1a140d] tracking-wide uppercase">
            SIAP MEMULAI EKSPEDISI ATAU BERTUGAS DI STASIUN?
          </h3>
          <p className="text-xs sm:text-sm text-[#66533c] max-w-2xl mx-auto">
            Gunakan tombol Quick-Station Access di gerbang masuk untuk berpindah antara 6 peran operasional (Client, Courier, Admin, Supervisor, Manager, Owner).
          </p>

          <div className="flex items-center justify-center gap-4 pt-2">
            <Link
              to="/login"
              className="px-6 py-3 bg-gradient-to-b from-[#873e16] to-[#59260a] text-[#fff0cf] text-xs sm:text-sm font-heading font-bold uppercase tracking-wider rounded-lg border border-[#caa455] shadow-lg hover:brightness-110 transition flex items-center gap-2"
            >
              <span>Buka Gerbang Masuk Stasiun</span>
              <ArrowRight className="w-4 h-4 text-[#ffd885]" />
            </Link>
          </div>
        </div>
      </section>

      {/* Waybill Printout Modal */}
      {viewingWaybill && (
        <WaybillModal order={viewingWaybill} onClose={() => setViewingWaybill(null)} />
      )}
    </div>
  );
}
