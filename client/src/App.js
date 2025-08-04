import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home'; // placeholder
import JewelleryPOS from './pages/JewelleryPOS';
import PrintInvoice from './pages/PrintInvoice';
import AddProduct from './pages/AddProduct';
import CurrencyExchange from './pages/CurrencyExchange';
import ReturnManagement from './pages/ReturnManagement';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/jewellery-pos" element={<JewelleryPOS />} />
        <Route path="/print/:id" element={<PrintInvoice />} />
        <Route path="/add-product" element={<AddProduct />} />
        <Route path="/exchange" element={<CurrencyExchange />} />
        <Route path="/returns" element={<ReturnManagement />} />
      </Routes>
    </Router>
  );
}

export default App;
