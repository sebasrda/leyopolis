"use client";

import { useEffect, useRef, useState } from "react";
import { 
  Building2,
  BookOpen,
  LayoutDashboard,
  Library,
  Users,
  Settings,
  LogOut,
  Search,
  Menu,
  ChevronLeft,
  GraduationCap,
  MessageSquare,
  BarChart3,
  Sparkles,
  Bot,
  Crown,
  Flame,
  Target,
  HelpCircle,
  BookMarked,
  ShieldCheck,
  ExternalLink,
  Wrench
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import dynamic from 'next/dynamic';
import { LanguageSelector } from "@/components/i18n/LanguageSelector";
import HelpModal from "@/components/dashboard/HelpModal";
import { DemoBanner } from "@/components/dashboard/DemoBanner";
import BottomNav from "@/components/dashboard/BottomNav";
import { useGamification } from "@/context/GamificationContext";

const FloatingAiTutor = dynamic(() => import("@/components/dashboard/FloatingAiTutor").then((m) => m.FloatingAiTutor), {
  ssr: false,
});

const GestureMenuNavigator = dynamic(
  () => import("@/components/dashboard/GestureMenuNavigator").then((m) => m.GestureMenuNavigator),
  { ssr: false }
);

// Student sidebar
const studentItems = [
  { icon: LayoutDashboard, label: "Inicio", href: "/dashboard" },
  { icon: Library, label: "Biblioteca", href: "/dashboard/library" },
  { icon: BookOpen, label: "Mis Aventuras", href: "/dashboard/my-readings" },
  { icon: Target, label: "Panel", href: "/dashboard/estudiante" },
  { icon: BarChart3, label: "Progreso", href: "/dashboard/progress" },
  { icon: MessageSquare, label: "Comunidad", href: "/dashboard/community" },
];

// Teacher sidebar
const teacherItems = [
  { type: "header", label: "Menú Principal" },
  { icon: LayoutDashboard, label: "Inicio", href: "/dashboard" },
  { icon: Library, label: "Biblioteca", href: "/dashboard/library" },
  { icon: BookOpen, label: "Mis Lecturas", href: "/dashboard/my-readings" },
  { type: "header", label: "Herramientas Docente" },
  { icon: GraduationCap, label: "Panel Profesor", href: "/dashboard/profesor" },
  { icon: Bot, label: "IA Docente", href: "/dashboard/profesor/ai-tools" },
  { icon: Sparkles, label: "Generador Quiz", href: "/dashboard/profesor/generador" },
  { icon: Users, label: "Mis Clases", href: "/dashboard/classes" },
  { icon: ShieldCheck, label: "Respuestas Quiz", href: "/dashboard/admin/answers" },
  { icon: MessageSquare, label: "Comunidad", href: "/dashboard/community" },
];

// Coordinator sidebar
const coordinatorItems = [
  { type: "header", label: "Menú Principal" },
  { icon: LayoutDashboard, label: "Inicio", href: "/dashboard" },
  { icon: Library, label: "Biblioteca", href: "/dashboard/library" },
  { type: "header", label: "Coordinación" },
  { icon: BarChart3, label: "Panel Coordinador", href: "/dashboard/coordinador" },
  { icon: GraduationCap, label: "Vista Profesor", href: "/dashboard/profesor" },
  { icon: Bot, label: "IA Docente", href: "/dashboard/profesor/ai-tools" },
  { icon: Users, label: "Mis Clases", href: "/dashboard/classes" },
  { icon: ShieldCheck, label: "Respuestas Quiz", href: "/dashboard/admin/answers" },
];

// School Admin sidebar
const adminItems = [
  { type: "header", label: "Menú Principal" },
  { icon: LayoutDashboard, label: "Inicio", href: "/dashboard" },
  { icon: Library, label: "Biblioteca", href: "/dashboard/library" },
  { type: "header", label: "Administración" },
  { icon: Building2, label: "Mi Colegio", href: "/dashboard/admin" },
  { icon: Users, label: "Usuarios", href: "/dashboard/admin/users" },
  { icon: GraduationCap, label: "Clases y Docentes", href: "/dashboard/admin/classes" },
  { icon: BookMarked, label: "Licencias", href: "/dashboard/admin/licenses" },
  { icon: ShieldCheck, label: "Respuestas Quiz", href: "/dashboard/admin/answers" },
];

// Super Admin sidebar
const superAdminItems = [
  { type: "header", label: "Menú Principal" },
  { icon: LayoutDashboard, label: "Inicio", href: "/dashboard" },
  { icon: Library, label: "Biblioteca", href: "/dashboard/library" },
  { icon: BookOpen, label: "Mis Lecturas", href: "/dashboard/my-readings" },
  { type: "header", label: "Control Global" },
  { icon: Crown, label: "Súper Admin", href: "/dashboard/superadmin" },
  { icon: Library, label: "Gestión Libros BBDD", href: "/dashboard/admin/books" },
  { icon: ShieldCheck, label: "Respuestas Quiz", href: "/dashboard/admin/answers" },
  { icon: Users, label: "Todos los Usuarios", href: "/dashboard/admin/users" },
  { icon: BookMarked, label: "Licencias", href: "/dashboard/superadmin/licenses" },
  { icon: BarChart3, label: "Métricas Reales", href: "/dashboard/admin/stats" },
  { icon: Settings, label: "Plataforma", href: "/dashboard/admin/settings" },
  { icon: Sparkles, label: "Traducir Unidades", href: "/dashboard/superadmin/traducir" },
];

// Level name helper — 50-level rank curve grouped in tiers of ~5 with a
// distinctive title at every milestone (10, 20, 30, 40, 50).
function getLevelName(level: number): string {
  const names: Record<number, string> = {
    1: "Principiante",   2: "Aprendiz",        3: "Lector",          4: "Explorador",     5: "Aventurero",
    6: "Sabio",          7: "Curioso",         8: "Maestro",         9: "Legendario",     10: "Leyenda",
    11: "Cronista",      12: "Erudito",        13: "Bibliófilo",     14: "Narrador",      15: "Historiador",
    16: "Visionario",    17: "Filósofo",       18: "Arcano",         19: "Centinela",     20: "Gran Maestro",
    21: "Centinela Mayor", 22: "Estratega",    23: "Cartógrafo",     24: "Alquimista",    25: "Iluminado",
    26: "Vidente",       27: "Hechicero",      28: "Druida",         29: "Custodio",      30: "Sabio Mayor",
    31: "Templario",     32: "Embajador",      33: "Profeta",        34: "Conquistador",  35: "Mariscal",
    36: "Arcángel",      37: "Titán",          38: "Sumo Sabio",     39: "Mítico",        40: "Semidios",
    41: "Forjador",      42: "Astral",         43: "Crónico",        44: "Eterno",        45: "Trascendente",
    46: "Soberano",      47: "Olímpico",       48: "Monarca Eterno", 49: "Cósmico",       50: "Inmortal",
  };
  return names[level] || `Nivel ${level}`;
}

import { LEVEL_THRESHOLDS } from "@/context/GamificationContext";

export default function DashboardLayout({ children, serverXp, serverLevel, serverStreak }: { children: React.ReactNode; serverXp?: number; serverLevel?: number; serverStreak?: number }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [gestureHighlightIdx, setGestureHighlightIdx] = useState<number | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [stableRole, setStableRole] = useState<string | null>(null);
  const role = session?.user?.role || stableRole || "STUDENT";
  const [searchQuery, setSearchQuery] = useState("");
  const { progress, levelUpNotice, clearLevelUp } = useGamification();

  // Direct XP fetch — bypasses GamificationContext as failsafe
  const [directXp, setDirectXp] = useState<number | null>(null);
  const [directLevel, setDirectLevel] = useState<number | null>(null);
  const [directStreak, setDirectStreak] = useState<number | null>(null);

  useEffect(() => {
    // Read server-injected data first (instant, no fetch)
    const serverData = (window as any).__SERVER_PROGRESS__;
    if (serverData && typeof serverData.xp === 'number') {
      setDirectXp(serverData.xp);
      setDirectLevel(serverData.level);
      setDirectStreak(serverData.streak);
    }

    if (status !== "authenticated") return;
    const fetchDirect = async () => {
      try {
        const res = await fetch(`/api/user/progress?_=${Date.now()}`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' }
        });
        if (res.ok) {
          const data = await res.json();
          if (typeof data.xp === 'number') setDirectXp(data.xp);
          if (typeof data.level === 'number') setDirectLevel(data.level);
          if (typeof data.streak === 'number') setDirectStreak(data.streak);
        }
      } catch (e) { console.error('[Sidebar] XP fetch fail:', e); }
    };
    fetchDirect();
    const iv = setInterval(fetchDirect, 15000);
    return () => clearInterval(iv);
  }, [status]);

  // Priority: live client fetch > server props > context > defaults
  const displayXp = directXp ?? (serverXp && serverXp > 0 ? serverXp : null) ?? progress.xp;
  const displayLevel = directLevel ?? (serverLevel && serverLevel > 0 ? serverLevel : null) ?? progress.level;
  const displayStreak = directStreak ?? (serverStreak && serverStreak > 0 ? serverStreak : null) ?? progress.streakDays;

  useEffect(() => {
    const nextRole = session?.user?.role as any;
    if (nextRole && nextRole !== stableRole) {
      setStableRole(nextRole);
    }
  }, [session?.user?.role, stableRole]);

  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [togglingMaintenance, setTogglingMaintenance] = useState(false);

  useEffect(() => {
    if (role !== "SUPERADMIN") return;
    let cancelled = false;
    fetch(`/api/superadmin/maintenance?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setMaintenanceMode(data.enabled === true);
      })
      .catch(() => {});

    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<boolean>).detail;
      if (typeof detail === "boolean") setMaintenanceMode(detail);
    };
    window.addEventListener("maintenance-mode-changed", onSync);
    return () => {
      cancelled = true;
      window.removeEventListener("maintenance-mode-changed", onSync);
    };
  }, [role]);

  const handleToggleMaintenance = async () => {
    if (role !== "SUPERADMIN" || togglingMaintenance) return;
    setTogglingMaintenance(true);
    try {
      const res = await fetch("/api/superadmin/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !maintenanceMode }),
      });
      if (res.ok) {
        const data = await res.json();
        const enabled = data?.enabled === true;
        setMaintenanceMode(enabled);
        window.dispatchEvent(new CustomEvent("maintenance-mode-changed", { detail: enabled }));
      }
    } catch {
      // ignore
    } finally {
      setTogglingMaintenance(false);
    }
  };

  // ── Global search: live dropdown ────────────────────────────────
  const [searchResults, setSearchResults] = useState<Array<{ id: string; title: string; author: string; coverImage: string | null }>>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  // Debounced fetch as the user types
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    const handle = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=8`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setSearchResults(Array.isArray(data.books) ? data.books : []);
          setSearchOpen(true);
        }
      } catch {
        /* network errors are fine for live search */
      } finally {
        setSearching(false);
      }
    }, 250);
    return () => clearTimeout(handle);
  }, [searchQuery]);

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchQuery.trim()) {
      router.push(`/dashboard/library?search=${encodeURIComponent(searchQuery)}`);
      setSearchOpen(false);
    }
    if (e.key === "Escape") {
      setSearchOpen(false);
    }
  };

  // Select sidebar items based on role
  let items: any[] = studentItems;
  if (role === "SUPERADMIN") {
    items = superAdminItems;
  } else if (role === "ADMIN") {
    items = adminItems;
  } else if (role === "COORDINATOR") {
    items = coordinatorItems;
  } else if (role === "TEACHER") {
    items = teacherItems;
  }

  // Items navigable by gesture (no section headers)
  const gestureNavItems = items
    .filter((i: any) => i.href && !i.type)
    .map((i: any) => ({ label: i.label, href: i.href }));

  const isStudent = role === "STUDENT";
  
  const roleTranslations: Record<string, string> = {
    STUDENT: "Estudiante",
    TEACHER: "Docente",
    COORDINATOR: "Coordinador",
    ADMIN: "Administrador de Colegio",
    SUPERADMIN: "Súper Administrador"
  };
  const translatedRole = roleTranslations[role] || role;

  const firstName = session?.user?.name ? session.user.name.split(" ")[0].toLowerCase() : "";
  const isFemale = firstName.endsWith("a");
  const defaultAvatar = isFemale ? "/images/avatars/girl.png" : "/images/avatars/boy.png";

  // EduNomad SSO detection
  const isFromEdunomad = (session?.user as any)?.ssoSource === "edunomad";
  const edunomadBase = process.env.NEXT_PUBLIC_EDUNOMAD_FRONTEND_URL || "https://colegiovirtus.vercel.app";
  const edunomadUrl = isStudent ? `${edunomadBase}/student` : `${edunomadBase}/teacher`;

  // XP progress within current level — using DIRECT fetched values
  const currentLevelXp = LEVEL_THRESHOLDS[Math.min(displayLevel - 1, LEVEL_THRESHOLDS.length - 1)] || 0;
  const nextLevelXp = LEVEL_THRESHOLDS[Math.min(displayLevel, LEVEL_THRESHOLDS.length - 1)] || currentLevelXp + 500;
  const xpInLevel = displayXp - currentLevelXp;
  const xpNeeded = nextLevelXp - currentLevelXp;
  const xpPercent = xpNeeded > 0 ? Math.min(100, Math.round((xpInLevel / xpNeeded) * 100)) : 100;

  return (
    <div className="flex h-screen bg-[#0d1117] overflow-hidden">
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside 
        className={cn(
          "bg-[#0f1623] border-r border-white/5 text-white transition-all duration-300 flex flex-col",
          collapsed ? "w-20" : "w-64",
          "fixed inset-y-0 left-0 z-50 md:static",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        {/* Logo */}
        <div className="p-5 flex items-center justify-between border-b border-white/5">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 flex items-center justify-center overflow-hidden rounded-lg bg-white shadow-sm">
                <img src="/leyopolis-next.jpg" alt="Leyópolis Logo" className="h-full w-full object-contain" />
              </div>
              <span className="text-lg font-bold tracking-tight text-white">LEYÓPOLIS</span>
            </div>
          )}
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setCollapsed(!collapsed)}
            className="text-slate-400 hover:text-white hover:bg-card/10 rounded-lg"
          >
            {collapsed ? <Menu className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
          </Button>
        </div>

        {/* User Profile Block */}
        {!collapsed && (
          <div className="px-4 py-4 border-b border-white/5">
            <div className="flex items-center gap-3 mb-3">
              <Avatar className="h-10 w-10 ring-2 ring-indigo-500/40">
                <AvatarImage src={session?.user?.image || defaultAvatar} />
                <AvatarFallback className="bg-indigo-600 text-white text-sm font-bold">
                  {session?.user?.name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                {status === "loading" ? (
                  <div className="space-y-2 py-1">
                    <div className="h-3 w-20 bg-white/10 animate-pulse rounded" />
                    <div className="h-2 w-14 bg-white/5 animate-pulse rounded" />
                  </div>
                ) : (
                  <>
                    <p className="text-sm font-semibold text-white truncate">
                      {session?.user?.name || "Invitado"}
                    </p>
                    <p className="text-xs text-slate-400">{translatedRole}</p>
                  </>
                )}
              </div>
            </div>

            {/* Level + XP */}
            <div className="bg-card/5 rounded-xl p-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-indigo-300">
                  Nivel {displayLevel} · {getLevelName(displayLevel)}
                </span>
                <span className="text-xs text-slate-400">{displayXp} XP</span>
              </div>
              <div className="w-full bg-card/10 rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-600 to-violet-500 rounded-full transition-all duration-700"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-[10px] text-muted-foreground">{xpInLevel} / {xpNeeded} XP</span>
                <span className="text-[10px] text-muted-foreground">{xpPercent}%</span>
              </div>
            </div>
          </div>
        )}

        {/* Collapsed avatar */}
        {collapsed && (
          <div className="px-3 py-3 flex justify-center border-b border-white/5">
            <Avatar className="h-9 w-9 ring-2 ring-indigo-500/40">
              <AvatarImage src={session?.user?.image || defaultAvatar} />
              <AvatarFallback className="bg-indigo-600 text-white text-xs font-bold">
                {session?.user?.name?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {items.map((item: any, idx) => {
            if (item.type === "header") {
              return !collapsed ? (
                <div key={item.label + idx} className="px-3 pt-5 pb-2">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.15em]">{item.label}</p>
                </div>
              ) : (
                <div key={item.label + idx} className="h-px bg-white/5 my-4 mx-2" />
              );
            }

            const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const isGestureHighlighted = gestureHighlightIdx !== null && gestureNavItems[gestureHighlightIdx]?.href === item.href;
            return (
              <Link
                key={item.href + item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group",
                  isActive
                    ? "bg-[#311A4D] text-[#D8B4FE] border border-[#D8B4FE]/20"
                    : isGestureHighlighted
                    ? "bg-purple-500/10 text-white ring-1 ring-purple-500/50"
                    : "text-slate-400 hover:text-white hover:bg-card/5"
                )}
              >
                <item.icon className={cn("h-4.5 w-4.5 shrink-0", isActive ? "text-[#D8B4FE]" : "text-muted-foreground group-hover:text-slate-300")} style={{ height: '18px', width: '18px' }} />
                {!collapsed && <span className="font-medium text-sm">{item.label}</span>}
                {!collapsed && isActive && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#D8B4FE]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Section */}
        <div className="px-3 pb-4 space-y-0.5 border-t border-white/5 pt-3">
          {/* Streak Widget (students only) */}
          {isStudent && !collapsed && (
            <div className="mx-0 mb-3 bg-gradient-to-br from-orange-500/10 to-amber-500/10 border border-orange-500/20 rounded-xl p-3">
              <p className="text-xs text-orange-300/70 font-medium mb-0.5">Racha actual</p>
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-orange-400" />
                <span className="text-2xl font-black text-white">{displayStreak}</span>
                <span className="text-sm text-orange-300/80 font-medium">días</span>
              </div>
              <p className="text-[10px] text-orange-300/50 mt-1">
                {displayStreak >= 7 ? "¡Sigue así, vas increíble!" : "¡No pierdas tu racha!"}
              </p>
            </div>
          )}

          {/* Collapsed streak */}
          {isStudent && collapsed && (
            <div className="flex justify-center mb-2">
              <div className="flex flex-col items-center gap-0.5">
                <Flame className="h-5 w-5 text-orange-400" />
                <span className="text-xs font-bold text-orange-300">{displayStreak}</span>
              </div>
            </div>
          )}

          <Link
            href="/dashboard/settings"
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-card/5 transition-all",
              pathname === "/dashboard/settings" && "bg-[#311A4D] text-[#D8B4FE] border border-[#D8B4FE]/20"
            )}
          >
            <Settings className="shrink-0" style={{ height: '18px', width: '18px' }} />
            {!collapsed && <span className="font-medium text-sm">Configuración</span>}
          </Link>

          <Link
            href="/dashboard/settings/security"
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-card/5 transition-all",
              pathname === "/dashboard/settings/security" && "bg-[#311A4D] text-[#D8B4FE] border border-[#D8B4FE]/20"
            )}
          >
            <ShieldCheck className="shrink-0" style={{ height: '18px', width: '18px' }} />
            {!collapsed && <span className="font-medium text-sm">Seguridad</span>}
          </Link>

          <button 
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
          >
            <LogOut className="shrink-0" style={{ height: '18px', width: '18px' }} />
            {!collapsed && <span className="font-medium text-sm">Cerrar sesión</span>}
          </button>

          {/* EduNomad Return Button */}
          {isFromEdunomad && !collapsed && (
            <a
              href={edunomadUrl}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gradient-to-r from-teal-500/15 to-cyan-500/15 border border-teal-500/25 text-teal-300 hover:from-teal-500/25 hover:to-cyan-500/25 hover:text-teal-200 transition-all mt-1"
            >
              <ExternalLink className="shrink-0" style={{ height: '18px', width: '18px' }} />
              <span className="font-medium text-sm">Regresar a EduNomad</span>
            </a>
          )}
          {isFromEdunomad && collapsed && (
            <a
              href={edunomadUrl}
              className="flex justify-center px-3 py-2.5 rounded-xl bg-gradient-to-r from-teal-500/15 to-cyan-500/15 border border-teal-500/25 text-teal-300 hover:from-teal-500/25 hover:to-cyan-500/25 hover:text-teal-200 transition-all mt-1"
              title="Regresar a EduNomad"
            >
              <ExternalLink className="shrink-0" style={{ height: '18px', width: '18px' }} />
            </a>
          )}

          {!collapsed && (
            <div className="pt-1">
              <a
                href={`mailto:consulto.it@gruporodes.com.co?subject=${encodeURIComponent("Centro de Ayuda — Leyópolis")}&body=${encodeURIComponent("Hola, equipo de Leyópolis. Necesito ayuda con lo siguiente:\n\n")}`}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-muted-foreground hover:text-slate-300 hover:bg-card/5 transition-all text-xs"
              >
                <HelpCircle style={{ height: '15px', width: '15px' }} />
                <span>Centro de Ayuda</span>
              </a>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Demo Banner */}
        <DemoBanner />

        {/* Top Bar */}
        <header className="h-14 md:h-16 bg-[#0f1623] border-b border-white/5 px-3 md:px-8 flex items-center justify-between z-10">
          {/* Mobile hamburger */}
          <Button variant="ghost" size="icon" className="md:hidden text-slate-400 hover:text-white mr-2 shrink-0" onClick={() => setMobileOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex-1 max-w-xl" ref={searchBoxRef}>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Buscar libros, autores, temas..."
                className="pl-10 bg-card/5 border-white/10 text-slate-300 placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-indigo-500/50 focus-visible:border-indigo-500/50/50 rounded-xl"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearch}
                onFocus={() => { if (searchResults.length > 0) setSearchOpen(true); }}
              />
              {searchOpen && searchQuery.trim().length >= 2 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-[#0f1623] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50 max-h-[460px] overflow-y-auto">
                  {searching && searchResults.length === 0 && (
                    <div className="p-4 text-sm text-muted-foreground text-center">Buscando…</div>
                  )}
                  {!searching && searchResults.length === 0 && (
                    <div className="p-4 text-sm text-muted-foreground text-center">
                      Sin resultados para "<span className="text-foreground">{searchQuery}</span>"
                    </div>
                  )}
                  {searchResults.map((book) => (
                    <Link
                      key={book.id}
                      href={`/dashboard/reader/${book.id}?title=${encodeURIComponent(book.title)}`}
                      onClick={() => { setSearchOpen(false); setSearchQuery(""); }}
                      className="flex items-center gap-3 p-3 hover:bg-white/5 transition border-b border-white/5 last:border-0"
                    >
                      {book.coverImage ? (
                        <img src={book.coverImage} alt={book.title} className="h-12 w-9 object-cover rounded shrink-0" />
                      ) : (
                        <div className="h-12 w-9 rounded bg-gradient-to-br from-indigo-600 to-violet-700 flex items-center justify-center shrink-0">
                          <BookOpen className="h-4 w-4 text-white" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground line-clamp-1">{book.title}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">{book.author}</p>
                      </div>
                    </Link>
                  ))}
                  {searchResults.length >= 8 && (
                    <button
                      type="button"
                      onClick={() => {
                        router.push(`/dashboard/library?search=${encodeURIComponent(searchQuery)}`);
                        setSearchOpen(false);
                      }}
                      className="w-full p-3 text-center text-sm text-indigo-400 hover:text-indigo-300 hover:bg-white/5 transition border-t border-white/10"
                    >
                      Ver todos los resultados para "{searchQuery}" →
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {role === "SUPERADMIN" && (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={maintenanceMode ? "default" : "outline"}
                  onClick={handleToggleMaintenance}
                  disabled={togglingMaintenance}
                  title={maintenanceMode ? "Desactivar modo mantenimiento" : "Activar modo mantenimiento"}
                  className={
                    maintenanceMode
                      ? "h-7 px-2.5 text-xs gap-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold rounded-full"
                      : "h-7 px-2.5 text-xs gap-1.5 border-white/10 text-slate-300 hover:bg-white/10 rounded-full"
                  }
                >
                  <Wrench className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {maintenanceMode ? "Mantenimiento ON" : "Mantenimiento"}
                  </span>
                  {maintenanceMode && (
                    <span className="h-1.5 w-1.5 rounded-full bg-red-600 animate-pulse" />
                  )}
                </Button>
                <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 hover:bg-purple-500/20">
                  ⚡ Súper Admin
                </Badge>
              </div>
            )}

            {/* AI Tutor Header Button */}
            {!pathname.includes("/reader/") && role !== "STUDENT" && (
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => {
                  const event = new CustomEvent('open-ai-tutor');
                  window.dispatchEvent(event);
                }}
                className="relative text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 rounded-xl group"
                title="Tutor IA"
              >
                <Bot className="h-5 w-5 group-hover:scale-110 transition-transform" />
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
                </span>
              </Button>
            )}

            <HelpModal />

            <LanguageSelector />

            <div className="h-8 w-px bg-card/10 mx-1" />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-3 px-2 hover:bg-card/10 rounded-xl">
                  <Avatar className="h-8 w-8 ring-2 ring-indigo-500/30">
                    <AvatarImage src={session?.user?.image || defaultAvatar} />
                    <AvatarFallback className={`text-indigo-300 font-bold ${status === "loading" ? "bg-slate-700 animate-pulse" : "bg-indigo-500/20"}`}>
                      {status === "loading" ? "" : (session?.user?.name?.charAt(0) || "U")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden md:block text-left">
                    {status === "loading" ? (
                      <div className="flex flex-col gap-1.5 justify-center py-1">
                        <div className="h-3.5 w-24 bg-slate-700 animate-pulse rounded" />
                        <div className="h-2.5 w-16 bg-slate-800 animate-pulse rounded" />
                      </div>
                    ) : (
                      <>
                        <p className="text-sm font-semibold text-white">{session?.user?.name || "Usuario"}</p>
                        <p className="text-xs text-slate-400 capitalize">{session?.user?.role?.toLowerCase() || role.toLowerCase()}</p>
                      </>
                    )}
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-[#1a2235] border-white/10 text-slate-300">
                <DropdownMenuLabel className="text-slate-400">Mi Cuenta</DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-card/10" />
                <DropdownMenuItem asChild className="hover:bg-card/10 focus:bg-card/10 cursor-pointer">
                  <Link href="/dashboard/settings">Mi Perfil</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="hover:bg-card/10 focus:bg-card/10 cursor-pointer">
                  <Link href="/dashboard/progress">Mis Estadísticas</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-card/10" />
                <DropdownMenuItem 
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className="hover:bg-red-500/10 focus:bg-red-500/10 text-red-400 cursor-pointer"
                >
                  Cerrar sesión
                </DropdownMenuItem>
                {isFromEdunomad && (
                  <>
                    <DropdownMenuSeparator className="bg-card/10" />
                    <DropdownMenuItem asChild className="hover:bg-teal-500/10 focus:bg-teal-500/10 text-teal-400 cursor-pointer">
                      <a href={edunomadUrl} className="flex items-center gap-2">
                        <ExternalLink className="h-4 w-4" />
                        Regresar a EduNomad
                      </a>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-5 md:p-8 bg-[#0d1117] pb-20 md:pb-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>

        {/* Mobile bottom navigation (hidden on md+) */}
        <BottomNav />

        {/* Level-up toast */}
        {levelUpNotice && (
          <div
            className="fixed bottom-6 right-6 z-[9999] flex items-center gap-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-5 py-4 rounded-2xl shadow-2xl shadow-purple-900/50 animate-bounce cursor-pointer"
            onClick={clearLevelUp}
          >
            <span className="text-2xl">🎉</span>
            <div>
              <p className="font-bold text-sm">¡Subiste de Nivel!</p>
              <p className="text-xs opacity-90">Ahora eres Nivel {levelUpNotice.level} · {getLevelName(levelUpNotice.level)}</p>
            </div>
            <span className="text-xs opacity-60 ml-2">✕</span>
          </div>
        )}
      </div>

      {/* Only show floating AI for non-students, non-demos, and non-reader pages */}
      {!pathname.includes("/reader/") && role !== "STUDENT" && (session?.user as any)?.licenseType !== "DEMO" && (
        <FloatingAiTutor role={role as any} />
      )}

      {/* Gesture menu navigator — hidden on reader pages */}
      {!pathname.includes("/reader/") && (
        <GestureMenuNavigator
          navItems={gestureNavItems}
          onNavigate={(href) => router.push(href)}
          onHighlightChange={setGestureHighlightIdx}
        />
      )}
    </div>
  );
}
