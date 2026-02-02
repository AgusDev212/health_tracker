import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Users,
  Activity,
  Calendar,
  LogOut,
  PlusCircle,
  Search,
  User,
  Lock,
  TrendingUp,
  Clipboard,
  Phone,
  Scale,
  Cloud,
  Loader,
  Camera,
  Edit2,
  Image as ImageIcon,
  X,
  Check,
  Upload,
  Ruler,
  Clock,
  AlertCircle,
  ChevronRight,
  Info,
  Zap,
  LineChart as ChartIcon,
} from "lucide-react";

// Componentes de Recharts
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

// Integración con Firebase
import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  signInWithCustomToken,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  doc,
  onSnapshot,
  query,
  getDoc,
} from "firebase/firestore";

// --- CONFIGURACIÓN DE PRODUCCIÓN ---
// Nota: Cuando despliegues, asegúrate de que estas variables estén en tu Firebase Console
const firebaseConfig =
  typeof __firebase_config !== "undefined"
    ? JSON.parse(__firebase_config)
    : {
        apiKey: "TU_API_KEY_AQUÍ",
        authDomain: "tu-proyecto.firebaseapp.com",
        projectId: "tu-proyecto",
        storageBucket: "tu-proyecto.appspot.com",
        messagingSenderId: "tu-id",
        appId: "tu-app-id",
      };

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== "undefined" ? __app_id : "health-tracker-v3";

// --- TABLAS DE REFERENCIA (ESTÁNDARES OMS) ---

const REFERENCE_TABLES = {
  IMC: [
    { range: "< 18.5", label: "Bajo peso", color: "bg-blue-100 text-blue-800" },
    {
      range: "18.5 - 24.9",
      label: "Normal",
      color: "bg-green-100 text-green-800",
    },
    {
      range: "25.0 - 29.9",
      label: "Sobrepeso",
      color: "bg-yellow-100 text-yellow-800",
    },
    {
      range: "30.0 - 34.9",
      label: "Obesidad I",
      color: "bg-orange-100 text-orange-800",
    },
    {
      range: "35.0 - 39.9",
      label: "Obesidad II",
      color: "bg-red-100 text-red-800",
    },
    {
      range: "> 40.0",
      label: "Obesidad Mórbida",
      color: "bg-red-200 text-red-900",
    },
  ],
  FAT_MALE: [
    { range: "< 8%", label: "Muy Baja", color: "bg-blue-50 text-blue-700" },
    {
      range: "8 - 20%",
      label: "Saludable",
      color: "bg-green-100 text-green-800",
    },
    {
      range: "20 - 25%",
      label: "Alta",
      color: "bg-yellow-100 text-yellow-800",
    },
    { range: "> 25%", label: "Muy Alta", color: "bg-red-100 text-red-800" },
  ],
  FAT_FEMALE: [
    { range: "< 15%", label: "Muy Baja", color: "bg-blue-50 text-blue-700" },
    {
      range: "15 - 30%",
      label: "Saludable",
      color: "bg-green-100 text-green-800",
    },
    {
      range: "30 - 35%",
      label: "Alta",
      color: "bg-yellow-100 text-yellow-800",
    },
    { range: "> 35%", label: "Muy Alta", color: "bg-red-100 text-red-800" },
  ],
  MUSCLE_MALE: [
    { range: "< 33%", label: "Bajo", color: "bg-red-50 text-red-700" },
    {
      range: "33 - 39%",
      label: "Normal",
      color: "bg-green-100 text-green-800",
    },
    { range: "> 39%", label: "Alto", color: "bg-blue-100 text-blue-800" },
  ],
  MUSCLE_FEMALE: [
    { range: "< 24%", label: "Bajo", color: "bg-red-50 text-red-700" },
    {
      range: "24 - 30%",
      label: "Normal",
      color: "bg-green-100 text-green-800",
    },
    { range: "> 30%", label: "Alto", color: "bg-blue-100 text-blue-800" },
  ],
  VISCERAL: [
    { range: "1 - 4", label: "Ideal", color: "bg-blue-100 text-blue-800" },
    { range: "5 - 9", label: "Normal", color: "bg-green-100 text-green-800" },
    {
      range: "10 - 12",
      label: "Medio",
      color: "bg-yellow-100 text-yellow-800",
    },
    {
      range: "13 - 14",
      label: "Alto (Riesgo)",
      color: "bg-orange-100 text-orange-800",
    },
    { range: "15 - 19", label: "Muy Alto", color: "bg-red-100 text-red-800" },
    { range: "> 20", label: "Altísimo", color: "bg-red-200 text-red-900" },
  ],
};

