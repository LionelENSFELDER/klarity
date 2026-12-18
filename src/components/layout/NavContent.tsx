"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Box,
  IconButton,
  LinearProgress,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { useColorScheme } from "@mui/material/styles";
import TuneIcon from "@mui/icons-material/Tune";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import InsightsIcon from "@mui/icons-material/Insights";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import AddIcon from "@mui/icons-material/Add";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import { formatEuro } from "@/modules/contracts/calendar";
import AddContractButton from "@/components/contracts/AddContractButton";
import { hatch } from "@/components/ui/surface";
import UserMenu from "./UserMenu";
import Logo from "./Logo";
import {
  getUserInitials,
  type SidebarCounts,
  type SidebarUser,
} from "@/modules/contracts/sidebar";

interface NavContentProps {
  counts: SidebarCounts;
  user: SidebarUser;
  /** Ferme le tiroir mobile après un clic ; inutile sur le rail desktop. */
  onNavigate?: () => void;
  /** Recherche de contrat, sous la marque (rail desktop seulement). */
  search?: React.ReactNode;
}

const PAGES = [
  { href: "/calendar", label: "Échéances", icon: CalendarMonthIcon },
  { href: "/contrats", label: "Contrats", icon: DescriptionOutlinedIcon },
  { href: "/tableau-de-bord", label: "Vue d'ensemble", icon: InsightsIcon },
] as const;

const MONTHS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

// Le rail est posé sur le fond : l'entrée active devient une pilule blanche.
const currentSx = {
  bgcolor: "background.paper",
  fontWeight: 600,
  boxShadow: "0 1px 2px rgba(20,22,18,0.06)",
  "&:hover": { bgcolor: "background.paper" },
} as const;

// Chaque entrée est un lien : l'état vit dans l'URL, donc le retour
// arrière fonctionne.
function NavLink({
  href,
  current,
  children,
  onNavigate,
}: {
  href: string;
  current: boolean;
  children: React.ReactNode;
  onNavigate?: () => void;
}) {
  return (
    <Box
      component={Link}
      href={href}
      aria-current={current ? "page" : undefined}
      onClick={onNavigate}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        px: 1.5,
        minHeight: 42,
        borderRadius: 1,
        textDecoration: "none",
        color: "text.primary",
        fontWeight: 400,
        "&:hover": { bgcolor: "action.hover" },
        ...(current ? currentSx : {}),
      }}
    >
      {children}
    </Box>
  );
}

/**
 * Bascule clair/sombre. `mode` reste indéfini jusqu'au montage : on affiche
 * alors l'action « Thème clair ».
 */
function ThemeToggle() {
  const { mode, systemMode, setMode } = useColorScheme();
  const isLight = (mode === "system" ? systemMode : mode) === "light";
  const Icon = isLight ? DarkModeIcon : LightModeIcon;
  const label = isLight ? "Thème sombre" : "Thème clair";

  return (
    <Tooltip title={label}>
      <IconButton
        aria-label={label}
        onClick={() => setMode(isLight ? "dark" : "light")}
        sx={{ border: 1, borderColor: "divider", width: 40, height: 40 }}
      >
        <Icon sx={{ fontSize: 17 }} />
      </IconButton>
    </Tooltip>
  );
}

