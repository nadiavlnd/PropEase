import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from 'react-router-dom';

import Home from './modules/common/Home';
import Login from './modules/common/Login';
import Register from './modules/common/Register';

import RenterHome from './modules/user/renter/RenterHome';
import OwnerHome from './modules/user/owner/OwnerHome';
import AdminHome from './modules/admin/AdminHome';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />

        <Route
          path="/login"
          element={<Navigate to="/login/renter" replace />}
        />

        <Route path="/login/:role" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/renter" element={<RenterHome />} />
        <Route path="/owner" element={<OwnerHome />} />
        <Route path="/admin" element={<AdminHome />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;