// --- MOTOR DE DIAGNÓSTICO ---

const getIMCCategory = (bmi) => {
  const val = parseFloat(bmi);
  if (!val) return null;
  if (val < 18.5)
    return {
      label: "Bajo peso",
      color: "text-blue-600",
      bg: "bg-blue-100",
      type: "IMC",
    };
  if (val < 25)
    return {
      label: "Normal",
      color: "text-green-600",
      bg: "bg-green-100",
      type: "IMC",
    };
  if (val < 30)
    return {
      label: "Sobrepeso",
      color: "text-yellow-600",
      bg: "bg-yellow-100",
      type: "IMC",
    };
  if (val < 35)
    return {
      label: "Obesidad I",
      color: "text-orange-600",
      bg: "bg-orange-100",
      type: "IMC",
    };
  if (val < 40)
    return {
      label: "Obesidad II",
      color: "text-red-600",
      bg: "bg-red-100",
      type: "IMC",
    };
  return {
    label: "Obesidad Mórbida",
    color: "text-red-800",
    bg: "bg-red-200",
    type: "IMC",
  };
};

const getFatCategory = (fat, gender) => {
  const val = parseFloat(fat);
  if (!val) return null;
  const isMale = gender === "Masculino";
  const type = isMale ? "FAT_MALE" : "FAT_FEMALE";
  if (isMale) {
    if (val < 8)
      return {
        label: "Muy Baja",
        color: "text-blue-500",
        bg: "bg-blue-50",
        type,
      };
    if (val <= 20)
      return {
        label: "Saludable",
        color: "text-green-600",
        bg: "bg-green-100",
        type,
      };
    if (val <= 25)
      return {
        label: "Alta",
        color: "text-yellow-600",
        bg: "bg-yellow-100",
        type,
      };
    return { label: "Muy Alta", color: "text-red-600", bg: "bg-red-100", type };
  } else {
    if (val < 15)
      return {
        label: "Muy Baja",
        color: "text-blue-500",
        bg: "bg-blue-50",
        type,
      };
    if (val <= 30)
      return {
        label: "Saludable",
        color: "text-green-600",
        bg: "bg-green-100",
        type,
      };
    if (val <= 35)
      return {
        label: "Alta",
        color: "text-yellow-600",
        bg: "bg-yellow-100",
        type,
      };
    return { label: "Muy Alta", color: "text-red-600", bg: "bg-red-100", type };
  }
};

const getMuscleCategory = (muscle, gender) => {
  const val = parseFloat(muscle);
  if (!val) return null;
  const isMale = gender === "Masculino";
  const type = isMale ? "MUSCLE_MALE" : "MUSCLE_FEMALE";
  if (isMale) {
    if (val < 33)
      return { label: "Bajo", color: "text-red-500", bg: "bg-red-50", type };
    if (val <= 39)
      return {
        label: "Normal",
        color: "text-green-600",
        bg: "bg-green-100",
        type,
      };
    return { label: "Alto", color: "text-blue-600", bg: "bg-blue-100", type };
  } else {
    if (val < 24)
      return { label: "Bajo", color: "text-red-500", bg: "bg-red-50", type };
    if (val <= 30)
      return {
        label: "Normal",
        color: "text-green-600",
        bg: "bg-green-100",
        type,
      };
    return { label: "Alto", color: "text-blue-600", bg: "bg-blue-100", type };
  }
};

const getVisceralCategory = (val) => {
  const v = parseInt(val);
  if (!v && v !== 0) return null;
  if (v <= 4)
    return {
      label: "Ideal",
      color: "text-blue-600",
      bg: "bg-blue-100",
      type: "VISCERAL",
    };
  if (v <= 9)
    return {
      label: "Normal",
      color: "text-green-600",
      bg: "bg-green-100",
      type: "VISCERAL",
    };
  if (v <= 12)
    return {
      label: "Medio",
      color: "text-yellow-600",
      bg: "bg-yellow-100",
      type: "VISCERAL",
    };
  if (v <= 14)
    return {
      label: "Alto (Riesgo)",
      color: "text-orange-600",
      bg: "bg-orange-100",
      type: "VISCERAL",
    };
  if (v <= 19)
    return {
      label: "Muy Alto",
      color: "text-red-600",
      bg: "bg-red-100",
      type: "VISCERAL",
    };
  return {
    label: "Altísimo (Extremo)",
    color: "text-red-900",
    bg: "bg-red-200",
    type: "VISCERAL",
  };
};

