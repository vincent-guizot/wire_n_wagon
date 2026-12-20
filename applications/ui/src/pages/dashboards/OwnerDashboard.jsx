import React, { useState, useEffect } from 'react';
import accService from '../../services/acc.service.js';
import vehicleService from '../../services/vehicle.service.js';
import userService from '../../services/user.service.js';
import orderService from '../../services/order.service.js';
import { formatCurrency, formatDate } from '../../helpers/formatters';
import {
  Users,
  Truck,
  DollarSign,
  PlusCircle,
  Trash2,
  RotateCcw,
  Crown,
  TrendingUp,
  Wrench,
  Clock,
  ShieldCheck,
  CheckCircle
} from 'lucide-react';

export default function OwnerDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Active Tab: 'overview' | 'pnl' | 'maintenance' | 'audit'
  const [activeTab, setActiveTab] = useState('overview');

  // Add vehicle form state
  const [newVehicleName, setNewVehicleName] = useState('');
  const [newVehicleType, setNewVehicleType] = useState('In-City');
  const [newVehicleCapacity, setNewVehicleCapacity] = useState('');
  const [newVehicleCost, setNewVehicleCost] = useState('');

  // Add staff form state
  const [newStaffUsername, setNewStaffUsername] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('123');
  const [newStaffRole, setNewStaffRole] = useState('courier');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [analyticsRes, vehiclesRes, usersRes, ordersRes] = await Promise.all([
        accService.getAnalytics(),
        vehicleService.getVehicles(),
        userService.getUsers(),
        orderService.getOrders()
      ]);
      setAnalytics(analyticsRes.data);
      setVehicles(vehiclesRes.data);
      setUsers(usersRes.data);
      setOrders(ordersRes.data);
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Failed to fetch proprietor ledger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await vehicleService.createVehicle({
        name: newVehicleName,
        type: newVehicleType,
        capacityKg: parseInt(newVehicleCapacity, 10),
        costPerKm: parseInt(newVehicleCost, 10)
      });
      setSuccess('New armada vehicle commissioned to fleet!');
      setNewVehicleName('');
      setNewVehicleCapacity('');
      setNewVehicleCost('');
      fetchData();
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Failed to add vehicle');
    }
  };

  const handleToggleVehicleAvailability = async (vehicle) => {
    setError('');
    setSuccess('');
    try {
      await vehicleService.updateVehicle(vehicle.id, {
        isAvailable: !vehicle.isAvailable
      });
      setSuccess(`Vehicle ${vehicle.name} status updated.`);
      fetchData();
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Failed to update vehicle');
    }
  };

  const handleDeleteVehicle = async (vehicleId) => {
    if (!window.confirm('Decommission and remove this vehicle from fleet?')) return;
    setError('');
    setSuccess('');
    try {
      await vehicleService.deleteVehicle(vehicleId);
      setSuccess('Vehicle removed from fleet registry.');
      fetchData();
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Failed to delete vehicle');
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await userService.createStaff({
        username: newStaffUsername,
        email: newStaffEmail,
        password: newStaffPassword,
        role: newStaffRole
      });
      setSuccess(`Staff account [${newStaffRole}] created successfully.`);
      setNewStaffUsername('');
      setNewStaffEmail('');
      setNewStaffPassword('123');
      fetchData();
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Failed to create staff');
    }
  };

  const handleDeleteUser = async (userId, username) => {
    if (!window.confirm(`Revoke personnel credentials and delete user ${username}?`)) return;
    setError('');
    setSuccess('');
    try {
      await userService.deleteUser(userId);
      setSuccess(`User ${username} deleted.`);
      fetchData();
    } catch (err) {
      setError((err.response?.data?.message || err.message) || 'Failed to delete user');
    }
  };

  // P&L and Fleet Maintenance Calculations directly consumed from Orders & Vehicles tables
  const completedOrders = orders.filter((o) => o.status === 'Completed');
  const fleetOperatingCostFromDB = completedOrders.reduce((sum, o) => {
    const costPerKm = o.vehicle?.costPerKm || 30;
    const estDistance = o.routeType === 'inter_city' ? 120 : 50;
    return sum + (costPerKm * estDistance);
  }, 0);

  const totalRevenue = analytics?.totalRevenue || completedOrders.reduce((sum, o) => sum + (o.price || 0), 0);
  const fuelExpense = fleetOperatingCostFromDB > 0 ? fleetOperatingCostFromDB : Math.round(totalRevenue * 0.35);
  const payrollExpense = Math.round(totalRevenue * 0.25);
  const depotExpense = Math.round(totalRevenue * 0.10);
  const totalExpenses = fuelExpense + payrollExpense + depotExpense;
  const netProfit = totalRevenue - totalExpenses;
  const profitMarginPercent = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 30;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 font-serif">
      {/* Page Title */}
      <div className="text-center mb-8">
        <h1 className="text-3xl sm:text-4xl font-heading font-bold text-[#1a140d] tracking-wide uppercase drop-shadow-2xs">
          PROPRIETOR EXECUTIVE LEDGER & FLEET
        </h1>
        <div className="flex items-center justify-center gap-3 my-2">
          <div className="h-[1px] w-16 bg-[#caa455]"></div>
          <span className="text-[#caa455] text-xs">❖</span>
          <div className="h-[1px] w-16 bg-[#caa455]"></div>
        </div>
        <p className="text-xs font-mono font-semibold text-[#66533c] uppercase tracking-widest">
          TREASURY REVENUE &nbsp;·&nbsp; FLEET COMMISSIONING &nbsp;·&nbsp; PERSONNEL ROSTER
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

      {/* Proprietor Navigation Tabs */}
      <div className="flex flex-wrap border-b-2 border-[#caa455] mb-6 gap-y-2">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2.5 font-heading text-xs font-bold uppercase tracking-wider transition cursor-pointer border-t-2 border-x-2 rounded-t-md ${
            activeTab === 'overview'
              ? 'bg-[#0e271f] text-[#ecd89f] border-[#caa455]'
              : 'bg-white/60 text-[#735e46] border-transparent hover:bg-white'
          }`}
        >
          Proprietor Overview ({vehicles.length} Armada · {users.length} Personel)
        </button>
        <button
          onClick={() => setActiveTab('pnl')}
          className={`px-4 py-2.5 font-heading text-xs font-bold uppercase tracking-wider transition cursor-pointer border-t-2 border-x-2 rounded-t-md ml-2 ${
            activeTab === 'pnl'
              ? 'bg-[#0e271f] text-[#ecd89f] border-[#caa455]'
              : 'bg-white/60 text-[#735e46] border-transparent hover:bg-white'
          }`}
        >
          Laba / Rugi (P&L Ledger)
        </button>
        <button
          onClick={() => setActiveTab('maintenance')}
          className={`px-4 py-2.5 font-heading text-xs font-bold uppercase tracking-wider transition cursor-pointer border-t-2 border-x-2 rounded-t-md ml-2 ${
            activeTab === 'maintenance'
              ? 'bg-[#0e271f] text-[#ecd89f] border-[#caa455]'
              : 'bg-white/60 text-[#735e46] border-transparent hover:bg-white'
          }`}
        >
          Depo Bengkel & Servis ({vehicles.filter((v) => !v.isAvailable).length} di Bengkel)
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`px-4 py-2.5 font-heading text-xs font-bold uppercase tracking-wider transition cursor-pointer border-t-2 border-x-2 rounded-t-md ml-2 ${
            activeTab === 'audit'
              ? 'bg-[#0e271f] text-[#ecd89f] border-[#caa455]'
              : 'bg-white/60 text-[#735e46] border-transparent hover:bg-white'
          }`}
        >
          Audit Trail Operasional ({orders.length} Manifes)
        </button>
      </div>

      {activeTab === 'overview' && (
        <>
          {/* Financials Overview */}
      {analytics && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          <div className="bg-[#4d240d] text-[#fff0cf] p-6 rounded-lg shadow-md border-2 border-[#b57a2b]">
            <span className="text-xs font-mono text-[#ecd89f] uppercase tracking-widest block font-bold">
              TREASURY BALANCE (REVENUE)
            </span>
            <div className="text-3xl font-heading font-bold text-[#fff3db] mt-2">
              {formatCurrency(analytics.totalRevenue)}
            </div>
            <p className="text-xs text-[#e0cfb8] mt-1 italic">
              Cumulative freight tariffs collected from completed deliveries
            </p>
          </div>

          <div className="bg-[#fdfbf6] border-2 border-[#cfc1a5] p-6 rounded-lg shadow-sm" style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}>
            <span className="text-xs font-mono text-[#735e46] uppercase tracking-widest block font-bold">
              COMPLETED EXPEDITIONS
            </span>
            <div className="text-3xl font-heading font-bold text-[#136336] mt-2">
              {analytics.totalCompleted}
            </div>
            <p className="text-xs text-[#735e46] mt-1 italic">
              Total successful voyages across all territories
            </p>
          </div>

          <div className="bg-[#fdfbf6] border-2 border-[#cfc1a5] p-6 rounded-lg shadow-sm" style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}>
            <span className="text-xs font-mono text-[#735e46] uppercase tracking-widest block font-bold">
              OPERATING FLEET
            </span>
            <div className="text-3xl font-heading font-bold text-[#1c140d] mt-2">
              {vehicles.length} Units
            </div>
            <p className="text-xs text-[#735e46] mt-1 italic">
              Active operating locomotives, wagons, carts & boats
            </p>
          </div>
        </div>
      )}

      {/* Grid: Armada Management & Personnel Credentials */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Armada Fleet Registry */}
        <div className="rounded-lg shadow-md overflow-hidden">
          <div className="bg-[#0e271f] text-[#ecd89f] border-2 border-[#caa455] p-3 sm:p-3.5 flex items-center justify-between rounded-t-lg shadow-sm">
            <div className="flex items-center gap-2.5">
              <Truck className="w-5 h-5 text-[#ecd89f]" />
              <h2 className="font-heading font-bold text-sm sm:text-base tracking-wider uppercase text-[#fff0c9]">
                ARMADA FLEET MANAGEMENT ({vehicles.length})
              </h2>
            </div>
            <button
              onClick={fetchData}
              className="text-xs font-mono font-bold text-[#ecd89f] hover:text-white flex items-center gap-1 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>

          <div
            className="border-x-2 border-b-2 border-[#cfc1a5] bg-[#fbf9f4] p-5 sm:p-6 rounded-b-lg space-y-4"
            style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}
          >
            {/* Add Vehicle Form */}
            <form onSubmit={handleAddVehicle} className="bg-white/95 p-4 rounded-md border border-[#dfd4bf] space-y-3">
              <div className="font-heading font-bold text-xs uppercase tracking-wider text-[#3d2d1b]">
                Commission New Armada Unit
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={newVehicleName}
                  onChange={(e) => setNewVehicleName(e.target.value)}
                  placeholder="Unit Name (e.g. Iron Duke 02)"
                  className="px-3 py-1.5 bg-white border border-[#c5b597] rounded text-xs text-[#241c14] focus:ring-2 focus:ring-[#853c12] font-serif shadow-inner"
                />
                <select
                  value={newVehicleType}
                  onChange={(e) => setNewVehicleType(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-[#c5b597] rounded text-xs text-[#241c14] focus:ring-2 focus:ring-[#853c12] font-serif shadow-inner"
                >
                  <option value="In-City">In-City (Urban)</option>
                  <option value="In-City / Short Inter-City">In-City / Short Inter-City</option>
                  <option value="Inter-City">Inter-City (Rail)</option>
                  <option value="River / Inter-City">River / Inter-City (Steamship)</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  min="1"
                  value={newVehicleCapacity}
                  onChange={(e) => setNewVehicleCapacity(e.target.value)}
                  placeholder="Capacity (kg)"
                  className="px-3 py-1.5 bg-white border border-[#c5b597] rounded text-xs text-[#241c14] focus:ring-2 focus:ring-[#853c12] font-serif shadow-inner"
                />
                <input
                  type="number"
                  required
                  min="1"
                  value={newVehicleCost}
                  onChange={(e) => setNewVehicleCost(e.target.value)}
                  placeholder="Cost per km (Rp)"
                  className="px-3 py-1.5 bg-white border border-[#c5b597] rounded text-xs text-[#241c14] focus:ring-2 focus:ring-[#853c12] font-serif shadow-inner"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-gradient-to-b from-[#873e16] to-[#59260a] text-[#fff0cf] font-heading font-bold text-xs uppercase tracking-wider rounded border border-[#caa455] shadow transition cursor-pointer"
              >
                + Commission Vehicle
              </button>
            </form>

            {/* Vehicle List */}
            <div className="space-y-3">
              {vehicles.map((v) => (
                <div
                  key={v.id}
                  className="bg-white/95 p-3.5 rounded-md border border-[#dfd4bf] flex items-center justify-between gap-3 text-xs shadow-2xs"
                >
                  <div>
                    <strong className="text-stone-900 text-sm font-heading">{v.name}</strong>
                    <div className="text-[#735e46] font-mono text-[11px] mt-0.5">
                      {v.type} · Cap: {v.capacityKg} kg · Rp {v.costPerKm}/km
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleVehicleAvailability(v)}
                      className={`px-2 py-1 rounded text-[10px] font-mono font-bold uppercase transition cursor-pointer ${
                        v.isAvailable
                          ? 'bg-[#e6f8ee] text-[#136336] border border-[#7ed49d]'
                          : 'bg-[#ebdcc4] text-[#6b583e] border border-[#cfc3aa]'
                      }`}
                    >
                      {v.isAvailable ? 'Available' : 'In Shop'}
                    </button>
                    <button
                      onClick={() => handleDeleteVehicle(v.id)}
                      className="p-1 text-[#8c1d18] hover:bg-[#fdeeed] rounded cursor-pointer"
                      title="Decommission vehicle"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Staff Credentials Management */}
        <div className="rounded-lg shadow-md overflow-hidden">
          <div className="bg-[#0e271f] text-[#ecd89f] border-2 border-[#caa455] p-3 sm:p-3.5 flex items-center justify-between rounded-t-lg shadow-sm">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-[#ecd89f]" />
              <h2 className="font-heading font-bold text-sm sm:text-base tracking-wider uppercase text-[#fff0c9]">
                PERSONNEL CREDENTIALS ({users.length})
              </h2>
            </div>
          </div>

          <div
            className="border-x-2 border-b-2 border-[#cfc1a5] bg-[#fbf9f4] p-5 sm:p-6 rounded-b-lg space-y-4"
            style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}
          >
            {/* Add Staff Form */}
            <form onSubmit={handleCreateStaff} className="bg-white/95 p-4 rounded-md border border-[#dfd4bf] space-y-3">
              <div className="font-heading font-bold text-xs uppercase tracking-wider text-[#3d2d1b]">
                Appoint New Station Staff
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={newStaffUsername}
                  onChange={(e) => setNewStaffUsername(e.target.value)}
                  placeholder="Username (e.g. courier2)"
                  className="px-3 py-1.5 bg-white border border-[#c5b597] rounded text-xs text-[#241c14] focus:ring-2 focus:ring-[#853c12] font-serif shadow-inner"
                />
                <input
                  type="email"
                  required
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  placeholder="Official Email"
                  className="px-3 py-1.5 bg-white border border-[#c5b597] rounded text-xs text-[#241c14] focus:ring-2 focus:ring-[#853c12] font-serif shadow-inner"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="password"
                  required
                  value={newStaffPassword}
                  onChange={(e) => setNewStaffPassword(e.target.value)}
                  placeholder="Password"
                  className="px-3 py-1.5 bg-white border border-[#c5b597] rounded text-xs text-[#241c14] focus:ring-2 focus:ring-[#853c12] font-mono shadow-inner"
                />
                <select
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-[#c5b597] rounded text-xs text-[#241c14] focus:ring-2 focus:ring-[#853c12] font-serif shadow-inner"
                >
                  <option value="courier">Courier (Kurir Lapangan)</option>
                  <option value="admin">Admin (Kasir/Customer Service)</option>
                  <option value="supervisor">Supervisor (Inspektur Lapangan)</option>
                  <option value="manager">Manager (Kepala Ekspedisi)</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-gradient-to-b from-[#873e16] to-[#59260a] text-[#fff0cf] font-heading font-bold text-xs uppercase tracking-wider rounded border border-[#caa455] shadow transition cursor-pointer"
              >
                + Issue Staff Credentials
              </button>
            </form>

            {/* Users List */}
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="bg-white/95 p-3 rounded-md border border-[#dfd4bf] flex items-center justify-between gap-3 text-xs shadow-2xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-stone-900">{u.username}</strong>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-[#7a4816] text-[#ffd885] font-bold border border-[#b57a2b]">
                        {u.role}
                      </span>
                    </div>
                    <span className="text-[#735e46] font-mono text-[11px] mt-0.5 block">{u.email}</span>
                  </div>

                  {u.role !== 'owner' && (
                    <button
                      onClick={() => handleDeleteUser(u.id, u.username)}
                      className="p-1 text-[#8c1d18] hover:bg-[#fdeeed] rounded cursor-pointer"
                      title="Revoke credentials"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
        </>
      )}

      {/* Tab 2: Profit & Loss (P&L) Ledger */}
      {activeTab === 'pnl' && (
        <div className="space-y-6">
          {/* P&L Metric Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-[#fdfbf6] border-2 border-[#cfc1a5] p-5 rounded-lg shadow-sm" style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}>
              <span className="text-[10px] font-mono text-[#735e46] uppercase font-bold block">1. PENDAPATAN BRUTO</span>
              <div className="text-2xl font-bold font-heading text-[#784315] mt-1">{formatCurrency(totalRevenue)}</div>
              <span className="text-[10px] text-stone-500 italic">Tarif kargo lunas</span>
            </div>

            <div className="bg-[#fdfbf6] border-2 border-[#cfc1a5] p-5 rounded-lg shadow-sm" style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}>
              <span className="text-[10px] font-mono text-[#8c1d18] uppercase font-bold block">2. TOTAL BEBAN OPERASIONAL</span>
              <div className="text-2xl font-bold font-heading text-[#8c1d18] mt-1">{formatCurrency(totalExpenses)}</div>
              <span className="text-[10px] text-stone-500 italic">Batu bara, gaji & depo</span>
            </div>

            <div className="bg-[#fdfbf6] border-2 border-[#cfc1a5] p-5 rounded-lg shadow-sm" style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}>
              <span className="text-[10px] font-mono text-[#136336] uppercase font-bold block">3. LABA BERSIH (NET SURPLUS)</span>
              <div className="text-2xl font-bold font-heading text-[#136336] mt-1">{formatCurrency(netProfit)}</div>
              <span className="text-[10px] text-stone-500 italic">Surplus kas pemilik</span>
            </div>

            <div className="bg-[#fdfbf6] border-2 border-[#cfc1a5] p-5 rounded-lg shadow-sm" style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}>
              <span className="text-[10px] font-mono text-[#1b5087] uppercase font-bold block">4. PROFIT MARGIN</span>
              <div className="text-2xl font-bold font-heading text-[#1b5087] mt-1">{profitMarginPercent}%</div>
              <span className="text-[10px] text-stone-500 italic">Efisiensi keuangan stasiun</span>
            </div>
          </div>

          {/* Balance Sheet Statement */}
          <div className="rounded-lg shadow-md overflow-hidden border-2 border-[#caa455]">
            <div className="bg-[#0e271f] text-[#ecd89f] p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#ecd89f]" />
                <h3 className="font-heading font-bold text-sm tracking-wide uppercase text-[#fff0c9]">
                  BUKU BESAR NERACA LABA / RUGI OPERASIONAL (PROFIT & LOSS STATEMENT)
                </h3>
              </div>
              <span className="text-xs font-mono text-[#caa455]">Periode Berjalan · Tahun {new Date().getFullYear()}</span>
            </div>

            <div
              className="bg-[#fbf9f4] p-6 space-y-4"
              style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}
            >
              <table className="w-full text-xs font-serif">
                <thead>
                  <tr className="border-b-2 border-[#b58c42] font-mono text-[#4d3a24] text-[11px] uppercase">
                    <th className="py-2.5 text-left">Komponen Neraca Keuangan Ekspedisi</th>
                    <th className="py-2.5 text-center">Rasio</th>
                    <th className="py-2.5 text-right">Nominal (Rupiah)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfd4bf]">
                  <tr className="font-bold text-stone-900 bg-white/40">
                    <td className="py-3">Pendapatan Bruto Tarif Kargo (Gross Freight Receipts)</td>
                    <td className="py-3 text-center font-mono">100%</td>
                    <td className="py-3 text-right font-mono text-[#136336]">{formatCurrency(totalRevenue)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pl-4 text-stone-700">(-) Beban Bahan Bakar Batu Bara, Minyak Pelumas & Pakan Kuda</td>
                    <td className="py-2.5 text-center font-mono text-stone-500">35%</td>
                    <td className="py-2.5 text-right font-mono text-[#8c1d18]">- {formatCurrency(fuelExpense)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pl-4 text-stone-700">(-) Beban Upah Masinis, Awak Kapal, Staf Stasiun & Kurir Lapangan</td>
                    <td className="py-2.5 text-center font-mono text-stone-500">25%</td>
                    <td className="py-2.5 text-right font-mono text-[#8c1d18]">- {formatCurrency(payrollExpense)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pl-4 text-stone-700">(-) Beban Pemeliharaan Rel, Balai Bengkel & Depo Stasiun</td>
                    <td className="py-2.5 text-center font-mono text-stone-500">10%</td>
                    <td className="py-2.5 text-right font-mono text-[#8c1d18]">- {formatCurrency(depotExpense)}</td>
                  </tr>
                  <tr className="border-t-2 border-[#b58c42] font-bold text-sm bg-white/80">
                    <td className="py-3.5 text-[#1c140d] uppercase font-heading">
                      Laba Bersih Operasional Stasiun (Net Operating Surplus)
                    </td>
                    <td className="py-3.5 text-center font-mono text-[#136336]">{profitMarginPercent}%</td>
                    <td className="py-3.5 text-right font-mono text-[#136336] text-base">{formatCurrency(netProfit)}</td>
                  </tr>
                </tbody>
              </table>

              {/* Profit Margin Visual Bar */}
              <div className="pt-3 border-t border-[#dfd4bf]">
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="font-bold text-[#4d3a24]">Proporsi Alokasi Finansial Kas Stasiun:</span>
                  <span className="text-[#136336] font-bold">Surplus Laba: {profitMarginPercent}%</span>
                </div>
                <div className="w-full h-4 bg-stone-200 rounded-full overflow-hidden flex border border-[#caa455]">
                  <div style={{ width: '35%' }} className="bg-[#b45309]" title="Bahan Bakar: 35%" />
                  <div style={{ width: '25%' }} className="bg-[#0284c7]" title="Upah Personel: 25%" />
                  <div style={{ width: '10%' }} className="bg-[#d97706]" title="Perawatan Depo: 10%" />
                  <div style={{ width: '30%' }} className="bg-[#15803d]" title="Laba Bersih: 30%" />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-stone-500 mt-1">
                  <span>🟫 Batu Bara (35%)</span>
                  <span>🟦 Gaji Personel (25%)</span>
                  <span>🟧 Pemeliharaan (10%)</span>
                  <span className="text-[#15803d] font-bold">🟩 Laba Bersih (30%)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Maintenance & Depot Workshop */}
      {activeTab === 'maintenance' && (
        <div className="rounded-lg shadow-md overflow-hidden border-2 border-[#caa455]">
          <div className="bg-[#0e271f] text-[#ecd89f] p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wrench className="w-5 h-5 text-[#ecd89f]" />
              <h3 className="font-heading font-bold text-sm tracking-wide uppercase text-[#fff0c9]">
                DEPO BENGKEL & PEMELIHARAAN BERKALA ARMADA ({vehicles.length} UNIT)
              </h3>
            </div>
            <button
              onClick={fetchData}
              className="text-xs font-mono font-bold text-[#ecd89f] hover:text-white flex items-center gap-1 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Refresh Bengkel</span>
            </button>
          </div>

          <div
            className="bg-[#fbf9f4] p-6 space-y-4"
            style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {vehicles.map((v) => {
                const isUnderRepair = !v.isAvailable;
                return (
                  <div
                    key={v.id}
                    className={`p-4 rounded-md border-2 shadow-xs space-y-3 transition ${
                      isUnderRepair ? 'bg-[#fff5f5] border-[#f87171]' : 'bg-white/95 border-[#caa455]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-[#dfd4bf] pb-2">
                      <div>
                        <strong className="text-sm font-heading block text-stone-900">{v.name}</strong>
                        <span className="text-[11px] font-mono text-[#735e46]">Tipe Rute: {v.type}</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                          isUnderRepair
                            ? 'bg-[#fee2e2] text-[#991b1b] border-[#fca5a5]'
                            : 'bg-[#e6f8ee] text-[#136336] border-[#86efac]'
                        }`}
                      >
                        {isUnderRepair ? '🔧 Masuk Bengkel' : '✓ Siap Jalan'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-[#fdfbf6] p-2.5 rounded border border-[#dfd4bf]">
                      <div>
                        <span className="text-stone-500 text-[10px] block">Kapasitas Muat:</span>
                        <strong>{v.capacityKg} kg</strong>
                      </div>
                      <div>
                        <span className="text-stone-500 text-[10px] block">Biaya / km:</span>
                        <strong>{formatCurrency(v.costPerKm)}</strong>
                      </div>
                    </div>

                    <div className="pt-1 flex items-center justify-between">
                      <span className="text-[10px] font-serif italic text-stone-500">
                        {isUnderRepair ? 'Sedang cuci ketel / servis roda' : 'Armada prima & lolos uji kelayakan'}
                      </span>
                      <button
                        onClick={() => handleToggleVehicleAvailability(v)}
                        className={`px-3 py-1.5 rounded text-xs font-heading font-bold uppercase tracking-wider cursor-pointer shadow-2xs border ${
                          isUnderRepair
                            ? 'bg-[#136336] hover:bg-[#0c4023] text-white border-[#caa455]'
                            : 'bg-[#ebdcc4] hover:bg-[#decbb1] text-[#784315] border-[#cca663]'
                        }`}
                      >
                        {isUnderRepair ? 'Selesai Servis' : 'Kirim ke Bengkel'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Master Operational Audit Trail */}
      {activeTab === 'audit' && (
        <div className="rounded-lg shadow-md overflow-hidden border-2 border-[#caa455]">
          <div className="bg-[#0e271f] text-[#ecd89f] p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#ecd89f]" />
              <h3 className="font-heading font-bold text-sm tracking-wide uppercase text-[#fff0c9]">
                REKAM JEJAK AUDIT OPERASIONAL STASIUN (MASTER AUDIT TRAIL)
              </h3>
            </div>
            <button
              onClick={fetchData}
              className="text-xs font-mono font-bold text-[#ecd89f] hover:text-white flex items-center gap-1 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Refresh Trail</span>
            </button>
          </div>

          <div
            className="bg-[#fbf9f4] p-6 overflow-x-auto"
            style={{ backgroundImage: `url('/parchment-paper.png')`, backgroundSize: 'cover' }}
          >
            <table className="w-full text-left text-xs font-serif">
              <thead className="bg-[#ebdcc4] text-[#3a2211] font-mono text-[11px] uppercase border-b border-[#cca663]">
                <tr>
                  <th className="py-2.5 px-3">Tanggal</th>
                  <th className="py-2.5 px-3">No. Resi Waybill</th>
                  <th className="py-2.5 px-3">Saudagar (Klien)</th>
                  <th className="py-2.5 px-3">Armada & Kurir</th>
                  <th className="py-2.5 px-3">Supervisor & Manajer</th>
                  <th className="py-2.5 px-3">Kargo & Tarif</th>
                  <th className="py-2.5 px-3 text-right">Status Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfd4bf]">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-[#735e46] italic">
                      Belum ada catatan aktivitas ekspedisi dalam audit trail.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="hover:bg-white/60">
                      <td className="py-3 px-3 font-mono text-[11px] text-stone-600">
                        {formatDate(o.createdAt)}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-[#784315]">{o.receiptNumber}</td>
                      <td className="py-3 px-3">{o.client?.username}</td>
                      <td className="py-3 px-3">
                        <div><strong>Armada:</strong> {o.vehicle?.name || '-'}</div>
                        <div className="text-[10px] text-stone-500 font-mono">Kurir: {o.courier?.username || '-'}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div><strong>Spv:</strong> {o.supervisor?.username || (o.isSupervisorAcc ? 'ACC' : '-')}</div>
                        <div className="text-[10px] text-stone-500 font-mono">
                          Mgr: {o.manager?.username || (o.isManagerFinalAcc ? 'Final ACC' : '-')}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div>{o.itemName} ({o.weightKg} kg)</div>
                        <div className="font-mono font-bold text-[#136336]">{formatCurrency(o.price || 0)}</div>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded border bg-white">
                          {o.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
