import Image from "next/image";
import { Stack, Typography } from "@mui/material";

/** Logo de Klarity, le même SVG que l'icône de l'onglet. */
export default function Logo({ withName = false }: { withName?: boolean }) {
  const mark = (
    <Image
      src="/favicon.svg"
      alt={withName ? "" : "Klarity"}
      width={32}
      height={32}
      priority
      unoptimized
      style={{ flex: "none" }}
    />
  );

  if (!withName) return mark;
  return (
    <Stack direction="row" alignItems="center" spacing={1.25}>
      {mark}
      <Typography sx={{ fontWeight: 500, fontSize: 21, letterSpacing: "-0.02em" }}>
        Klarity
      </Typography>
    </Stack>
  );
}
