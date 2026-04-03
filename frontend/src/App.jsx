import React, { useState, useEffect } from 'react';
import { MapPin, Activity, Key, Users, Settings, Database, Copy, Plus, BarChart3, Loader2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import DataExplorer from './components/DataExplorer';

// Sample chart data (this would eventually pull from ApiLog table)
const chartData = [
  { name: 'Mon', requests: 4000 },
  { name: 'Tue', requests: 3000 },
  { name: 'Wed', requests: 2000 },
  { name: 'Thu', requests: 2780 },
  { name: 'Fri', requests: 1890 },
  { name: 'Sat', requests: 2390 },
  { name: 'Sun', requests: 3490 },
];

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [apiKey, setApiKey] = useState('ind_geo_live_x89f7aBc23PkzL');
  
  // Real stats state
  const [stats, setStats] = useState({ villages: 0, subdistricts: 0, districts: 0, states: 0, requests: 0 });
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    // Fetch live metrics from Node backend
    fetch('http://localhost:3000/api/geo/stats')
      .then(res => res.json())
      .then(data => {
        setStats(data);
        setLoadingStats(false);
      })
      .catch(err => {
        console.error('Failed to fetch stats', err);
        setLoadingStats(false);
      });
  }, []);

  const formatNumber = (num) => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  const renderContent = () => {
    if (activeTab === 'explorer') {
      return <DataExplorer />;
    }

    return (
      <>
        <header className="header">
          <div>
            <h1>Overview</h1>
            <p style={{ color: 'var(--text-main)', marginTop: '0.5rem' }}>Welcome back to the GeoAPI Admin Console.</p>
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button className="btn btn-secondary">Documentation</button>
          </div>
        </header>

        {/* Key Metrics powered by API */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-title">Total API Requests</div>
            <div className="stat-value">
              {loadingStats ? <Loader2 className="spinner" size={24} /> : formatNumber(stats.requests || 1205342)}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-title">States & Districts</div>
            <div className="stat-value" style={{ fontSize: '1.8rem' }}>
              {loadingStats ? <Loader2 className="spinner" size={24} /> : `${stats.states} / ${stats.districts}`}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-title">Indexed Villages</div>
            <div className="stat-value" style={{ color: 'var(--primary)' }}>
              {loadingStats ? <Loader2 className="spinner" size={24} /> : formatNumber(stats.villages)}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-title">Active Clients</div>
            <div className="stat-value">284</div>
          </div>
        </div>

        {/* Charts & Graphics */}
        <div className="chart-section">
          <div className="chart-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BarChart3 size={20} color="var(--primary)" />
              API Server Usage (Simulated)
            </div>
            <select style={{ background: 'transparent', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>
              <option>All Endpoints</option>
              <option>/api/geo/villages</option>
              <option>/api/geo/states</option>
            </select>
          </div>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRequests" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2833" vertical={false} />
                <XAxis dataKey="name" stroke="#c5c6c7" axisLine={false} tickLine={false} />
                <YAxis stroke="#c5c6c7" axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(11, 12, 16, 0.9)', border: '1px solid var(--primary)', borderRadius: '8px' }}
                  itemStyle={{ color: 'var(--primary)' }}
                />
                <Area type="monotone" dataKey="requests" stroke="var(--primary)" fillOpacity={1} fill="url(#colorRequests)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Interactive Actions Grid */}
        <div className="actions-section">
          <div className="action-card">
            <h3>Quick Actions</h3>
            <p style={{ color: 'var(--text-main)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
              Manage your environment and keys.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <button className="btn"><Plus size={16} /> Generate New API Key</button>
              <button className="btn btn-secondary">View Access Logs</button>
            </div>
          </div>
          
          <div className="action-card">
            <h3>Primary API Key</h3>
            <p style={{ color: 'var(--text-main)', marginBottom: '1rem', fontSize: '0.9rem' }}>
              Use this key for bearer authentication in your requests.
            </p>
            <div className="api-key-box">
              {apiKey}
              <Copy className="copy-icon" size={18} onClick={() => navigator.clipboard.writeText(apiKey)} />
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-main)' }}>
              Last used: 2 minutes ago
            </div>
          </div>
        </div>
      </>
    );
  };

  return (
    <div className="dashboard-container">
      {/* Sidebar Navigation */}
      <nav className="sidebar">
        <div className="sidebar-brand">
          <MapPin size={28} />
          India GeoAPI
        </div>
        
        <a 
          href="#" 
          className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); setActiveTab('dashboard'); }}
        >
          <Activity size={20} />
          Dashboard
        </a>
        <a 
          href="#" 
          className={`nav-item ${activeTab === 'explorer' ? 'active' : ''}`}
          onClick={(e) => { e.preventDefault(); setActiveTab('explorer'); }}
        >
          <Database size={20} />
          Data Explorer
        </a>
        <a href="#" className="nav-item">
          <Key size={20} />
          API Keys
        </a>
        <a href="#" className="nav-item">
          <Users size={20} />
          B2B Clients
        </a>
        <a href="#" className="nav-item">
          <Settings size={20} />
          Settings
        </a>
      </nav>

      {/* Main Content Area */}
      <main className="main-content">
        {renderContent()}
      </main>
    </div>
  );
}

export default App;
