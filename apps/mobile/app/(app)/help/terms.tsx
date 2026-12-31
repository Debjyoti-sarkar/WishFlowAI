import React from "react";
import { Stack } from "expo-router";
import { LegalDoc } from "@/components/legal";

// Review with counsel before public release (see MOBILE_SETUP.md).
export default function Terms() {
  return (
    <>
      <Stack.Screen options={{ title: "Terms & conditions" }} />
      <LegalDoc updated="November 18, 2026" sections={[
        ["Using WishFlow AI", "WishFlow AI helps you remember birthdays and send personal messages. You're responsible for the contacts you add and for having a relationship with the people you message."],
        ["Your messages", "Messages are sent in your name. AI-generated text can be imperfect — review drafts before sending, or keep “Ask me before sending” on for automations. Don't use the service for spam, harassment or unlawful content."],
        ["Consent of recipients", "Only add people who would expect to hear from you, and only message them on channels they'd welcome. Recipients can ask you to stop at any time."],
        ["Service availability", "We work to send messages on time, but delivery depends on third-party providers and networks. A message is shown as Sent only when the provider accepts it; carriers may still delay or reject it."],
        ["Limits", "Fair-use limits apply, including a daily number of AI generations per account."],
        ["Account termination", "You can delete your account at any time. We may suspend accounts that abuse the service."],
        ["Changes", "We may update these terms; we'll notify you in the app for material changes."],
      ]} />
    </>
  );
}