const calculateAge = (birthday) => {
  if (!birthday) return null;
  const ageDifMs = Date.now() - new Date(birthday).getTime();
  const ageDate = new Date(ageDifMs);
  return Math.abs(ageDate.getUTCFullYear() - 1970);
};

// --- COMPONENTES DE INTERFAZ ---

const Badge = ({ category, onClick }) =>
  category ? (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick(category);
      }}
      className={`group flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${category.bg} ${category.color} mt-1 w-fit hover:ring-2 hover:ring-blue-300 transition-all`}
    >
      {category.label}
      <Info
        size={10}
        className="opacity-0 group-hover:opacity-100 transition-opacity"
      />
    </button>
  ) : null;

const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl animate-in zoom-in duration-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <h3 className="text-lg font-bold text-gray-800">{title}</h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-200 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

const Button = ({
  children,
  onClick,
  variant = "primary",
  className = "",
  type = "button",
  disabled,
}) => {
  const baseStyle =
    "px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50";
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 shadow-sm",
    secondary: "bg-gray-100 text-gray-700 hover:bg-gray-200",
    danger: "bg-red-50 text-red-600 hover:bg-red-100",
    outline: "border-2 border-blue-600 text-blue-600 hover:bg-blue-50",
    success: "bg-green-600 text-white hover:bg-green-700",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyle} ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

const Card = ({ children, className = "", onClick }) => (
  <div
    onClick={onClick}
    className={`bg-white rounded-xl shadow-sm border border-gray-100 p-6 ${onClick ? "cursor-pointer hover:shadow-md transition-shadow" : ""} ${className}`}
  >
    {children}
  </div>
);

const Input = ({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  required = false,
  step,
}) => (
  <div className="mb-4">
    <label className="block text-sm font-semibold text-gray-700 mb-1">
      {label}
    </label>
    <input
      type={type}
      value={value}
      onChange={onChange}
      required={required}
      step={step}
      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
      placeholder={placeholder}
    />
  </div>
);

const DashboardLayout = ({
  title,
  children,
  user,
  onLogout,
  showBack,
  onBack,
  processing,
}) => (
  <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
    <aside className="bg-blue-900 text-white w-full md:w-64 flex-shrink-0 flex flex-col">
      <div className="p-6 flex items-center gap-3 font-bold text-xl border-b border-blue-800">
        <Activity className="text-blue-400" /> HealthCloud
      </div>
      <nav className="p-4 space-y-2 flex-1">
        <div className="flex items-center gap-3 px-4 py-3 bg-blue-800 rounded-lg">
          <User size={18} />{" "}
          <span className="truncate">{user?.name || "Usuario"}</span>
        </div>
        {showBack && (
          <button
            onClick={onBack}
            className="w-full flex items-center gap-3 px-4 py-3 text-blue-200 hover:text-white hover:bg-blue-800 rounded-lg transition-colors text-left"
          >
            <Users size={18} /> Volver a Lista
          </button>
        )}
      </nav>
      <div className="p-4 border-t border-blue-800">
        <button
          onClick={onLogout}
          className="flex items-center gap-2 text-red-300 hover:text-red-100 transition-colors w-full px-4 py-2"
        >
          <LogOut size={18} /> Cerrar Sesión
        </button>
      </div>
    </aside>
    <main className="flex-1 overflow-y-auto">
      <header className="bg-white shadow-sm px-8 py-5 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
          {processing && (
            <Loader className="animate-spin text-blue-600" size={20} />
          )}
        </div>
      </header>
      <div className="p-8 max-w-7xl mx-auto">{children}</div>
    </main>
  </div>
);

// --- APP PRINCIPAL ---

