import React, { useState } from "react";
import { View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import { useQueryClient } from "@tanstack/react-query";
import { CSV_HEADER, contactsToCsv, parseContactsCsv, type ImportRow } from "@wishflow/shared";
import { AppButton, AppCard, Badge, Screen, SectionTitle, SegmentedControl, T } from "@/components";
import { useContacts } from "@/hooks/queries";
import { importContacts } from "@/lib/api/contacts";
import { toApiError } from "@/lib/api/errors";
import { useNetworkStore } from "@/stores/network-store";
import { toast } from "@/stores/toast-store";
import { useTheme } from "@/theme";

export default function ImportExport() {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const isOnline = useNetworkStore((s) => s.isOnline);
  const { data: contacts } = useContacts();
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [dupMode, setDupMode] = useState<"skip" | "import">("skip");
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: ["text/csv", "text/comma-separated-values", "text/plain", "application/vnd.ms-excel"], copyToCacheDirectory: true });
    if (res.canceled) return;
    const asset = res.assets[0];
    if ((asset.size ?? 0) > 2 * 1024 * 1024) { toast.error("That file is larger than 2 MB."); return; }
    try {
      const text = await new File(asset.uri).text();
      const parsed = parseContactsCsv(text, contacts ?? []);
      if (!parsed.length) { toast.error("The file is empty."); return; }
      setRows(parsed);
    } catch (e) { toast.error("Couldn't read that file. Make sure it's a CSV."); }
  };

  const valid = rows?.filter((r) => r.value) ?? [];
  const dupes = valid.filter((r) => r.duplicateOf);
  const toImport = dupMode === "skip" ? valid.filter((r) => !r.duplicateOf) : valid;
  const invalid = rows?.filter((r) => !r.value) ?? [];

  const doImport = async () => {
    setBusy(true);
    try {
      const n = await importContacts(toImport.map((r) => r.value!) as any);
      qc.invalidateQueries({ queryKey: ["contacts"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(`Imported ${n} contact${n === 1 ? "" : "s"}`);
      setRows(null);
    } catch (e) { toast.error(toApiError(e).message); } finally { setBusy(false); }
  };

  const doExport = async () => {
    try {
      const file = new File(Paths.cache, `wishflow-contacts-${new Date().toISOString().slice(0, 10)}.csv`);
      if (file.exists) file.delete();
      file.create();
      file.write(contactsToCsv((contacts ?? []).filter((c) => !c._pending)));
      if (!(await Sharing.isAvailableAsync())) { toast.error("Sharing isn't available on this device."); return; }
      await Sharing.shareAsync(file.uri, { mimeType: "text/csv", dialogTitle: "Export contacts", UTI: "public.comma-separated-values-text" });
    } catch (e) { toast.error("Export failed. Please try again."); }
  };

  return (
    <Screen edges={[]}>
      <SectionTitle title="Import from CSV" />
      <AppCard>
        <T variant="body">Columns (header row required): </T>
        <T variant="small" style={{ fontFamily: "monospace", marginTop: 4 }}>{CSV_HEADER.join(", ")}</T>
        <T variant="small" style={{ marginTop: 8 }}>Only "name" is required. Birthday as YYYY-MM-DD or MM-DD. Phones need a country code (+…). Separate interests with ";".</T>
        <AppButton title="Choose CSV file" icon="document-attach-outline" variant="secondary" onPress={pick} style={{ marginTop: 14 }} disabled={!isOnline} />
        {!isOnline && <T variant="caption" style={{ marginTop: 6 }}>Importing needs an internet connection.</T>}
      </AppCard>

      {rows && (
        <>
          <SectionTitle title="Preview" />
          <AppCard>
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              <Badge label={`${valid.length} valid`} tone="success" />
              {dupes.length > 0 && <Badge label={`${dupes.length} possible duplicates`} tone="warning" />}
              {invalid.length > 0 && <Badge label={`${invalid.length} with errors`} tone="danger" />}
            </View>
            {dupes.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <T variant="small" color="text" style={{ fontWeight: "700", marginBottom: 6 }}>Duplicates</T>
                <SegmentedControl value={dupMode} onChange={setDupMode} options={[{ id: "skip", label: "Skip them" }, { id: "import", label: "Import anyway" }]} />
              </View>
            )}
            {invalid.slice(0, 8).map((r) => (
              <T key={r.line} variant="caption" style={{ color: colors.danger, marginTop: 6 }}>Line {r.line}: {r.errors.join("; ")}</T>
            ))}
            {invalid.length > 8 && <T variant="caption" style={{ marginTop: 4 }}>…and {invalid.length - 8} more</T>}
            {toImport.slice(0, 5).map((r) => <T key={r.line} variant="small" style={{ marginTop: 6 }}>✓ {r.value!.name}{r.duplicateOf ? " (duplicate)" : ""}</T>)}
            <AppButton title={`Import ${toImport.length} contact${toImport.length === 1 ? "" : "s"}`} onPress={doImport} loading={busy}
              disabled={!toImport.length} style={{ marginTop: 14 }} />
            <AppButton title="Cancel" variant="ghost" onPress={() => setRows(null)} />
          </AppCard>
        </>
      )}

      <SectionTitle title="Export" />
      <AppCard>
        <T variant="body">Download all {contacts?.length ?? 0} contacts as a CSV you can open in any spreadsheet app.</T>
        <AppButton title="Export CSV" icon="share-outline" variant="secondary" onPress={doExport} style={{ marginTop: 14 }} disabled={!contacts?.length} />
      </AppCard>
    </Screen>
  );
}
