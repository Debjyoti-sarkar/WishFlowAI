import React from "react";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { contactFormToRow } from "@wishflow/shared";
import { Screen } from "@/components";
import { ContactFormView, contactToForm } from "@/components/contact-form";
import { createContact } from "@/lib/api/contacts";
import { refreshOutboxCounts } from "@/hooks/bootstrap";
import { useContacts, useProfile } from "@/hooks/queries";
import { toApiError } from "@/lib/api/errors";
import { requireUserId } from "@/stores/auth-store";
import { toast } from "@/stores/toast-store";

export default function NewContact() {
  const qc = useQueryClient();
  const { data: contacts } = useContacts();
  const { data: profile } = useProfile();
  return (
    <Screen edges={[]} keyboard>
      <ContactFormView
        initial={contactToForm({ language: profile?.language ?? "en", preferred_channel: "in_app" })}
        existing={contacts ?? []} submitLabel="Save contact"
        onSubmit={async (v) => {
          try {
            const { contact, queued } = await createContact({ ...contactFormToRow(v) } as any);
            qc.invalidateQueries({ queryKey: ["contacts"] });
            qc.invalidateQueries({ queryKey: ["dashboard"] });
            if (queued) { refreshOutboxCounts(requireUserId()); toast.info("Saved offline — will sync when you're back online"); }
            else toast.success(`${contact.name} added`);
            router.replace(`/contacts/${contact.id}`);
          } catch (e) { toast.error(toApiError(e).message); }
        }}
      />
    </Screen>
  );
}
