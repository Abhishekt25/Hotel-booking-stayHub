import { Outlet } from "react-router-dom";
import Navbar from "../components/common/Navbar";
import Footer from "../components/common/Footer";

const MainLayout: React.FC = () => (
  <div className="flex flex-col min-h-screen bg-white">
    <Navbar />
    <main className="flex-1 page-enter">
      <Outlet />
    </main>
    <Footer />
  </div>
);

export default MainLayout;
