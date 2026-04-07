import { Ionicons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { FinGenieHeader } from "../../../src/components/FinGenieHeader";
import { Screen } from "../../../src/components/Screen";
import {
  ExpenseQueryEngine, QueryResult,
} from "../../../src/core/services/ExpenseQueryEngine";
import { useAppStore } from "../../../src/core/services/store";
import { Colors, Radius, Spacing, Typography } from "../../../src/core/theme";

type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  source?: "local" | "gemini";
  loading?: boolean;
};

const SUGGESTIONS = [
  "Last spend on shopping",
  "How much on food this month?",
  "My biggest expense",
  "Did I spend at Swiggy?",
];

export default function ExpenseAssistantScreen() {
  const profile = useAppStore((s) => s.currentProfile);
  const userId = profile?.id ?? "";
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Ask me anything about your expenses. Try \"what was my last spend on food?\" or \"how much did I spend this month?\"",
      source: "local",
    },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const listRef = useRef<FlatList>(null);

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || !userId || thinking) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      text,
    };
    const loadingMsg: Message = {
      id: "loading",
      role: "assistant",
      text: "",
      loading: true,
    };

    setMessages((prev) => [...prev, userMsg, loadingMsg]);
    setInput("");
    setThinking(true);

    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const result: QueryResult = await ExpenseQueryEngine.query(userId, text);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== "loading"),
        {
          id: Date.now().toString() + "_a",
          role: "assistant",
          text: result.answer,
          source: result.source,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== "loading"),
        {
          id: Date.now().toString() + "_err",
          role: "assistant",
          text: "Something went wrong. Please try again.",
          source: "local",
        },
      ]);
    } finally {
      setThinking(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const renderSourceBadge = (source?: "local" | "gemini") => {
    if (!source) return null;
    const isLocal = source === "local";
    return (
      <View
        style={[
          styles.sourceBadge,
          { backgroundColor: isLocal ? Colors.teal : Colors.purple },
        ]}
      >
        <Text style={styles.sourceBadgeText}>{isLocal ? "instant" : "AI"}</Text>
      </View>
    );
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isUser = item.role === "user";

    return (
      <View style={[styles.messageRow, isUser ? styles.messageRowUser : styles.messageRowAssistant]}>
        <View style={[styles.bubble, isUser ? styles.userBubble : styles.assistantBubble]}>
          {item.loading ? (
            <ActivityIndicator color={Colors.purple} />
          ) : (
            <Text style={styles.messageText}>{item.text}</Text>
          )}
        </View>
        {!isUser && !item.loading ? renderSourceBadge(item.source) : null}
      </View>
    );
  };

  return (
    <Screen>
      <FinGenieHeader title="Expense Assistant" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <FlatList
          contentContainerStyle={styles.listContent}
          data={messages}
          keyExtractor={(item) => item.id}
          ref={listRef}
          renderItem={renderMessage}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            messages.length === 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.suggestionsWrap}
              >
                <View style={styles.suggestionsRow}>
                  {SUGGESTIONS.map((suggestion) => (
                    <Pressable
                      key={suggestion}
                      onPress={() => {
                        setInput(suggestion);
                        void handleSend(suggestion);
                      }}
                      style={styles.suggestionChip}
                    >
                      <Text style={styles.suggestionText}>{suggestion}</Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            ) : null
          }
        />

        <View style={styles.inputBar}>
          <TextInput
            onChangeText={setInput}
            placeholder="Ask about your expenses..."
            placeholderTextColor={Colors.t2}
            style={styles.input}
            value={input}
          />

          <Pressable
            disabled={!input.trim() || thinking}
            onPress={() => void handleSend()}
            style={[
              styles.sendBtn,
              (!input.trim() || thinking) ? styles.sendBtnDisabled : null,
            ]}
          >
            <Ionicons color={Colors.white} name="send" size={18} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  assistantBubble: {
    backgroundColor: Colors.s1,
  },
  bubble: {
    borderRadius: Radius.lg,
    maxWidth: "92%",
    padding: Spacing.md,
  },
  flex: {
    flex: 1,
  },
  input: {
    backgroundColor: Colors.s1,
    borderRadius: Radius.full,
    color: Colors.t0,
    flex: 1,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  inputBar: {
    alignItems: "center",
    flexDirection: "row",
    gap: Spacing.sm,
    paddingBottom: Spacing.md,
    paddingTop: Spacing.sm,
  },
  listContent: {
    paddingBottom: Spacing.md,
  },
  messageRow: {
    marginBottom: Spacing.sm,
  },
  messageRowAssistant: {
    alignItems: "flex-start",
  },
  messageRowUser: {
    alignItems: "flex-end",
  },
  messageText: {
    color: Colors.t0,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.sm,
    lineHeight: 20,
  },
  sendBtn: {
    alignItems: "center",
    backgroundColor: Colors.purple,
    borderRadius: Radius.full,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
  sourceBadge: {
    borderRadius: Radius.full,
    marginTop: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  sourceBadgeText: {
    color: Colors.white,
    fontFamily: Typography.fontFamily.bodyMedium,
    fontSize: 10,
  },
  suggestionChip: {
    backgroundColor: Colors.s1,
    borderColor: Colors.b0,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  suggestionText: {
    color: Colors.t1,
    fontFamily: Typography.fontFamily.body,
    fontSize: Typography.size.xs,
  },
  suggestionsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    paddingRight: Spacing.xl,
  },
  suggestionsWrap: {
    marginBottom: Spacing.md,
  },
  userBubble: {
    backgroundColor: `${Colors.purple}33`,
  },
});
