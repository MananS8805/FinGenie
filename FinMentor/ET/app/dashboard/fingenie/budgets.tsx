import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Button } from "../../../src/components/Button";
import { FinGenieHeader } from "../../../src/components/FinGenieHeader";
import { Screen } from "../../../src/components/Screen";
import { TextField } from "../../../src/components/TextField";
import { api, BudgetStatus } from "../../../src/core/services/FinGenieApi";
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

const CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Entertainment",
  "Health",
  "Utilities",
  "Education",
  "Finance",
  "Rent",
  "Other",
] as const;

export default function BudgetsScreen() {
  const profile = useAppStore((state) => state.currentProfile);
  const userId = profile?.id ?? "";

  const [budgetStatuses, setBudgetStatuses] = useState<BudgetStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [category, setCategory] = useState("");
  const [limit, setLimit] = useState("");
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    void fetchBudgets(userId);
  }, [userId]);

  const fetchBudgets = async (uid?: string) => {
    const id = uid || userId;
    if (!id) return;

    try {
      const res = await api.getBudgetStatus(id);
      setBudgetStatuses(res);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    const parsedLimit = Number.parseFloat(limit);
    if (!category || !limit || !userId || Number.isNaN(parsedLimit) || parsedLimit <= 0) return;

    setSaving(true);
    try {
      await api.createBudget(userId, { category, monthly_limit: parsedLimit });

      const statuses = await api.getBudgetStatus(userId);
      setBudgetStatuses(statuses);

      setShowModal(false);
      setCategory("");
      setLimit("");
    } catch (error) {
      console.error("Failed to save budget:", error);
    } finally {
      setSaving(false);
    }
  };

  const getStatusColor = (status: BudgetStatus["status"]) => {
    if (status === "exceeded") return Colors.red;
    if (status === "warning") return Colors.amber;
    return Colors.teal;
  };

  const getStatusBackground = (status: BudgetStatus["status"]) => {
    if (status === "exceeded") return Colors.redDim;
    if (status === "warning") return Colors.amberDim;
    return Colors.tealDim;
  };

  const getProgressPct = (spent: number, monthlyLimit: number) => {
    if (monthlyLimit <= 0) return 0;
    return Math.min((spent / monthlyLimit) * 100, 100);
  };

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
      <FinGenieHeader
        rightAction={{
          accessibilityLabel: "Add budget",
          icon: "add",
          onPress: () => setShowModal(true),
        }}
        title="Budgets"
      />

      {loading ? (
        <ActivityIndicator color={Colors.purple} style={styles.loader} />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {budgetStatuses.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🎯</Text>
              <Text style={styles.emptyText}>No budgets set yet</Text>
              <Text style={styles.emptySubText}>Set monthly limits to track your spending</Text>
            </View>
          ) : (
            budgetStatuses.map((budget) => (
              <View key={budget.category} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.categoryWrap}>
                    <View
                      style={[
                        styles.dot,
                        { backgroundColor: categoryColors[budget.category] || Colors.t2 },
                      ]}
                    />
                    <Text style={styles.cardCategory}>{budget.category}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusBackground(budget.status) },
                    ]}
                  >
                    <Text style={[styles.statusText, { color: getStatusColor(budget.status) }]}>
                      {budget.status === "exceeded"
                        ? "Exceeded"
                        : budget.status === "warning"
                          ? "Warning"
                          : "On Track"}
                    </Text>
                  </View>
                </View>

                <View style={styles.progressBg}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: getStatusColor(budget.status),
                        width: `${getProgressPct(budget.spent, budget.monthly_limit)}%`,
                      },
                    ]}
                  />
                </View>

                <View style={styles.cardFooter}>
                  <Text style={styles.spentText}>₹{budget.spent.toLocaleString("en-IN")} spent</Text>
                  <Text style={styles.limitText}>of ₹{budget.monthly_limit.toLocaleString("en-IN")}</Text>
                </View>

                <Text style={styles.remainingText}>
                  {budget.remaining > 0
                    ? `₹${budget.remaining.toLocaleString("en-IN")} remaining`
                    : `₹${Math.abs(budget.remaining).toLocaleString("en-IN")} over budget`}
                </Text>
              </View>
            ))
          )}

          <Button
            label={exporting ? "Generating PDF..." : "Export monthly report"}
            onPress={() => void handleExport()}
            style={styles.exportBtn}
            variant="ghost"
          />
        </ScrollView>
      )}

      <Modal animationType="slide" transparent visible={showModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Set Budget</Text>

            <Text style={styles.label}>Category *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryRowWrap}>
              <View style={styles.chipGrid}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setCategory(cat === category ? "" : cat)}
                    style={[styles.chip, category === cat ? styles.chipActive : null]}
                  >
                    <Text style={[styles.chipLabel, category === cat ? styles.chipLabelActive : null]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <TextField
              keyboardType="numeric"
              label="Monthly Limit *"
              onChangeText={setLimit}
              placeholder="e.g. 5000"
              value={limit}
            />

            <View style={styles.modalActions}>
              <Button
                label="Cancel"
                onPress={() => setShowModal(false)}
                style={styles.cancelBtn}
                variant="ghost"
              />
              <Button label={saving ? "Saving..." : "Set Budget"} onPress={handleAdd} style={styles.saveBtn} />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cancelBtn: {
    flex: 1,
  },
  card: {
    backgroundColor: Colors.s1,
    borderRadius: Radius.lg,
    marginBottom: Spacing.md,
    padding: Spacing.lg,
  },
  cardCategory: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.md,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  cardHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  categoryRowWrap: {
    marginBottom: Spacing.lg,
    marginTop: Spacing.sm,
  },
  categoryWrap: {
    alignItems: "center",
    flexDirection: "row",
    gap: Spacing.sm,
  },
  chip: {
    backgroundColor: Colors.s2,
    borderColor: Colors.b1,
    borderRadius: Radius.full,
    borderWidth: 0.5,
    elevation: 0,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    shadowColor: Colors.black,
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  chipActive: {
    backgroundColor: Colors.goldDim,
    borderColor: Colors.gold,
    elevation: 2,
    shadowOpacity: 0.15,
  },
  chipGrid: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  chipLabel: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.sm,
    textTransform: "capitalize",
  },
  chipLabelActive: {
    color: Colors.gold,
  },
  content: {
    padding: Spacing.lg,
  },
  dot: {
    borderRadius: Radius.full,
    height: 10,
    width: 10,
  },
  empty: {
    alignItems: "center",
    padding: Spacing.xl,
  },
  emptyEmoji: {
    marginBottom: Spacing.sm,
  },
  emptySubText: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
    textAlign: "center",
  },
  emptyText: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.md,
    marginBottom: Spacing.sm,
  },
  exportBtn: {
    borderColor: Colors.gold,
    marginBottom: Spacing.xl,
    marginTop: Spacing.lg,
  },
  label: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.sm,
    marginTop: Spacing.sm,
  },
  limitText: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
  },
  loader: {
    marginTop: Spacing.xl,
  },
  modalActions: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  modalOverlay: {
    backgroundColor: "rgba(0,0,0,0.6)",
    flex: 1,
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: Colors.s1,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.xl,
    paddingBottom: Spacing.xl,
  },
  modalTitle: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.display,
    fontSize: Typography.size.xl,
    marginBottom: Spacing.lg,
  },
  progressBg: {
    backgroundColor: Colors.s2,
    borderRadius: Radius.full,
    height: 8,
    marginBottom: Spacing.sm,
    overflow: "hidden",
  },
  progressFill: {
    borderRadius: Radius.full,
    height: "100%",
  },
  remainingText: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
    marginTop: Spacing.xs,
  },
  saveBtn: {
    flex: 2,
  },
  spentText: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.sm,
  },
  statusBadge: {
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  statusText: {
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.xs,
  },
});