/** Où en est le mois : déjà prélevé, total, reste. */
function MonthCard({ total, paid }: { total: number; paid: number }) {
  const today = new Date();
  const last = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  return (
    <Stack spacing={1.1} sx={{ bgcolor: "background.paper", borderRadius: 1.25, px: 2, py: 1.75 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline">
        <Typography sx={{ fontSize: 14, fontWeight: 500 }}>
          {MONTHS[today.getMonth()]} {today.getFullYear()}
        </Typography>
        <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
          {today.getDate()} / {last} j
        </Typography>
      </Stack>
      <LinearProgress
        variant="determinate"
        value={total > 0 ? (paid / total) * 100 : 0}
        aria-label="Part du mois déjà prélevée"
        sx={{
          height: 8,
          borderRadius: 999,
          bgcolor: "action.hover",
          "& .MuiLinearProgress-bar": { borderRadius: 999, background: hatch("#2fa35f", "#46b874") },
        }}
      />
      <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
        {formatEuro(paid)} prélevés sur {formatEuro(total)}
        <br />
        Encore {formatEuro(total - paid)} d&apos;ici le {last}
      </Typography>
    </Stack>
  );
}

const textSx = {
  flex: 1,
  minWidth: 0,
  fontSize: 14,
  fontWeight: "inherit",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
} as const;

/**
 * Contenu de navigation, identique sur le rail desktop et dans le tiroir
 * mobile — une seule source de vérité pour les deux.
 */
export default function NavContent({
  counts,
  user,
  onNavigate,
  search,
}: NavContentProps) {
  // L'entrée courante se lit dans l'URL : pas de prop à faire descendre.
  const pathname = usePathname();
  const onSettings = pathname.startsWith("/reglages");
  const onSupport = pathname.startsWith("/support");

  return (
    <>
    {/* Marque et mois en cours. Sur desktop la création vit dans l'en-tête
        de page ; le tiroir mobile la garde sous la main. */}
    <Stack spacing={2} sx={{ px: 1.5, pt: 2.5, pb: 1.5 }}>
      <Box sx={{ px: 1 }}>
        <Logo withName />
      </Box>
      {search}
      {counts.monthTotal > 0 && (
        <MonthCard total={counts.monthTotal} paid={counts.monthPaid} />
      )}
      {onNavigate && (
        <AddContractButton
          variant="contained"
          fullWidth
          startIcon={<AddIcon />}
          sx={{ minHeight: 48, fontSize: 15 }}
        >
          Nouveau contrat
        </AddContractButton>
      )}
    </Stack>

    <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 1.5, pb: 1.5 }}>
      <Stack spacing={0.25}>
        {PAGES.map(({ href, label, icon: Icon }) => (
          <NavLink
            key={href}
            onNavigate={onNavigate}
            href={href}
            current={pathname.startsWith(href)}
          >
            <Icon sx={{ fontSize: 18 }} />
            <Typography sx={textSx}>{label}</Typography>
          </NavLink>
        ))}
      </Stack>
    </Box>

    <Stack spacing={1.25} sx={{ p: 1.5 }}>
      <Stack spacing={0.25}>
        <NavLink onNavigate={onNavigate} href="/reglages" current={onSettings}>
          <TuneIcon sx={{ fontSize: 18 }} />
          <Typography sx={textSx}>Réglages</Typography>
        </NavLink>
        <NavLink onNavigate={onNavigate} href="/support" current={onSupport}>
          <HelpOutlineIcon sx={{ fontSize: 18 }} />
          <Typography sx={textSx}>Support</Typography>
        </NavLink>
      </Stack>
      <Stack
        direction="row"
        alignItems="center"
        spacing={1.25}
        sx={{ bgcolor: "background.paper", borderRadius: 999, p: 1 }}
      >
        <UserMenu user={user} userInitials={getUserInitials(user.name)} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            title={user.name ?? undefined}
            sx={{
              fontSize: 13,
              fontWeight: 600,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {user.name ?? "Utilisateur"}
          </Typography>
          <Typography
            title={user.email ?? undefined}
            sx={{
              fontSize: 12,
              color: "text.secondary",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {user.email}
          </Typography>
        </Box>
        <ThemeToggle />
      </Stack>
      {process.env.NEXT_PUBLIC_APP_VERSION && (
        <Typography sx={{ fontSize: 11, color: "text.secondary", textAlign: "center" }}>
          {process.env.NEXT_PUBLIC_APP_VERSION}
        </Typography>
      )}
    </Stack>
  </>
  );
}
