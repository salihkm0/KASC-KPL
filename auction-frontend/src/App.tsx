import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuctionProvider } from './context/AuctionContext';
import { Layout } from './components/Layout';
import { LiveStagePage } from './pages/LiveStagePage';
import { ProjectorPage } from './pages/ProjectorPage';
import { ManagerBidPage } from './pages/ManagerBidPage';
import { AuctioneerPage } from './pages/AuctioneerPage';

export function App() {
  return (
    <AuctionProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 2500,
          style: { fontSize: '13px', fontWeight: 600, borderRadius: '10px' },
        }}
      />
      <BrowserRouter>
        <Routes>
          {/* Public Live Stage Only */}
          <Route element={<Layout />}>
            <Route path="/" element={<LiveStagePage />} />
          </Route>

          {/* Full-screen Hall Projector Screen */}
          <Route path="/projector" element={<ProjectorPage />} />

          {/* Separate Manager Login & Bidding Dashboard */}
          <Route path="/manager" element={<ManagerBidPage />} />

          {/* Separate Admin / Auctioneer Login & Control Dashboard */}
          <Route path="/auctioneer" element={<AuctioneerPage />} />
          <Route path="/admin" element={<AuctioneerPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuctionProvider>
  );
}

export default App;
