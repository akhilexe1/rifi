import { Alert, Platform } from "react-native";

/** Asks before an action that cannot be undone. Quick view has no native alert, so it uses the browser's. */
export function confirmAction(title: string, message: string, label: string, onYes: () => void): void {
  if (Platform.OS === "web") {
    const ask = (globalThis as { confirm?: (text: string) => boolean }).confirm;
    if (!ask || ask(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: "Keep", style: "cancel" },
    { text: label, style: "destructive", onPress: onYes },
  ]);
}
