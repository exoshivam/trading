import { TradingProvider } from './context/TradingContext';
import { Navbar } from './components/Navbar';
import { TradingChart } from './components/TradingChart';
import { Sidebar } from './components/Sidebar';
import { PositionsTable } from './components/PositionsTable';
import { OrderForm } from './components/OrderForm';
import { AIDoctorAnalysis } from './components/AIDoctorAnalysis';

function App() {
  return (
    <TradingProvider>
      <div style={{ minHeight: '100vh', backgroundColor: '#f6f8fa', display: 'flex', flexDirection: 'column' }}>
        {/* Branding & Control Header */}
        <Navbar />

        {/* Responsive Dashboard Grid */}
        <main className="dashboard-grid" style={{ flex: 1 }}>
          
          {/* Left Panel: Charts and Positions Table */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <TradingChart />
            <PositionsTable />
          </div>

          {/* Right Panel: Order entry, AI Audits, and News Feed */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <OrderForm />
            <AIDoctorAnalysis />
            <Sidebar />
          </div>

        </main>
        
        {/* Footer */}
        <footer style={{
          backgroundColor: '#ffffff',
          borderTop: '1px solid #e2e8f0',
          padding: '24px',
          textAlign: 'center',
          fontSize: '13px',
          color: '#64748b',
          marginTop: '40px'
        }}>
          <div>
            <strong>Aries Trading Platform</strong> &copy; 2026. Made modular with Python Rule Engine support.
          </div>
          <div style={{ marginTop: '6px', fontSize: '11px', color: '#94a3b8' }}>
            Upstox live market feeds and local LLM narration integrated.
          </div>
        </footer>
      </div>
    </TradingProvider>
  );
}

export default App;
