import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Button } from "../../../src/components/Button";
import TiltBarChart from "../../../src/components/fingenie/TiltBarChart";
import { Screen } from "../../../src/components/Screen";
import { api, Expense, ExpenseSummary } from "../../../src/core/services/FinGenieApi";
import { useAppStore } from "../../../src/core/services/store";
import { Colors, Radius, Spacing, Typography } from "../../../src/core/theme";

const categoryColors: Record<string, string> = {
  Education: Colors.teal,
  Entertainment: Colors.purple,
  Finance: Colors.amber,
  Food: Colors.amber,
  Health: Colors.teal,
  Other: Colors.t2,
  Rent: Colors.red,
  Shopping: Colors.purple,
  Transport: Colors.blue,
  Utilities: Colors.blue,
};

const categoryEmoji: Record<string, string> = {
  Education: "📚",
  Entertainment: "🎬",
  Finance: "💰",
  Food: "🍔",
  Health: "💊",
  Other: "💳",
  Rent: "🏠",
  Shopping: "🛍️",
  Transport: "🚗",
  Utilities: "⚡",
};

type FinGenieHomeScreenProps = {
  embedded?: boolean;
};

function FinGenieHomeContent() {
  const profile = useAppStore((state) => state.currentProfile);
  const userId = profile?.id ?? "";

  const [summary, setSummary] = useState<ExpenseSummary | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [barData, setBarData] = useState<Array<{ label: string; value: number; color: string }>>([]);

  const topCategories = Object.entries(summary?.by_category ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  const topCategoriesTotal = topCategories.reduce((sum, [, value]) => sum + value, 0);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    void fetchData(userId);
  }, [userId]);

  const fetchData = async (uid?: string) => {
    const id = uid || userId;
    if (!id) return;

    try {
      const [summaryRes, expensesRes] = await Promise.all([
        api.getSummary(id),
        api.getExpenses(id),
      ]);

      setSummary(summaryRes);
      const exps = expensesRes;
      setExpenses(exps.slice(0, 5));

      const categoryColors: Record<string, string> = {
        Food: Colors.amber,
        Shopping: Colors.purple,
        Transport: Colors.blue,
        Health: Colors.teal,
        Utilities: Colors.blue,
        Entertainment: Colors.purple,
        Education: Colors.teal,
        Finance: Colors.amber,
        Rent: Colors.red,
        Other: Colors.t2,
      };
      const last7 = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        return d;
      });
      const newBarData = last7.map((d) => {
        const dateStr = d.toISOString().slice(0, 10);
        const dayExpenses = exps.filter((e) => e.date.startsWith(dateStr));
        const total = dayExpenses.reduce((s, e) => s + e.amount, 0);
        const topCat = dayExpenses.sort((a, b) => b.amount - a.amount)[0]?.category ?? "Other";
        return {
          label: d.toLocaleDateString("en-IN", { weekday: "short" }).slice(0, 3),
          value: total,
          color: categoryColors[topCat] ?? Colors.t2,
        };
      });
      setBarData(newBarData);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <View style={styles.monthBanner}>
        <Text style={styles.monthBannerLabel}>Spent this month</Text>
        <Text style={styles.monthBannerAmount}>
          ₹{(summary?.total ?? 0).toLocaleString("en-IN")}
        </Text>
        <View style={styles.monthBarTrack}>
          {topCategories.length === 0 ? (
            <View style={[styles.monthBarSegment, { backgroundColor: Colors.t3, width: "100%" }]} />
          ) : (
            topCategories.map(([category, value]) => {
              const widthPct = topCategoriesTotal > 0 ? (value / topCategoriesTotal) * 100 : 0;
              return (
                <View
                  key={category}
                  style={[
                    styles.monthBarSegment,
                    {
                      backgroundColor: categoryColors[category] || Colors.t2,
                      width: `${widthPct}%` as `${number}%`,
                    },
                  ]}
                />
              );
            })
          )}
        </View>
      </View>

      <View style={styles.hero}>
        <View style={styles.orb1} />
        <View style={styles.orb2} />
        <Text style={styles.heroLabel}>Total Spent · This Month</Text>
        <Text style={styles.heroAmount}>
          ₹
          {loading
            ? "..."
            : (summary?.total || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
        </Text>
        <Text style={styles.heroCount}>{loading ? "" : `${summary?.count || 0} transactions`}</Text>

        <View style={styles.actions}>
          <Button
            label="Add"
            onPress={() => router.push("/dashboard/fingenie/expenses" as never)}
            style={styles.actionBtn}
          />
          <Button
            label="Budgets"
            onPress={() => router.push("/dashboard/fingenie/budgets" as never)}
            style={styles.actionBtn}
            variant="ghost"
          />
          <Button
            label="Ask AI"
            onPress={() => router.push("/dashboard/fingenie/assistant" as never)}
            style={styles.actionBtn}
            variant="ghost"
          />
          <Button label="Refresh" onPress={() => void fetchData(userId)} style={styles.actionBtn} variant="secondary" />
        </View>
      </View>

      <View style={styles.sheet}>
        {summary?.by_category && Object.keys(summary.by_category).length > 0 ? (
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionTitle}>Spending by Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.pillsRow}>
                {Object.entries(summary.by_category).map(([cat, amt]) => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() =>
                      router.push(
                        `/dashboard/fingenie/category/${encodeURIComponent(cat)}` as never
                      )
                    }
                  >
                    <View style={[styles.pill, { borderColor: `${categoryColors[cat] || Colors.t2}40` }]}>
                      <View style={[styles.pillDot, { backgroundColor: categoryColors[cat] || Colors.t2 }]} />
                      <Text style={styles.pillText}>{cat}</Text>
                      <Text style={styles.pillAmount}>₹{amt.toLocaleString("en-IN")}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        ) : null}

        {barData.length > 0 ? (
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionTitle}>Last 7 Days</Text>
            <TiltBarChart data={barData} height={100} showValues />
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Recent Transactions</Text>

        {loading ? (
          <ActivityIndicator color={Colors.purple} style={styles.loader} />
        ) : expenses.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🧩</Text>
            <Text style={styles.emptyText}>No transactions yet</Text>
          </View>
        ) : (
          expenses.map((exp) => (
            <View key={exp.id} style={styles.txCard}>
              <View
                style={[
                  styles.txIcon,
                  { backgroundColor: `${categoryColors[exp.category] || Colors.t2}20` },
                ]}
              >
                <Text style={styles.txEmoji}>{categoryEmoji[exp.category] || "💳"}</Text>
              </View>
              <View style={styles.txBody}>
                <Text style={styles.txMerchant}>{exp.merchant || exp.category}</Text>
                <Text style={styles.txDate}>
                  {new Date(exp.date).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  })}
                </Text>
              </View>
              <Text style={styles.txAmount}>-₹{exp.amount.toLocaleString("en-IN")}</Text>
            </View>
          ))
        )}
      </View>
    </>
  );
}

