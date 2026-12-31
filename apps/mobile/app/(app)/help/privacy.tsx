import React from "react";
import { Stack } from "expo-router";
import { LegalDoc } from "@/components/legal";

// Describes the app's actual data handling. Have it reviewed by counsel before public release (see MOBILE_SETUP.md).
export default function PrivacyPolicy() {
  return (
    <>
      <Stack.Screen options={{ title: "Privacy policy" }} />
      <LegalDoc updated="November 18, 2026" sections={[
        ["What we collect", "Your account (name, email, time zone, language, optional photo) and the contacts you add: names, birthdays, contact details, relationship, interests, personality notes, shared memories and preferences. We also store the messages you write or generate, their delivery status, your automations, and push notification tokens for your devices."],
        ["How we use it", "To remind you of birthdays, generate personalised wishes when you ask (or when your automations run), deliver messages through the channel you choose, and show you delivery results. We don't sell your data or use it for advertising."],
        ["AI processing", "When a wish is generated, the recipient's name, relationship, interests, personality and — if enabled in Privacy settings — shared memories are sent from our servers to Anthropic's Claude API to write the message. AI provider keys stay on our servers and are never in the app."],
        ["Delivery providers", "Email is delivered by Resend and SMS/WhatsApp by Twilio when you use those channels. They receive the recipient's address or number and the message text, only to deliver it."],
        ["Storage & security", "Data is stored in Supabase (PostgreSQL) with row-level security so each account can only access its own records. Connections use HTTPS. On your phone, your session is stored in Android Keystore-backed secure storage and offline data is kept in the app's private storage."],
        ["Your choices", "You can edit or delete any contact or message, turn off memories for AI, adjust notifications, export all your data as JSON (Settings › Privacy & data) and permanently delete your account and data at any time."],
        ["Retention", "We keep your data while your account is active. Deleting your account removes your profile, contacts, messages, automations, notifications and uploaded photo."],
        ["Contact", "Questions or requests: use Settings › Contact support (choose “Privacy”)."],
      ]} />
    </>
  );
}
