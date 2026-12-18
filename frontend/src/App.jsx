import { useEffect } from "react";
import { useDispatch } from "react-redux";
import Home from "./pages/Home";
import LandingPage from "./pages/LandingPage";
import StudioPage from "./pages/StudioPage";
import getCurrentUser from "./features/getCurrentUser";
import { setUserdata } from "./redux/userSlice";
import { RouterProvider } from "./utils/router";
import { useRouter } from "./utils/routerContext";

const STUDIO_PATHS = new Set([
  "/studio",
  "/studio/dashboard",
  "/studio/providers",
  "/studio/knowledge-bases",
  "/studio/templates",
  "/studio/versions",
  "/studio/allowed-domains",
  "/studio/analytics",
  "/studio/chatbots",
  "/studio/agents",
  "/studio/workflows",
  "/studio/tools",
  "/studio/accounts",
  "/Providers",
  "/KnowledgeBases",
  "/Templates",
  "/Versions",
  "/Analytics",
  "/Chatbots",
  "/Workflow/Creator",
]);

function AppRoutes() {
  const { path } = useRouter();

  if (path === "/") {
    return <LandingPage />;
  }
  if (path === "/login") {
    return <Home initialView="chat" openLoginOnMount />;
  }
  if (path === "/chat") {
    return <Home initialView="chat" />;
  }
  if (path === "/admin") {
    return <StudioPage initialSection="dashboard" />;
  }
  if (path === "/legacy-admin") {
    return <Home initialView="admin" />;
  }
  if (path === "/workflows") {
    return <StudioPage initialSection="workflows" />;
  }
  if (STUDIO_PATHS.has(path) || path.startsWith("/studio/")) {
    return <StudioPage />;
  }

  return <LandingPage />;
}

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    const getUser = async () => {
      const data = await getCurrentUser();
      dispatch(setUserdata(data));
    };
    getUser();
  }, [dispatch]);

  return (
    <RouterProvider>
      <AppRoutes />
    </RouterProvider>
  );
}

export default App;
