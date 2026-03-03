import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Watchlist from "./pages/Watchlist";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
// import StockDetail from "./pages/StockDetail";
import Overview from "./pages/stock/Overview";
import Financials from "./pages/stock/Financials";
import News from "./pages/stock/News";
import StockLayout from "./pages/stock/StockLayout";

export default function AppRouter() {
    return(
        <Routes>
            <Route path='/' element={<Layout/>}>
            <Route index element={<Dashboard/>} />

            {/* Nested routes for stock detail */}
            <Route path="stock/:symbol" element={<StockLayout/>}>
                <Route index element={<Navigate to='overview' replace />}/>
                <Route path="overview" element={<Overview/>}/>
                <Route path="financials" element={<Financials/>}/>
                <Route path="news" element={<News/>}/>
            </Route>


            <Route path="watchlist" element={<Watchlist/>}></Route>
            <Route path="login" element={<Login/>}></Route>
            </Route>

            <Route path="*" element={<NotFound/>}></Route>
        </Routes>
    );
}