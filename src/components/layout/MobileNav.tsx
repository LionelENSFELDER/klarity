"use client";

import { useState } from "react";
import { Box, Drawer, IconButton } from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import type { SidebarCounts, SidebarUser } from "@/modules/contracts/sidebar";
import NavContent from "./NavContent";

interface MobileNavProps {
  counts: SidebarCounts;
  user: SidebarUser;
}

// Le tiroir rend exactement le même contenu que le rail desktop : pages,
// réglages, profil. L'app étant surtout utilisée sur mobile, rien ne doit
// être réservé au grand écran.
export default function MobileNav({
  counts,
  user,
}: MobileNavProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <IconButton
        color="inherit"
        aria-label="Ouvrir la navigation"
        onClick={() => setOpen(true)}
        sx={{
          display: { xs: "flex", md: "none" },
          width: 44,
          height: 44,
          bgcolor: "background.paper",
          "&:hover": { bgcolor: "background.paper" },
        }}
      >
        <MenuIcon />
      </IconButton>

      <Drawer
        anchor="left"
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{
          paper: {
            sx: { width: 300, bgcolor: "background.default", borderRadius: "0 28px 28px 0" },
          },
        }}
      >
        <Box
          component="nav"
          aria-label="Navigation"
          sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}
        >
          <NavContent
            counts={counts}
            user={user}
            onNavigate={() => setOpen(false)}
          />
        </Box>
      </Drawer>
    </>
  );
}
