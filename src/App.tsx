import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ParticipantPage } from './pages/ParticipantPage';
import { HostPage } from './pages/HostPage';
import { ScreenPage } from './pages/ScreenPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ParticipantPage />} />
        <Route path="/join/:code" element={<ParticipantPage />} />
        <Route path="/host" element={<HostPage />} />
        <Route path="/host/:eventId" element={<HostPage />} />
        <Route path="/screen/:eventId" element={<ScreenPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
