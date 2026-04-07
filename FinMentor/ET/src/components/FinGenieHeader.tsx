import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ComponentProps } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, Spacing, Typography } from "../core/theme";

type FinGenieHeaderProps = {
  title: string;
  rightAction?: {
    icon: ComponentProps<typeof Ionicons>["name"];
    onPress: () => void;
    accessibilityLabel?: string;
  };
};

export function FinGenieHeader({ title, rightAction }: FinGenieHeaderProps) {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityLabel="Go back"
        accessibilityRole="button"
        onPress={() => router.back()}
        style={styles.iconButton}
      >
        <Ionicons color={Colors.t0} name="arrow-back" size={22} />
      </Pressable>

      <Text numberOfLines={1} style={styles.title}>
        {title}
      </Text>

      {rightAction ? (
        <Pressable
          accessibilityLabel={rightAction.accessibilityLabel ?? "Header action"}
          accessibilityRole="button"
          onPress={rightAction.onPress}
          style={styles.iconButton}
        >
          <Ionicons color={Colors.t0} name={rightAction.icon} size={20} />
        </Pressable>
      ) : (
        <View style={styles.rightPlaceholder} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    backgroundColor: Colors.bg,
    borderBottomColor: Colors.b0,
    borderBottomWidth: 1,
    flexDirection: "row",
    minHeight: 56,
    paddingHorizontal: Spacing.lg,
  },
  iconButton: {
    alignItems: "center",
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  rightPlaceholder: {
    height: 36,
    width: 36,
  },
  title: {
    color: Colors.t0,
    flex: 1,
    fontFamily: Typography.fontFamily.display,
    fontSize: Typography.size.xl,
    textAlign: "center",
  },
});
