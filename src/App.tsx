import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import ChatPage from './pages/ChatPage';
import TopSimilarPage from './pages/TopSimilarPage';
import ResolveChatPage from './pages/ResolveChatPage';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<ChatPage />} />
            <Route path="/top-similar" element={<TopSimilarPage />} />
            <Route path="/resolve-chat" element={<ResolveChatPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
