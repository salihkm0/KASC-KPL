import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuctionProvider } from './context/AuctionContext';
import { Layout } from './components/Layout';
import { LiveStagePage } from './pages/LiveStagePage';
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
          <Route element={<Layout />}>
            <Route path="/" element={<LiveStagePage />} />
            <Route path="/manager" element={<ManagerBidPage />} />
            <Route path="/auctioneer" element={<AuctioneerPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuctionProvider>
  );
}

export default App;