export default function App() {
  const [view, setView] = useState("login");
  const [userAuth, setUserAuth] = useState(null);
  const [appUser, setAppUser] = useState(null);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  const [loginData, setLoginData] = useState({
    identifier: "",
    password: "",
    type: "admin",
  });
  const [selectedClient, setSelectedClient] = useState(null);
  const [showAddClient, setShowAddClient] = useState(false);
  const [showAddEval, setShowAddEval] = useState(false);
  const [showCharts, setShowCharts] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [refTableModal, setRefTableModal] = useState({
    isOpen: false,
    type: "",
    title: "",
  });

  const fileInputRef = useRef(null);
  const [clientForm, setClientForm] = useState({
    name: "",
    phone: "",
    dob: "",
    gender: "Masculino",
    height: "",
    password: "",
  });
  const [newEval, setNewEval] = useState({
    weight: "",
    bmi: "",
    fat: "",
    muscle: "",
    rmr: "",
    metabolicAge: "",
    visceralFat: "",
    photo: "",
  });

  // Autenticación inicial
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (
          typeof __initial_auth_token !== "undefined" &&
          __initial_auth_token
        ) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Error de autenticación:", error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUserAuth);
    return () => unsubscribe();
  }, []);

  // Escucha de datos de Firestore
  useEffect(() => {
    if (!userAuth) return;
    const q = query(
      collection(db, "artifacts", appId, "public", "data", "clients"),
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const clientsData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setClients(clientsData);
        setLoading(false);

        // Actualización en tiempo real para vista cliente
        if (appUser && appUser.role === "client") {
          const freshData = clientsData.find((c) => c.id === appUser.id);
          if (freshData) setAppUser((prev) => ({ ...prev, ...freshData }));
        }
      },
      (err) => {
        console.error("Error de Firestore:", err);
        setLoading(false);
      },
    );
    return () => unsubscribe();
  }, [userAuth, appUser?.id]);

  // Actualizar cliente seleccionado si cambian los datos globales
  useEffect(() => {
    if (selectedClient) {
      const updated = clients.find((c) => c.id === selectedClient.id);
      if (updated) setSelectedClient(updated);
    }
  }, [clients]);

  // Preparación de datos para gráficas
  const chartData = useMemo(() => {
    const target = view === "admin" ? selectedClient : appUser;
    if (!target || !target.evaluations) return [];

    return [...target.evaluations].reverse().map((ev) => ({
      date: ev.date,
      weight: parseFloat(ev.weight) || 0,
      bmi: parseFloat(ev.bmi) || 0,
      fat: parseFloat(ev.fat) || 0,
      muscle: parseFloat(ev.muscle) || 0,
      visceral: parseInt(ev.visceralFat) || 0,
    }));
  }, [selectedClient, appUser, view]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (loginData.type === "admin") {
      if (loginData.identifier === "admin" && loginData.password === "admin") {
        setAppUser({ name: "Administrador", role: "admin" });
        setView("admin");
      } else alert("Credenciales incorrectas");
    } else {
      const client = clients.find(
        (c) =>
          c.phone === loginData.identifier && c.password === loginData.password,
      );
      if (client) {
        setAppUser({ ...client, role: "client" });
        setView("client");
      } else alert("Cliente no encontrado");
    }
  };

  const logout = () => {
    setAppUser(null);
    setView("login");
    setSelectedClient(null);
    setShowCharts(false);
  };

  const handleSaveClient = async (e) => {
    e.preventDefault();
    setProcessing(true);
    try {
      await addDoc(
        collection(db, "artifacts", appId, "public", "data", "clients"),
        {
          ...clientForm,
          evaluations: [],
          createdAt: new Date().toISOString(),
        },
      );
      setShowAddClient(false);
      setClientForm({
        name: "",
        phone: "",
        dob: "",
        gender: "Masculino",
        height: "",
        password: "",
      });
    } catch (error) {
      console.error(error);
    } finally {
      setProcessing(false);
    }
  };

  const handleAddEvaluation = async (e) => {
    e.preventDefault();
    if (!selectedClient) return;
    setProcessing(true);
    try {
      const evaluation = {
        date: new Date().toISOString().split("T")[0],
        ...newEval,
      };
      const newEvaluations = [
        evaluation,
        ...(selectedClient.evaluations || []),
      ];
      const clientRef = doc(
        db,
        "artifacts",
        appId,
        "public",
        "data",
        "clients",
        selectedClient.id,
      );
      await updateDoc(clientRef, { evaluations: newEvaluations });
      setShowAddEval(false);
      setNewEval({
        weight: "",
        bmi: "",
        fat: "",
        muscle: "",
        rmr: "",
        metabolicAge: "",
        visceralFat: "",
        photo: "",
      });
    } catch (error) {
      console.error(error);
    } finally {
      setProcessing(false);
    }
  };

  const openReferenceTable = (category) => {
    const titles = {
      IMC: "Rango IMC (OMS)",
      FAT_MALE: "% Grasa Corporal (Hombres)",
      FAT_FEMALE: "% Grasa Corporal (Mujeres)",
      MUSCLE_MALE: "% Masa Muscular (Hombres)",
      MUSCLE_FEMALE: "% Masa Muscular (Mujeres)",
      VISCERAL: "Niveles de Grasa Visceral",
    };
    setRefTableModal({
      isOpen: true,
      type: category.type,
      title: titles[category.type] || "Tabla Referencial",
    });
  };

  if (loading)
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-blue-50">
        <Loader className="w-12 h-12 text-blue-600 animate-spin mb-4" />
        <p className="text-blue-800 font-medium animate-pulse">
          Cargando plataforma...
        </p>
      </div>
    );

  // --- VISTAS ---

  if (view === "login")
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-0 overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300">
          <div className="bg-blue-600 p-8 text-center text-white">
            <Activity className="w-12 h-12 mx-auto mb-2" />
            <h1 className="text-2xl font-bold">HealthTracker Cloud</h1>
            <p className="text-blue-100 text-sm mt-1 opacity-80">
              Gestión de Salud en Tiempo Real
            </p>
          </div>
          <div className="p-8">
            <div className="flex bg-gray-100 rounded-lg p-1 mb-6">
              <button
                onClick={() => setLoginData({ ...loginData, type: "admin" })}
                className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${loginData.type === "admin" ? "bg-white shadow text-blue-600" : "text-gray-500"}`}
              >
                Admin
              </button>
              <button
                onClick={() => setLoginData({ ...loginData, type: "client" })}
                className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${loginData.type === "client" ? "bg-white shadow text-blue-600" : "text-gray-500"}`}
              >
                Cliente
              </button>
            </div>
            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                label={loginData.type === "admin" ? "Usuario" : "Teléfono"}
                value={loginData.identifier}
                onChange={(e) =>
                  setLoginData({ ...loginData, identifier: e.target.value })
                }
                placeholder={
                  loginData.type === "admin" ? "admin" : "Ej: 999000111"
                }
              />
              <Input
                label="Contraseña"
                type="password"
                value={loginData.password}
                onChange={(e) =>
                  setLoginData({ ...loginData, password: e.target.value })
                }
                placeholder="••••••••"
              />
              <Button type="submit" className="w-full py-3 mt-2">
                Ingresar al Panel
              </Button>
            </form>
            <p className="text-center text-xs text-gray-400 mt-6 italic">
              © 2024 HealthCloud System - v3.0.0
            </p>
          </div>
        </Card>
      </div>
    );

  // Vista Expediente (Admin) o Perfil (Cliente)
  if (view === "client" || (view === "admin" && selectedClient)) {
    const current = view === "admin" ? selectedClient : appUser;
    const evals = current.evaluations || [];
    const age = calculateAge(current.dob);

    return (
      <DashboardLayout
        title={view === "admin" ? `Expediente: ${current.name}` : "Mi Progreso"}
        user={appUser}
        onLogout={logout}
        showBack={view === "admin"}
        onBack={() => {
          setSelectedClient(null);
          setShowCharts(false);
        }}
        processing={processing}
      >
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-gray-800">
                  {current.name}
                </h2>
                {age && (
                  <span className="bg-indigo-50 text-indigo-600 px-3 py-0.5 rounded-full text-xs font-bold">
                    {age} años
                  </span>
                )}
              </div>
              <p className="text-gray-500 mt-1 font-medium flex items-center gap-2">
                <Phone size={14} /> {current.phone} • <Scale size={14} />{" "}
                {current.height} cm • {current.gender}
              </p>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <Button
                variant={showCharts ? "primary" : "outline"}
                onClick={() => setShowCharts(!showCharts)}
                className="flex-1 md:flex-none"
              >
                {showCharts ? <Clipboard size={18} /> : <ChartIcon size={18} />}
                {showCharts ? "Historial" : "Gráficas"}
              </Button>
              {view === "admin" && (
                <Button
                  onClick={() => setShowAddEval(true)}
                  className="flex-1 md:flex-none"
                >
                  <PlusCircle size={18} /> Nueva Evaluación
                </Button>
              )}
            </div>
          </div>

          {showCharts ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in zoom-in duration-300">
              {/* Gráfica Peso e IMC */}
              <Card className="h-[400px] flex flex-col">
                <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
                  <Scale size={18} className="text-blue-500" /> Evolución de
                  Peso e IMC
                </h3>
                <div className="flex-1 min-h-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#f0f0f0"
                      />
                      <XAxis dataKey="date" fontSize={10} tickMargin={10} />
                      <YAxis fontSize={10} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "12px",
                          border: "none",
                          boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                        }}
                      />
                      <Legend iconType="circle" />
                      <Line
                        type="monotone"
                        dataKey="weight"
                        name="Peso (kg)"
                        stroke="#2563eb"
                        strokeWidth={3}
                        dot={{ r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="bmi"
                        name="IMC"
                        stroke="#9333ea"
                        strokeWidth={3}
                        dot={{ r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Gráfica Grasa vs Músculo */}
              <Card className="h-[400px] flex flex-col">
                <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
                  <Activity size={18} className="text-green-500" /> Grasa vs
                  Músculo %
                </h3>
                <div className="flex-1 min-h-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#f0f0f0"
                      />
                      <XAxis dataKey="date" fontSize={10} tickMargin={10} />
                      <YAxis fontSize={10} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "12px",
                          border: "none",
                          boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                        }}
                      />
                      <Legend iconType="circle" />
                      <Line
                        type="monotone"
                        dataKey="fat"
                        name="% Grasa"
                        stroke="#ef4444"
                        strokeWidth={3}
                        dot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="muscle"
                        name="% Músculo"
                        stroke="#10b981"
                        strokeWidth={3}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Gráfica Grasa Visceral */}
              <Card className="h-[350px] flex flex-col lg:col-span-2">
                <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
                  <Zap size={18} className="text-orange-500" /> Tendencia de
                  Grasa Visceral
                </h3>
                <div className="flex-1 min-h-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#f0f0f0"
                      />
                      <XAxis dataKey="date" fontSize={10} tickMargin={10} />
                      <YAxis fontSize={10} domain={[0, "dataMax + 2"]} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "12px",
                          border: "none",
                          boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                        }}
                      />
                      <Line
                        type="stepAfter"
                        dataKey="visceral"
                        name="Nivel Visceral"
                        stroke="#f97316"
                        strokeWidth={3}
                        dot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          ) : (
            <Card className="p-0 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 font-bold text-gray-800 flex items-center justify-between bg-gray-50/30">
                <span className="flex items-center gap-2">
                  <Clipboard size={18} className="text-blue-600" /> Historial de
                  Diagnósticos
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 text-[10px] text-gray-500 uppercase font-bold">
                    <tr>
                      <th className="p-4 text-left">Fecha</th>
                      <th className="p-4 text-left">Peso / IMC</th>
                      <th className="p-4 text-left">Grasa %</th>
                      <th className="p-4 text-left">Músculo %</th>
                      <th className="p-4 text-left">Visceral</th>
                      <th className="p-4 text-left">Metabolismo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {evals.map((ev, i) => (
                      <tr
                        key={i}
                        className="text-sm hover:bg-blue-50/30 transition-colors"
                      >
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            {ev.photo && (
                              <img
                                src={ev.photo}
                                className="w-8 h-8 rounded-lg object-cover shadow-sm border"
                              />
                            )}
                            <span className="font-semibold text-gray-700">
                              {ev.date}
                            </span>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="text-xs text-gray-400 font-bold">
                            {ev.weight} kg
                          </div>
                          <div className="font-bold text-gray-900">
                            {ev.bmi}
                          </div>
                          <Badge
                            category={getIMCCategory(ev.bmi)}
                            onClick={openReferenceTable}
                          />
                        </td>
                        <td className="p-4">
                          <div className="font-bold text-gray-900">
                            {ev.fat}%
                          </div>
                          <Badge
                            category={getFatCategory(ev.fat, current.gender)}
                            onClick={openReferenceTable}
                          />
                        </td>
                        <td className="p-4">
                          <div className="font-bold text-gray-900">
                            {ev.muscle}%
                          </div>
                          <Badge
                            category={getMuscleCategory(
                              ev.muscle,
                              current.gender,
                            )}
                            onClick={openReferenceTable}
                          />
                        </td>
                        <td className="p-4">
                          <div className="font-bold text-gray-900">
                            {ev.visceralFat}
                          </div>
                          <Badge
                            category={getVisceralCategory(ev.visceralFat)}
                            onClick={openReferenceTable}
                          />
                        </td>
                        <td className="p-4">
                          <div className="flex flex-col gap-1">
                            <span className="flex items-center gap-1 text-[11px] text-blue-600 font-bold">
                              <Zap size={11} /> {ev.rmr || "--"} kcal
                            </span>
                            <span className="flex items-center gap-1 text-[11px] text-orange-600 font-bold">
                              <Clock size={11} /> {ev.metabolicAge || "--"} años
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {evals.length === 0 && (
                  <div className="p-12 text-center text-gray-400">
                    Sin registros de evaluaciones aún.
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* Modal de Tablas de Referencia */}
        <Modal
          isOpen={refTableModal.isOpen}
          onClose={() => setRefTableModal({ ...refTableModal, isOpen: false })}
          title={refTableModal.title}
        >
          <div className="space-y-1">
            <div className="grid grid-cols-2 text-[10px] uppercase font-bold text-gray-400 mb-2 px-3">
              <span>Rango</span>
              <span>Interpretación</span>
            </div>
            {refTableModal.type &&
              REFERENCE_TABLES[refTableModal.type].map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-2 items-center p-3 rounded-xl border border-gray-50 hover:bg-gray-50 transition-colors"
                >
                  <span className="font-bold text-gray-700">{row.range}</span>
                  <span
                    className={`text-center py-1 rounded-lg text-xs font-bold ${row.color}`}
                  >
                    {row.label}
                  </span>
                </div>
              ))}
          </div>
        </Modal>

        {/* Modal Nueva Evaluación */}
        {showAddEval && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-2xl max-h-[95vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-center mb-6 sticky top-0 bg-white z-10 py-2 border-b">
                <h3 className="text-xl font-bold">Nueva Evaluación Física</h3>
                <button
                  onClick={() => setShowAddEval(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-all"
                >
                  <X />
                </button>
              </div>
              <form
                onSubmit={handleAddEvaluation}
                className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4"
              >
                <Input
                  label="Peso (kg)"
                  type="number"
                  step="0.1"
                  required
                  value={newEval.weight}
                  onChange={(e) =>
                    setNewEval({ ...newEval, weight: e.target.value })
                  }
                />
                <Input
                  label="IMC"
                  type="number"
                  step="0.1"
                  required
                  value={newEval.bmi}
                  onChange={(e) =>
                    setNewEval({ ...newEval, bmi: e.target.value })
                  }
                />
                <Input
                  label="% Grasa Corporal"
                  type="number"
                  step="0.1"
                  value={newEval.fat}
                  onChange={(e) =>
                    setNewEval({ ...newEval, fat: e.target.value })
                  }
                />
                <Input
                  label="% Masa Muscular"
                  type="number"
                  step="0.1"
                  value={newEval.muscle}
                  onChange={(e) =>
                    setNewEval({ ...newEval, muscle: e.target.value })
                  }
                />
                <Input
                  label="Nivel Grasa Visceral"
                  type="number"
                  value={newEval.visceralFat}
                  onChange={(e) =>
                    setNewEval({ ...newEval, visceralFat: e.target.value })
                  }
                />

                <div className="bg-blue-50/50 p-4 rounded-xl space-y-4 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 border border-blue-100">
                  <div className="md:col-span-2 text-blue-800 font-bold text-sm flex items-center gap-2">
                    <Zap size={16} /> Metabolismo y Energía
                  </div>
                  <Input
                    label="Tasa Metabólica (kcal)"
                    type="number"
                    value={newEval.rmr}
                    onChange={(e) =>
                      setNewEval({ ...newEval, rmr: e.target.value })
                    }
                  />
                  <Input
                    label="Edad Metabólica (años)"
                    type="number"
                    value={newEval.metabolicAge}
                    onChange={(e) =>
                      setNewEval({ ...newEval, metabolicAge: e.target.value })
                    }
                  />
                </div>

                <div className="col-span-1 md:col-span-2">
                  <label className="block text-sm font-semibold mb-2">
                    Foto de progreso (opcional)
                  </label>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current.click()}
                      className="px-4 py-3 border-2 border-dashed border-gray-200 rounded-xl hover:bg-gray-50 hover:border-blue-300 flex items-center gap-2 text-gray-500 w-full justify-center transition-all"
                    >
                      <Upload size={18} />{" "}
                      {newEval.photo ? "Cambiar Foto" : "Subir Imagen"}
                    </button>
                    {newEval.photo && (
                      <img
                        src={newEval.photo}
                        className="w-16 h-16 rounded-xl object-cover border-2 border-blue-200 shadow-sm"
                        alt="Preview"
                      />
                    )}
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () =>
                            setNewEval({ ...newEval, photo: reader.result });
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </div>
                </div>
                <div className="col-span-1 md:col-span-2 flex gap-3 mt-6">
                  <Button
                    variant="secondary"
                    className="flex-1 py-3"
                    onClick={() => setShowAddEval(false)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    variant="success"
                    className="flex-1 py-3"
                    disabled={processing}
                  >
                    Guardar Datos
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        )}
      </DashboardLayout>
    );
  }

  // Dashboard de Administrador (Lista de Clientes)
  return (
    <DashboardLayout
      title="Panel de Gestión"
      user={appUser}
      onLogout={logout}
      processing={processing}
    >
      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            size={18}
          />
          <input
            type="text"
            placeholder="Buscar clientes por nombre o teléfono..."
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-blue-500 shadow-sm transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Button
          onClick={() => setShowAddClient(true)}
          className="py-3 px-6 shadow-md"
        >
          <PlusCircle size={20} /> Nuevo Registro
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {clients
          .filter(
            (c) =>
              c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
              c.phone.includes(searchQuery),
          )
          .map((c) => {
            const last = c.evaluations?.[0] || {};
            return (
              <Card
                key={c.id}
                onClick={() => setSelectedClient(c)}
                className="group relative border-2 border-transparent hover:border-blue-400 overflow-hidden transition-all duration-300 hover:-translate-y-1 bg-white"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-700 text-white flex items-center justify-center font-bold text-lg shadow-lg transform group-hover:scale-110 transition-transform">
                    {c.name.charAt(0)}
                  </div>
                  <ChevronRight className="text-gray-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="font-bold text-gray-800 text-lg group-hover:text-blue-700 truncate">
                  {c.name}
                </h3>
                <p className="text-sm text-gray-400 font-medium mb-4">
                  {c.phone}
                </p>
                <div className="pt-4 border-t flex justify-between items-center">
                  <div className="space-y-1">
                    <p className="text-[10px] text-gray-400 uppercase font-black tracking-wider">
                      Último IMC
                    </p>
                    <p className="font-black text-blue-600">
                      {last.bmi ? `${last.bmi}` : "--"}
                    </p>
                  </div>
                  {last.bmi && (
                    <Badge
                      category={getIMCCategory(last.bmi)}
                      onClick={() => setSelectedClient(c)}
                    />
                  )}
                </div>
              </Card>
            );
          })}
      </div>

      {/* Modal Agregar Cliente */}
      {showAddClient && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md shadow-2xl animate-in zoom-in duration-200">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2 border-b pb-4">
              <User className="text-blue-600" /> Nuevo Cliente
            </h3>
            <form onSubmit={handleSaveClient} className="space-y-4">
              <Input
                label="Nombre Completo"
                required
                value={clientForm.name}
                onChange={(e) =>
                  setClientForm({ ...clientForm, name: e.target.value })
                }
                placeholder="Ej: Juan Pérez"
              />
              <Input
                label="Teléfono / Usuario"
                required
                value={clientForm.phone}
                onChange={(e) =>
                  setClientForm({ ...clientForm, phone: e.target.value })
                }
                placeholder="Ej: 987654321"
              />
              <Input
                label="Fecha de Nacimiento"
                type="date"
                value={clientForm.dob}
                onChange={(e) =>
                  setClientForm({ ...clientForm, dob: e.target.value })
                }
              />
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Estatura (cm)"
                  type="number"
                  required
                  value={clientForm.height}
                  onChange={(e) =>
                    setClientForm({ ...clientForm, height: e.target.value })
                  }
                  placeholder="175"
                />
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Sexo
                  </label>
                  <select
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    value={clientForm.gender}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, gender: e.target.value })
                    }
                  >
                    <option value="Masculino">Masculino</option>
                    <option value="Femenino">Femenino</option>
                  </select>
                </div>
              </div>
              <Input
                label="Contraseña para el cliente"
                type="password"
                required
                value={clientForm.password}
                onChange={(e) =>
                  setClientForm({ ...clientForm, password: e.target.value })
                }
                placeholder="Ej: 123456"
              />
              <div className="flex gap-3 pt-4">
                <Button
                  variant="secondary"
                  className="flex-1 py-3"
                  onClick={() => setShowAddClient(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="flex-1 py-3"
                  disabled={processing}
                >
                  Confirmar Registro
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}
