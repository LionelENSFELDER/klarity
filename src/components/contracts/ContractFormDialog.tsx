"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Alert,
  Stack,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { CreateSubscription, EditSubscription } from "@/modules/contracts/actions";
import type { CalendarContract } from "@/modules/contracts/calendar";
import ContractFormFields from "./ContractFormFields";
import { useNotify } from "@/components/providers/NotifyProvider";

type ContractFormDialogProps =
  | { open: boolean; mode: "create"; contract?: null; onClose: () => void }
  | { open: boolean; mode: "edit"; contract: CalendarContract | null; onClose: () => void };

const EMPTY_STATE = {
  name: "",
  provider: "",
  category: "",
  amount: "",
  frequency: "monthly",
  debitDay: null as number | null,
  debitDate: "",
  // Mois de référence par défaut : le mois en cours, comme côté serveur.
  anchorMonth: null as number | null,
  contractNumber: "",
  clientNumber: "",
  renewalDate: "",
  clientPhone: "",
  website: "",
  notes: "",
};

// Popup de création / édition d'un contrat. En mode édition, elle est
// hydratée depuis le contrat sélectionné dans la vue calendrier ; en
// mode création, elle démarre avec des champs vides. Les deux modes
// réutilisent les mêmes champs (ContractFormFields).
export default function ContractFormDialog({
  open,
  mode,
  contract,
  onClose,
}: ContractFormDialogProps) {
  const router = useRouter();
  const notify = useNotify();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState(EMPTY_STATE.name);
  const [provider, setProvider] = useState(EMPTY_STATE.provider);
  const [category, setCategory] = useState(EMPTY_STATE.category);
  const [amount, setAmount] = useState(EMPTY_STATE.amount);
  const [frequency, setFrequency] = useState(EMPTY_STATE.frequency);
  const [debitDay, setDebitDay] = useState<number | null>(EMPTY_STATE.debitDay);
  const [debitDate, setDebitDate] = useState(EMPTY_STATE.debitDate);
  const [anchorMonth, setAnchorMonth] = useState<number | null>(EMPTY_STATE.anchorMonth);
  const [contractNumber, setContractNumber] = useState(EMPTY_STATE.contractNumber);
  const [clientNumber, setClientNumber] = useState(EMPTY_STATE.clientNumber);
  const [renewalDate, setRenewalDate] = useState(EMPTY_STATE.renewalDate);
  const [clientPhone, setClientPhone] = useState(EMPTY_STATE.clientPhone);
  const [website, setWebsite] = useState(EMPTY_STATE.website);
  const [notes, setNotes] = useState(EMPTY_STATE.notes);

  useEffect(() => {
    if (!open) return;
    setError("");

    if (mode === "edit" && contract) {
      setName(contract.name);
      // Avant la séparation des champs, provider recopiait le nom.
      setProvider(contract.provider === contract.name ? "" : contract.provider);
      setCategory(contract.category);
      setAmount(String(contract.amount));
      setFrequency(contract.frequency);
      setDebitDay(contract.frequency === "once" ? null : contract.debitDay);
      setAnchorMonth(contract.anchorMonth ?? new Date().getMonth());
      setDebitDate(
        contract.frequency === "once" && contract.startDate
          ? contract.startDate.slice(0, 10)
          : "",
      );
      setContractNumber(contract.contractNumber ?? "");
      setClientNumber(contract.clientNumber ?? "");
      setRenewalDate(
        contract.renewalDate ? contract.renewalDate.slice(0, 10) : "",
      );
      setClientPhone(contract.clientPhone ?? "");
      setWebsite(contract.website ?? "");
      setNotes(contract.notes ?? "");
    } else {
      setName(EMPTY_STATE.name);
      setProvider(EMPTY_STATE.provider);
      setCategory(EMPTY_STATE.category);
      setAmount(EMPTY_STATE.amount);
      setFrequency(EMPTY_STATE.frequency);
      setDebitDay(EMPTY_STATE.debitDay);
      setDebitDate(EMPTY_STATE.debitDate);
      setAnchorMonth(new Date().getMonth());
      setContractNumber(EMPTY_STATE.contractNumber);
      setClientNumber(EMPTY_STATE.clientNumber);
      setRenewalDate(EMPTY_STATE.renewalDate);
      setClientPhone(EMPTY_STATE.clientPhone);
      setWebsite(EMPTY_STATE.website);
      setNotes(EMPTY_STATE.notes);
    }
  }, [open, mode, contract]);

  const isOnce = frequency === "once";
  const parsedAmount = parseFloat(amount.replace(",", "."));
  const isValid =
    name.trim().length > 0 &&
    category !== "" &&
    !isNaN(parsedAmount) &&
    parsedAmount > 0 &&
    (isOnce ? debitDate !== "" : debitDay !== null);

  const handleSubmit = async () => {
    if (!isValid) return;
    if (mode === "edit" && !contract) return;
    setLoading(true);
    setError("");

    const formData = new FormData();
    formData.set("name", name.trim());
    if (provider.trim()) formData.set("provider", provider.trim());
    formData.set("category", category);
    formData.set("amount", String(parsedAmount));
    formData.set("frequency", frequency);
    if (isOnce) {
      formData.set("debitDate", debitDate);
    } else if (debitDay !== null) {
      formData.set("debitDay", String(debitDay));
    }
    if ((frequency === "quarterly" || frequency === "annual") && anchorMonth !== null) {
      formData.set("anchorMonth", String(anchorMonth));
    }
    if (contractNumber.trim())
      formData.set("contractNumber", contractNumber.trim());
    if (clientNumber.trim()) formData.set("clientNumber", clientNumber.trim());
    if (renewalDate) formData.set("renewalDate", renewalDate);
    if (clientPhone.trim()) formData.set("clientPhone", clientPhone.trim());
    if (website.trim()) formData.set("website", website.trim());
    if (notes.trim()) formData.set("notes", notes.trim());

    try {
      const result =
        mode === "edit" && contract
          ? await EditSubscription(contract.id, formData)
          : await CreateSubscription(formData);
      if (result?.error) {
        setError(result.error);
        setLoading(false);
        return;
      }
      router.refresh();
      onClose();
      notify(mode === "edit" ? "Contrat modifié" : `« ${name.trim()} » ajouté au calendrier`);
    } catch {
      setError("Une erreur est survenue. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      // Formulaire long : en plein écran sur mobile, le clavier ne masque pas les champs.
      fullScreen={fullScreen}
      scroll="paper"
      slotProps={{ paper: { sx: { borderRadius: fullScreen ? 0 : 1 } } }}
    >
      <DialogTitle sx={{ fontSize: 26, fontWeight: 400, letterSpacing: "-0.02em", px: { xs: 2.5, sm: 4 }, pt: 3 }}>
        {mode === "edit" ? "Modifier le contrat" : "Ajouter un contrat"}
      </DialogTitle>
      <DialogContent dividers sx={{ px: { xs: 2.5, sm: 4 }, py: 3 }}>
        <Stack spacing={3}>
          {error && <Alert severity="error">{error}</Alert>}
          <ContractFormFields
            name={name}
            onNameChange={setName}
            provider={provider}
            onProviderChange={setProvider}
            category={category}
            onCategoryChange={setCategory}
            amount={amount}
            onAmountChange={setAmount}
            frequency={frequency}
            onFrequencyChange={setFrequency}
            debitDay={debitDay}
            onDebitDayChange={setDebitDay}
            debitDate={debitDate}
            onDebitDateChange={setDebitDate}
            contractNumber={contractNumber}
            onContractNumberChange={setContractNumber}
            clientNumber={clientNumber}
            onClientNumberChange={setClientNumber}
            renewalDate={renewalDate}
            onRenewalDateChange={setRenewalDate}
            clientPhone={clientPhone}
            onClientPhoneChange={setClientPhone}
            website={website}
            onWebsiteChange={setWebsite}
            notes={notes}
            onNotesChange={setNotes}
            anchorMonth={anchorMonth}
            onAnchorMonthChange={setAnchorMonth}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: { xs: 2.5, sm: 4 }, py: 2.5, gap: 1 }}>
        <Button
          onClick={onClose}
          color="inherit"
          variant="outlined"
          disabled={loading}
          sx={{ borderRadius: 1, minHeight: 46, px: 3, borderColor: "divider" }}
        >
          Annuler
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={!isValid || loading}
          sx={{ borderRadius: 1, minHeight: 46, px: 3.5 }}
        >
          {loading
            ? "Enregistrement…"
            : mode === "edit"
              ? "Enregistrer"
              : "Ajouter au calendrier"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
