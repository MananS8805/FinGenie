import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import FinGenieHomeScreen from "./fingenie/home";
import { Screen } from "../../src/components/Screen";
import { useAppStore } from "../../src/core/services/store";
import { Colors, Spacing, Typography } from "../../src/core/theme";

function WalletHeader() {
  const router = useRouter();

  return (
    <View style={styles.header}>
      <Pressable
        accessibilityLabel="Go back"
        accessibilityRole="button"
        onPress={() => router.back()}
        style={styles.iconButton}
      >
        <Ionicons color={Colors.t0} name="arrow-back" size={22} />
      </Pressable>
      <Text numberOfLines={1} style={styles.title}>
        Wallet
      </Text>
      <View style={styles.iconSpacer} />
    </View>
  );
}

export default function WalletScreen() {
  const syncWithFinGenie = useAppStore((state) => state.syncWithFinGenie);

  useEffect(() => {
    void syncWithFinGenie();
  }, [syncWithFinGenie]);

  return (
    <>
      <Stack.Screen options={{ headerShown: false, title: "Wallet" }} />
      <Screen scroll>
        <WalletHeader />
        <FinGenieHomeScreen embedded />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: "center",
    backgroundColor: Colors.bg,
    borderBottomColor: Colors.b0,
    borderBottomWidth: 1,
    flexDirection: "row",
    marginBottom: Spacing.lg,
    minHeight: 56,
    paddingHorizontal: Spacing.sm,
  },
  iconButton: {
    alignItems: "center",
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  iconSpacer: {
    height: 36,
    width: 36,
  },
  title: {
    color: Colors.gold,
    flex: 1,
    fontFamily: Typography.fontFamily.display,
    fontSize: Typography.size.xl,
    textAlign: "center",
  },
});
