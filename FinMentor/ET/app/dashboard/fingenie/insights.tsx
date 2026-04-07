import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { FinGenieHeader } from "../../../src/components/FinGenieHeader";
import { Screen } from "../../../src/components/Screen";
import { Button } from "../../../src/components/Button";
import {
  InsightsService,
  InsightsSummary,
} from "../../../src/core/services/InsightsService";
import { PdfExportService } from "../../../src/core/services/PdfExportService";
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

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function InsightsScreen() {
  const profile = useAppStore((state) => state.currentProfile);
  const userId = profile?.id ?? "";

  const [loading, setLoading] = useState(true);
  const [insights, setInsights] = useState<InsightsSummary | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    const loadInsights = async () => {
      try {
        const result = await InsightsService.getInsights(userId);
        setInsights(result);
      } catch (error) {
        console.error("Failed to load insights:", error);
      } finally {
        setLoading(false);
      }
    };

    void loadInsights();
  }, [userId]);

  const bars = useMemo(() => {
    const weekday = insights?.weekdayWeekend.weekdayAvg ?? 0;
    const weekend = insights?.weekdayWeekend.weekendAvg ?? 0;
    const max = Math.max(weekday, weekend, 1);
    return {
      weekday,
      weekend,
      weekdayPct: (weekday / max) * 100,
      weekendPct: (weekend / max) * 100,
    };
  }, [insights]);

  const handleExport = async () => {
    if (!userId || exporting) return;
    setExporting(true);
    try {
      await PdfExportService.exportMonthlyReport(userId);
    } catch (error) {
      console.error("Failed to export:", error);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Screen>
      <FinGenieHeader title="Insights" />

      {loading ? (
        <ActivityIndicator color={Colors.purple} style={styles.loader} />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.grid}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Daily avg</Text>
              <Text style={styles.statValue}>{formatINR(insights?.dailyAverage ?? 0)}</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Weekend vs weekday</Text>
              <Text
                style={[
                  styles.statValueSmall,
                  {
                    color:
                      (insights?.weekdayWeekend.weekendAvg ?? 0) >
                      (insights?.weekdayWeekend.weekdayAvg ?? 0)
                        ? Colors.red
                        : Colors.teal,
                  },
                ]}
              >
                {formatINR(insights?.weekdayWeekend.weekendAvg ?? 0)} vs {formatINR(insights?.weekdayWeekend.weekdayAvg ?? 0)}
              </Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Best streak</Text>
              <Text
                style={[
                  styles.statValue,
                  {
                    color:
                      (insights?.longestUnderBudgetStreak ?? 0) > 3
                        ? Colors.teal
                        : (insights?.longestUnderBudgetStreak ?? 0) === 0
                          ? Colors.red
                          : Colors.t0,
                  },
                ]}
              >
                {(insights?.longestUnderBudgetStreak ?? 0).toLocaleString("en-IN")}d
              </Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Biggest day</Text>
              <Text
                style={[
                  styles.statValueSmall,
                  {
                    color:
                      (insights?.mostExpensiveDay?.total ?? 0) >
                      (insights?.dailyAverage ?? 0) * 2
                        ? Colors.red
                        : Colors.t0,
                  },
                ]}
              >
                {insights?.mostExpensiveDay
                  ? `${new Date(insights.mostExpensiveDay.date).toLocaleDateString("en-IN")} · ${formatINR(insights.mostExpensiveDay.total)}`
                  : "No data"}
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Top merchants</Text>
            {(insights?.topMerchants ?? []).map((merchant) => (
              <View key={`${merchant.merchant}-${merchant.category}`} style={styles.merchantRow}>
                <View style={styles.merchantLeft}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: categoryColors[merchant.category] ?? Colors.t2 },
                    ]}
                  />
                  <View>
                    <Text style={styles.merchantName}>{merchant.merchant}</Text>
                    <Text style={styles.merchantMeta}>{merchant.visitCount.toLocaleString("en-IN")} visits</Text>
                  </View>
                </View>
                <Text style={styles.merchantAmount}>{formatINR(merchant.totalSpent)}</Text>
              </View>
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Weekday vs weekend</Text>
            <View style={styles.barLabelRow}>
              <Text style={styles.barLabel}>Weekday</Text>
              <Text style={styles.barLabel}>Weekend</Text>
            </View>
            <View style={styles.compareRow}>
              <View style={styles.barOuter}>
                <View style={[styles.bar, { width: `${bars.weekdayPct}%`, backgroundColor: Colors.blue }]} />
              </View>
              <View style={styles.barOuter}>
                <View style={[styles.bar, { width: `${bars.weekendPct}%`, backgroundColor: Colors.purple }]} />
              </View>
            </View>
            <View style={styles.barValueRow}>
              <Text style={styles.barValue}>{formatINR(bars.weekday)}</Text>
              <Text style={styles.barValue}>{formatINR(bars.weekend)}</Text>
            </View>
          </View>

          <Button
            label={exporting ? "Generating PDF..." : "Export monthly report"}
            onPress={() => void handleExport()}
            style={styles.exportBtn}
            variant="ghost"
          />
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderRadius: Radius.full,
    height: Spacing.md,
  },
  barLabel: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.sm,
  },
  barLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  barOuter: {
    backgroundColor: Colors.s2,
    borderRadius: Radius.full,
    flex: 1,
    height: Spacing.md,
    overflow: "hidden",
  },
  barValue: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.numeric,
    fontSize: Typography.size.sm,
  },
  barValueRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Spacing.sm,
  },
  compareRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  dot: {
    borderRadius: Radius.full,
    height: 10,
    marginTop: 4,
    width: 10,
  },
  exportBtn: {
    borderColor: Colors.gold,
    marginBottom: Spacing.xl,
    marginTop: Spacing.lg,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  loader: {
    marginTop: Spacing.xl,
  },
  merchantAmount: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.numeric,
    fontSize: Typography.size.sm,
  },
  merchantLeft: {
    alignItems: "center",
    flexDirection: "row",
    gap: Spacing.sm,
  },
  merchantMeta: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.xs,
  },
  merchantName: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.sm,
  },
  merchantRow: {
    alignItems: "center",
    borderBottomColor: Colors.b1,
    borderBottomWidth: 0.5,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: Spacing.sm,
  },
  section: {
    backgroundColor: Colors.s1,
    borderRadius: Radius.lg,
    marginTop: Spacing.lg,
    padding: Spacing.lg,
  },
  sectionTitle: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.display,
    fontSize: Typography.size.lg,
    marginBottom: Spacing.md,
  },
  statCard: {
    backgroundColor: Colors.s1,
    borderRadius: Radius.lg,
    minHeight: 94,
    padding: Spacing.md,
    width: "48.8%",
  },
  statLabel: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.xs,
    marginBottom: Spacing.xs,
  },
  statValue: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.numeric,
    fontSize: Typography.size.lg,
  },
  statValueSmall: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.sm,
  },
});
