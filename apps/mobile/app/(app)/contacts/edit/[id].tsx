import React from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { contactFormToRow } from "@wishflow/shared";
import { ErrorState, LoadingView, Screen } from "@/components";
import { ContactFormView, contactToForm } from "@/components/contact-form";
import { updateContact } from "@/lib/api/contacts";
import { refreshOutboxCounts } from "@/hooks/bootstrap";
import { useContacts } from "@/hooks/queries";
import { toApiError } from "@/lib/api/errors";
import { requireUserId } from "@/stores/auth-store";
import { toast } from "@/stores/toast-store";

export default function EditContact() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const qc = useQueryClient();
  const { data: contacts, isLoading, error, refetch } = useContacts();
  const contact = contacts?.find((c) => c.id === id);
  if (isLoading) return <Screen edges={[]}><LoadingView /></Screen>;
  if (!contact) return <Screen edges={[]}><ErrorState error={error ?? new Error("Contact not found")} onRetry={refetch} /></Screen>;
  return (
    <Screen edges={[]} keyboard>
      <ContactFormView initial={contactToForm(contact)} existing={contacts ?? []} excludeId={contact.id} submitLabel="Save changes"
        onSubmit={async (v) => {
          try {
            const next = contactFormToRow(v) as Record<string, unknown>;
            // send only changed fields (smaller conflicts when syncing offline edits)
            const patch = Object.fromEntries(Object.entries(next).filter(([k, val]) => JSON.stringify((contact as any)[k] ?? null) !== JSON.stringify(val ?? null)));
            if (!Object.keys(patch).length) { router.back(); return; }
            const { queued } = await updateContact(contact, patch);
            qc.invalidateQueries({ queryKey: ["contacts"] });
            if (queued) { refreshOutboxCounts(requireUserId()); toast.info("Saved offline — will sync when you're back online"); }
            else toast.success("Contact updated");
            router.back();
          } catch (e) { toast.error(toApiError(e).message); }
        }} />
    </Screen>
  );
}
