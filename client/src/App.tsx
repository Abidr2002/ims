import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.js";
import { ProtectedRoute } from "./components/layout/ProtectedRoute.js";
import { AppLayout } from "./components/layout/AppLayout.js";
import { Login } from "./pages/Login.js";
import { Dashboard } from "./pages/Dashboard.js";
import { Products } from "./pages/Products.js";
import { Categories } from "./pages/Categories.js";
import { Suppliers } from "./pages/Suppliers.js";
import { StockIn } from "./pages/StockIn.js";
import { StockOut } from "./pages/StockOut.js";
import { Transactions } from "./pages/Transactions.js";
import { Reports } from "./pages/Reports.js";
import { Users } from "./pages/Users.js";

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<Login />} />

          {/* Protected Application Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/products" element={<Products />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/suppliers" element={<Suppliers />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/reports" element={<Reports />} />

              {/* Khusus ADMIN & STAFF */}
              <Route element={<ProtectedRoute allowedRoles={["ADMIN", "STAFF"]} />}>
                <Route path="/stock-in" element={<StockIn />} />
                <Route path="/stock-out" element={<StockOut />} />
              </Route>

              {/* Khusus ADMIN */}
              <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
                <Route path="/users" element={<Users />} />
              </Route>
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
