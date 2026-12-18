import { useEffect, useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { FcGoogle } from "react-icons/fc";
import { useDispatch, useSelector } from "react-redux";
import { auth, googleProvider } from "../../utils/firebase";
import api from "../../utils/axios";
import { useRouter } from "../utils/routerContext";
import { setUserdata } from "../redux/userSlice";
import SideBar from "../components/SideBar";
import ChatArea from "../components/ChatArea";
import Artifact from "../components/Artifact";
import AdminPanel from "../components/admin/AdminPanel";
import CairnLogo from "../components/CairnLogo";

export default function Home({ initialView = "chat", openLoginOnMount = false }) {
  const { userData } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const { path, navigate } = useRouter();

  const activeView = path === "/admin" ? "admin" : initialView;
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const [name, setName] = useState("Demo User");
  const [email, setEmail] = useState("demo@cortexai.local");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  useEffect(() => {
    if (userData && !userData.isGuest && path === "/login") {
      const nextParam = new URLSearchParams(window.location.search).get("next");
      const safeNext = nextParam && nextParam.startsWith("/") ? nextParam : "/chat";
      navigate(safeNext, { replace: true });
    }
  }, [userData, path, navigate]);

  const switchView = (nextView) => {
    const targetPath = nextView === "admin" ? "/studio" : "/chat";
    if (path !== targetPath) {
      navigate(targetPath, { preserveScroll: true });
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        const next = path === "/admin" || path.startsWith("/studio") ? "/chat" : "/studio";
        navigate(next, { preserveScroll: true });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [path, navigate]);

  const isFirebaseConfigured = Boolean(
    import.meta.env.VITE_FIREBASE_API_KEY &&
      !/^add\b/i.test(import.meta.env.VITE_FIREBASE_API_KEY.trim())
  );

  const handleLogin = async (token) => {
    try {
      const { data } = await api.post("/api/auth/login", { token });
      dispatch(setUserdata(data));
    } catch (error) {
      setLoginError(
        error?.response?.data?.message || "Google login failed on server."
      );
    }
  };

  const googleLogin = async () => {
    setLoginError("");
    if (!isFirebaseConfigured) {
      setLoginError(
        "Firebase API key is not set in frontend/.env. Use Local Account below or add VITE_FIREBASE_API_KEY."
      );
      return;
    }
    try {
      setIsLoggingIn(true);
      const data = await signInWithPopup(auth, googleProvider);
      const token = await data.user.getIdToken();
      await handleLogin(token);
    } catch (error) {
      setLoginError(error?.message || "Unable to open Google sign-in.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLocalLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    try {
      setIsLoggingIn(true);
      const { data } = await api.post("/api/auth/local-login", { name, email });
      dispatch(setUserdata(data));
      setShowLoginModal(false);
    } catch (error) {
      setLoginError(
        error?.response?.data?.message ||
          error?.message ||
          "Local login failed."
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div
      className={`h-screen flex bg-alabaster text-ink-primary overflow-hidden ${
        darkMode ? "dark-theme" : ""
      }`}
    >
      {activeView === "admin" ? (
        <AdminPanel
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onExit={() => switchView("chat")}
        />
      ) : (
        <>
          <SideBar
            collapsed={sidebarCollapsed}
            onSelectView={switchView}
            onOpenLogin={() => setShowLoginModal(true)}
          />
          <ChatArea
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
            onOpenAdmin={() => switchView("admin")}
          />
          <Artifact darkMode={darkMode} />
        </>
      )}

      {(!userData || userData.isGuest) && (showLoginModal || openLoginOnMount) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-[380px] bg-surface-card border border-border-hairline rounded-2xl p-7 shadow-[0_12px_36px_rgba(26,26,26,0.12)] flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CairnLogo className="w-6 h-6 text-deep-teal" />
                  <span className="font-headline text-[22px] font-medium text-ink-primary">
                    Welcome to Cairn
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="text-[12px] text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer"
                >
                  ← Home
                </button>
              </div>
              <p className="text-[13.5px] text-ink-secondary">
                Sign in to access your AI workspace and platform operations.
              </p>
            </div>

            {loginError && (
              <div className="text-[12.5px] text-on-warm-bronze-container bg-warm-bronze-container border border-warm-bronze/25 rounded-xl px-3.5 py-2.5">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLocalLogin} className="flex flex-col gap-2.5">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Name"
                className="w-full px-3.5 py-2.5 rounded-lg bg-alabaster border border-border-hairline text-[14px] text-ink-primary placeholder:text-ink-secondary outline-none focus:bg-surface-card focus:border-deep-teal"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-alabaster border border-border-hairline text-[14px] text-ink-primary placeholder:text-ink-secondary outline-none focus:bg-surface-card focus:border-deep-teal"
              />
              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-2.5 rounded-lg text-[13.5px] font-medium text-surface-card bg-ink-primary hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
              >
                {isLoggingIn ? "Signing in..." : "Continue with Local Account"}
              </button>
            </form>

            <div className="flex items-center gap-3 text-[11.5px] text-ink-secondary">
              <div className="h-px flex-1 bg-border-hairline" />
              <span>OR</span>
              <div className="h-px flex-1 bg-border-hairline" />
            </div>

            <button
              type="button"
              disabled={isLoggingIn}
              onClick={googleLogin}
              className="w-full flex items-center justify-center gap-2.5 py-2.5 rounded-lg text-[13.5px] font-medium text-ink-primary bg-alabaster border border-border-hairline hover:bg-surface-subtle disabled:opacity-60 transition-colors cursor-pointer"
            >
              <FcGoogle size={16} />
              Continue With Google
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
