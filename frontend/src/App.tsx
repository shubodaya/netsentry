import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AnalysisPage } from "./pages/AnalysisPage";
import { HistoryPage } from "./pages/HistoryPage";
import { InputPage } from "./pages/InputPage";
import { Layout } from "./components/Layout";

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<InputPage />} />
          <Route path="analysis/:id" element={<AnalysisPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
