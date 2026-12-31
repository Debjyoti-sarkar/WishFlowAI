import React from "react";
import { View } from "react-native";
import { Screen } from "./states";
import { T } from "./ui";

export function LegalDoc({ updated, sections }: { updated: string; sections: [string, string][] }) {
  return (
    <Screen edges={[]}>
      <T variant="caption" style={{ marginBottom: 12 }}>Last updated {updated}</T>
      {sections.map(([h, body]) => (
        <View key={h} style={{ marginBottom: 18 }}>
          <T variant="h3" accessibilityRole="header" style={{ marginBottom: 6 }}>{h}</T>
          <T variant="body" color="textMuted">{body}</T>
        </View>
      ))}
    </Screen>
  );
}