export default function FinGenieHomeScreen({ embedded = false }: FinGenieHomeScreenProps) {
  if (embedded) return <FinGenieHomeContent />;

  return (
    <Screen scroll>
      <FinGenieHomeContent />
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: Spacing.sm,
    marginTop: Spacing.xl,
  },
  actionBtn: {
    minHeight: 46,
  },
  empty: {
    alignItems: "center",
    padding: Spacing.xl,
  },
  emptyEmoji: {
    marginBottom: Spacing.sm,
  },
  emptyText: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
  },
  hero: {
    backgroundColor: Colors.purple,
    borderRadius: Radius.lg,
    marginBottom: Spacing.lg,
    overflow: "hidden",
    padding: Spacing.xl,
    position: "relative",
  },
  heroAmount: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.numeric,
    fontSize: 44,
    letterSpacing: -1,
    textAlign: "center",
  },
  heroCount: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
    marginTop: Spacing.xs,
    textAlign: "center",
  },
  heroLabel: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
  loader: {
    marginTop: Spacing.lg,
  },
  monthBanner: {
    backgroundColor: Colors.s1,
    borderRadius: Radius.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
  },
  monthBannerAmount: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.numeric,
    fontSize: Typography.size["2xl"],
    marginTop: Spacing.xs,
  },
  monthBannerLabel: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
  },
  monthBarSegment: {
    height: "100%",
  },
  monthBarTrack: {
    backgroundColor: Colors.s2,
    borderRadius: Radius.full,
    flexDirection: "row",
    height: Spacing.sm,
    marginTop: Spacing.md,
    overflow: "hidden",
  },
  orb1: {
    backgroundColor: Colors.purpleDim,
    borderRadius: 100,
    height: 200,
    position: "absolute",
    right: -40,
    top: -40,
    width: 200,
  },
  orb2: {
    backgroundColor: "rgba(11,11,13,0.28)",
    borderRadius: 75,
    bottom: -20,
    height: 150,
    left: -20,
    position: "absolute",
    width: 150,
  },
  pill: {
    alignItems: "center",
    backgroundColor: Colors.s1,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  pillAmount: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.numeric,
    fontSize: Typography.size.sm,
  },
  pillDot: {
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  pillText: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.sm,
  },
  pillsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    paddingRight: Spacing.xl,
  },
  sectionBlock: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.display,
    fontSize: Typography.size.lg,
    marginBottom: Spacing.md,
  },
  sheet: {
    backgroundColor: Colors.s1,
    borderRadius: Radius.lg,
    minHeight: 400,
    padding: Spacing.xl,
  },
  txAmount: {
    color: Colors.red,
    fontFamily: Typography.fontFamily.numeric,
    fontSize: Typography.size.md,
  },
  txBody: {
    flex: 1,
  },
  txCard: {
    alignItems: "center",
    backgroundColor: Colors.s2,
    borderRadius: Radius.lg,
    flexDirection: "row",
    gap: Spacing.md,
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  txDate: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
    marginTop: 2,
  },
  txEmoji: {
    fontSize: 20,
  },
  txIcon: {
    alignItems: "center",
    borderRadius: Radius.md,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  txMerchant: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.sm,
  },
});
