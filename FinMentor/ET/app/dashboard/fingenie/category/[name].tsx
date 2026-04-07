import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Swipeable from "react-native-gesture-handler/Swipeable";

import { FinGenieHeader } from "../../../../src/components/FinGenieHeader";
import { Screen } from "../../../../src/components/Screen";
import { TextField } from "../../../../src/components/TextField";
import { api, Expense } from "../../../../src/core/services/FinGenieApi";
import { useAppStore } from "../../../../src/core/services/store";
import { Colors, Radius, Spacing, Typography } from "../../../../src/core/theme";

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

export default function CategoryExpensesScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const category = decodeURIComponent(name ?? "");
  const profile = useAppStore((s) => s.currentProfile);
  const userId = profile?.id ?? "";
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editMerchant, setEditMerchant] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const swipeRefs = useRef<Record<string, Swipeable | null>>({});

  useEffect(() => {
    if (!userId || !category) {
      setLoading(false);
      return;
    }

    void (async () => {
      try {
        const res = await api.getExpensesByCategory(userId, category);
        setExpenses(res);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [userId, category]);

  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const avgPerTx = expenses.length > 0
    ? total / expenses.length
    : 0;
  const lastDate = expenses[0]?.date ?? null;

  const handleDeleteExpense = async (expenseId: string) => {
    if (!userId) return;

    try {
      swipeRefs.current[expenseId]?.close();
      await api.deleteExpense(userId, expenseId);
      setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
      delete swipeRefs.current[expenseId];
    } catch (error) {
      console.error("Failed to delete expense:", error);
    }
  };

  const openEditModal = (expense: Expense) => {
    setEditingExpense(expense);
    setEditAmount(String(expense.amount));
    setEditMerchant(expense.merchant ?? "");
    setEditCategory(expense.category);
    setEditNotes(expense.notes ?? "");
    swipeRefs.current[expense.id]?.close();
  };

  const handleUpdate = async () => {
    if (!editingExpense || !userId) return;
    const parsedAmount = Number.parseFloat(editAmount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) return;

    setSaving(true);
    try {
      const updated = await api.updateExpense(userId, editingExpense.id, {
        amount: parsedAmount,
        merchant: editMerchant || undefined,
        category: editCategory || undefined,
        notes: editNotes || undefined,
      });

      if (updated) {
        setExpenses((prev) => {
          if (updated.category !== category) {
            return prev.filter((e) => e.id !== editingExpense.id);
          }

          return prev.map((e) => (e.id === editingExpense.id ? (updated as Expense) : e));
        });
      }

      setEditingExpense(null);
    } catch (error) {
      console.error("Failed to update expense:", error);
    } finally {
      setSaving(false);
    }
  };

  const renderRightAction = (expenseId: string) => (
    <TouchableOpacity style={styles.deleteAction} onPress={() => void handleDeleteExpense(expenseId)}>
      <Ionicons color={Colors.red} name="trash-outline" size={20} />
    </TouchableOpacity>
  );

  const renderLeftAction = (expense: Expense) => (
    <TouchableOpacity
      style={styles.editAction}
      onPress={() => openEditModal(expense)}
    >
      <Ionicons color={Colors.teal} name="pencil-outline" size={20} />
    </TouchableOpacity>
  );

  return (
    <Screen>
      <FinGenieHeader title={category || "Category"} />

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Total</Text>
          <Text style={styles.statValue}>₹{total.toLocaleString("en-IN")}</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Avg per tx</Text>
          <Text style={styles.statValue}>₹{Math.round(avgPerTx).toLocaleString("en-IN")}</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Transactions</Text>
          <Text style={styles.statValue}>{expenses.length}</Text>
        </View>
      </View>

      {lastDate ? (
        <Text style={styles.lastDate}>
          Last transaction: {new Date(lastDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
        </Text>
      ) : null}

      {loading ? (
        <ActivityIndicator color={Colors.purple} style={styles.loader} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {expenses.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🧩</Text>
              <Text style={styles.emptyText}>No expenses yet</Text>
            </View>
          ) : (
            expenses.map((exp) => (
              <Swipeable
                key={exp.id}
                overshootLeft={false}
                overshootRight={false}
                ref={(ref) => {
                  swipeRefs.current[exp.id] = ref;
                }}
                renderLeftActions={() => renderLeftAction(exp)}
                renderRightActions={() => renderRightAction(exp.id)}
              >
                <View style={styles.swipeableCard}>
                  <View style={styles.txCard}>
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
                      <View style={styles.metaRow}>
                        <View
                          style={[
                            styles.catBadge,
                            { backgroundColor: `${categoryColors[exp.category] || Colors.t2}20` },
                          ]}
                        >
                          <Text
                            style={[
                              styles.catText,
                              { color: categoryColors[exp.category] || Colors.t2 },
                            ]}
                          >
                            {exp.category}
                          </Text>
                        </View>
                        <Text style={styles.txDate}>
                          {new Date(exp.date).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.txAmount}>-₹{exp.amount.toLocaleString("en-IN")}</Text>
                  </View>
                </View>
              </Swipeable>
            ))
          )}
        </ScrollView>
      )}

      <Modal animationType="slide" transparent visible={editingExpense !== null}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Edit Expense</Text>

            <TextField
              keyboardType="numeric"
              label="Amount *"
              onChangeText={setEditAmount}
              placeholder="0.00"
              value={editAmount}
            />

            <TextField
              label="Merchant"
              onChangeText={setEditMerchant}
              placeholder="e.g. Swiggy, Amazon"
              value={editMerchant}
            />

            <Text style={styles.label}>Category (optional - auto-detected)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryRowWrap}>
              <View style={styles.chipGrid}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setEditCategory(cat === editCategory ? "" : cat)}
                    style={[styles.chip, editCategory === cat ? styles.chipActive : null]}
                  >
                    <Text style={[styles.chipLabel, editCategory === cat ? styles.chipLabelActive : null]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <TextField
              label="Notes"
              onChangeText={setEditNotes}
              placeholder="Optional note"
              value={editNotes}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setEditingExpense(null)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => void handleUpdate()} style={styles.saveBtn}>
                <Text style={styles.saveBtnText}>{saving ? "Saving..." : "Save"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  catBadge: {
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  catText: {
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.xs,
  },
  categoryRowWrap: {
    marginBottom: Spacing.md,
  },
  chip: {
    backgroundColor: Colors.s2,
    borderColor: Colors.b0,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  chipActive: {
    backgroundColor: `${Colors.purple}22`,
    borderColor: Colors.purple,
  },
  chipGrid: {
    flexDirection: "row",
    gap: Spacing.sm,
    paddingRight: Spacing.xl,
  },
  chipLabel: {
    color: Colors.t1,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
  },
  chipLabelActive: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.bodyMedium,
  },
  deleteAction: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.lg,
    width: 72,
  },
  editAction: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.lg,
    width: 72,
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
  label: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
    marginBottom: Spacing.xs,
  },
  lastDate: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
    marginBottom: Spacing.md,
  },
  listContent: {
    paddingBottom: Spacing.xl,
  },
  loader: {
    marginTop: Spacing.lg,
  },
  metaRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: Spacing.xs,
    marginTop: 4,
  },
  modalActions: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  modalOverlay: {
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.45)",
    flex: 1,
    justifyContent: "center",
    padding: Spacing.lg,
  },
  modalSheet: {
    backgroundColor: Colors.s1,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    width: "100%",
  },
  modalTitle: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.display,
    fontSize: Typography.size.lg,
    marginBottom: Spacing.md,
  },
  saveBtn: {
    alignItems: "center",
    backgroundColor: Colors.purple,
    borderRadius: Radius.md,
    flex: 1,
    justifyContent: "center",
    minHeight: 44,
  },
  saveBtnText: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.sm,
  },
  cancelBtn: {
    alignItems: "center",
    backgroundColor: Colors.s2,
    borderRadius: Radius.md,
    flex: 1,
    justifyContent: "center",
    minHeight: 44,
  },
  cancelBtnText: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.sm,
  },
  statCard: {
    backgroundColor: Colors.s1,
    borderRadius: Radius.md,
    flex: 1,
    padding: Spacing.md,
  },
  statLabel: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.xs,
    marginBottom: 4,
  },
  statValue: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.numeric,
    fontSize: Typography.size.sm,
  },
  statsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  swipeableCard: {
    marginBottom: Spacing.sm,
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
    padding: Spacing.md,
  },
  txDate: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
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
