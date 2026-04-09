import { useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import useAuthStore from "./store/authStore";
import AppRoutes from "./routes/index";
import LoadingScreen from "./components/common/LoadingScreen";

function App() {
  const { initialize, isInitialized } = useAuthStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  if (!isInitialized) return <LoadingScreen />;

  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            borderRadius: "12px",
            fontFamily: "'DM Sans', sans-serif",
            fontSize: "14px",
            fontWeight: 500,
          },
          success: { iconTheme: { primary: "#f97316", secondary: "#fff" } },
        }}
      />
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
