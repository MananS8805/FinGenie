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
import { Ionicons } from "@expo/vector-icons";

import { Button } from "../../../src/components/Button";
import { FinGenieHeader } from "../../../src/components/FinGenieHeader";
import { Screen } from "../../../src/components/Screen";
import { TextField } from "../../../src/components/TextField";
import { api, Expense, CreateExpenseInput } from "../../../src/core/services/FinGenieApi";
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

export default function ExpensesScreen() {
  const profile = useAppStore((state) => state.currentProfile);
  const userId = profile?.id ?? "";

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [category, setCategory] = useState("");
  const [notes, setNotes] = useState("");
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editMerchant, setEditMerchant] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [recurring, setRecurring] = useState<Awaited<ReturnType<typeof api.getRecurringExpenses>>>([]);
  const [exporting, setExporting] = useState(false);
  const swipeRefs = useRef<Record<string, Swipeable | null>>({});

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    const loadInitialData = async (id: string) => {
      const [recRes] = await Promise.all([
        api.getRecurringExpenses(id),
        fetchExpenses(id),
      ]);
      setRecurring(recRes);
    };

    void loadInitialData(userId);
  }, [userId]);

  const fetchExpenses = async (uid?: string) => {
    const id = uid || userId;
    if (!id) return;

    try {
      const res = await api.getExpenses(id);
      setExpenses(res);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    const parsedAmount = Number.parseFloat(amount);
    if (!amount || !userId || Number.isNaN(parsedAmount) || parsedAmount <= 0) return;

    setSaving(true);
    try {
      const payload: CreateExpenseInput = {
        amount: parsedAmount,
        category: category || undefined,
        merchant,
        notes,
      };

      const newExpense = await api.createExpense(userId, payload);

      setExpenses((prev) => [newExpense as Expense, ...prev]);

      setShowModal(false);
      setAmount("");
      setMerchant("");
      setCategory("");
      setNotes("");
    } catch (error) {
      console.error("Failed to save expense:", error);
    } finally {
      setSaving(false);
    }
  };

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
        setExpenses((prev) =>
          prev.map((e) => (e.id === editingExpense.id ? (updated as Expense) : e))
        );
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
      <FinGenieHeader
        rightAction={{
          accessibilityLabel: "Add expense",
          icon: "add",
          onPress: () => setShowModal(true),
        }}
        title="Expenses"
      />

      {loading ? (
        <ActivityIndicator color={Colors.purple} style={styles.loader} />
      ) : (
        <>
          {recurring.length > 0 ? (
            <View style={styles.subscriptionsWrap}>
              <Text style={styles.subscriptionsTitle}>Subscriptions</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.subscriptionsRow}>
                  {recurring.map((sub) => (
                    <View
                      key={`${sub.merchant}-${sub.lastDate}`}
                      style={[
                        styles.subscriptionCard,
                        {
                          borderColor:
                            sub.daysSinceExpected > 3
                              ? Colors.red
                              : sub.daysSinceExpected > 0
                                ? Colors.amber
                                : Colors.teal,
                        },
                      ]}
                    >
                      <Text style={styles.subscriptionMerchant}>{sub.merchant}</Text>
                      <Text style={styles.subscriptionAmount}>
                        ~₹{sub.avgAmount.toLocaleString("en-IN")}/month
                      </Text>
                      <Text style={styles.subscriptionDate}>
                        Due {new Date(sub.nextExpectedDate).toLocaleDateString("en-IN")}
                      </Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>
          ) : null}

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

            <Button
              label={exporting ? "Generating PDF..." : "Export monthly report"}
              onPress={() => void handleExport()}
              style={styles.exportBtn}
              variant="ghost"
            />
          </ScrollView>
        </>
      )}

      <Modal animationType="slide" transparent visible={showModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Add Expense</Text>

            <TextField
              keyboardType="numeric"
              label="Amount *"
              onChangeText={setAmount}
              placeholder="0.00"
              value={amount}
            />

            <TextField
              label="Merchant"
              onChangeText={setMerchant}
              placeholder="e.g. Swiggy, Amazon"
              value={merchant}
            />

            <Text style={styles.label}>Category (optional - auto-detected)</Text>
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
              label="Notes"
              onChangeText={setNotes}
              placeholder="Optional note"
              value={notes}
            />

            <View style={styles.modalActions}>
              <Button
                label="Cancel"
                onPress={() => setShowModal(false)}
                style={styles.cancelBtn}
                variant="ghost"
              />
              <Button label={saving ? "Saving..." : "Save expense"} onPress={handleAdd} style={styles.saveBtn} />
            </View>
          </View>
        </View>
      </Modal>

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
              <Button
                label="Cancel"
                onPress={() => setEditingExpense(null)}
                style={styles.cancelBtn}
                variant="ghost"
              />
              <Button
                label={saving ? "Updating..." : "Update expense"}
                onPress={handleUpdate}
                style={styles.saveBtn}
              />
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
  catBadge: {
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  categoryRowWrap: {
    marginBottom: Spacing.lg,
    marginTop: Spacing.sm,
  },
  catText: {
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.xs,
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
  empty: {
    alignItems: "center",
    padding: Spacing.xl,
  },
  emptyEmoji: {
    fontSize: 32,
    marginBottom: Spacing.sm,
  },
  emptyText: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
  },
  exportBtn: {
    borderColor: Colors.gold,
    marginBottom: Spacing.xl,
    marginTop: Spacing.lg,
  },
  editAction: {
    alignItems: "center",
    backgroundColor: `${Colors.teal}33`,
    borderRadius: Radius.lg,
    height: "100%",
    justifyContent: "center",
    width: 72,
  },
  deleteAction: {
    alignItems: "center",
    backgroundColor: `${Colors.red}33`,
    borderRadius: Radius.lg,
    height: "100%",
    justifyContent: "center",
    width: 72,
  },
  label: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.sm,
    marginTop: Spacing.sm,
  },
  listContent: {
    padding: Spacing.lg,
  },
  loader: {
    marginTop: Spacing.xl,
  },
  metaRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: 2,
  },
  modalActions: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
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
  saveBtn: {
    flex: 2,
  },
  subscriptionAmount: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.numeric,
    fontSize: Typography.size.sm,
    marginTop: Spacing.xs,
  },
  subscriptionCard: {
    backgroundColor: Colors.s1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    minWidth: 170,
    padding: Spacing.md,
  },
  subscriptionDate: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.xs,
    marginTop: Spacing.xs,
  },
  subscriptionMerchant: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.sm,
  },
  subscriptionsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  subscriptionsTitle: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.display,
    fontSize: Typography.size.lg,
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  subscriptionsWrap: {
    marginTop: Spacing.sm,
  },
  swipeableCard: {
    borderRadius: Radius.lg,
    marginBottom: Spacing.sm,
    overflow: "hidden",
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
    backgroundColor: Colors.s1,
    borderRadius: Radius.lg,
    flexDirection: "row",
    gap: Spacing.md,
    padding: Spacing.md,
  },
  txDate: {
    color: Colors.t2,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.xs,
  },
  txEmoji: {
    fontSize: 22,
  },
  txIcon: {
    alignItems: "center",
    borderRadius: Radius.md,
    height: 46,
    justifyContent: "center",
    width: 46,
  },
  txMerchant: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: Typography.size.sm,
  },
});
