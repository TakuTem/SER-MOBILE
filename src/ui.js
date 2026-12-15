import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

export const colors = {
  bg: "#0B101A",
  card: "#141A24",
  line: "#2A3344",
  text: "#F4F7FB",
  muted: "#93A0B5",
  accent: "#1B91D7",
  danger: "#E15B64",
  ok: "#3DDC97",
};

export function ScreenTitle({ title, subtitle }) {
  return (
    <View style={styles.titleBlock}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function Field({ label, value, onChangeText, secureTextEntry, placeholder, autoCapitalize }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        placeholder={placeholder}
        placeholderTextColor="#66758A"
        autoCapitalize={autoCapitalize || "none"}
        autoCorrect={false}
        style={styles.input}
      />
    </View>
  );
}

export function Button({ label, onPress, disabled, tone }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.button, tone === "ghost" && styles.ghost, disabled && styles.disabled]}
    >
      <Text style={[styles.buttonText, tone === "ghost" && styles.ghostText]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children }) {
  return <View style={styles.card}>{children}</View>;
}

export function ErrorText({ children }) {
  if (!children) return null;
  return <Text style={styles.error}>{children}</Text>;
}

export function money(value) {
  const amount = Number(value);
  if (Number.isNaN(amount)) return "R0";
  return `R${amount.toFixed(0)}`;
}

const styles = StyleSheet.create({
  titleBlock: { marginBottom: 16 },
  title: { color: colors.text, fontSize: 28, fontWeight: "800" },
  subtitle: { color: colors.muted, marginTop: 4, fontSize: 14 },
  field: { marginBottom: 12 },
  label: { color: colors.muted, fontSize: 12, fontWeight: "700", marginBottom: 6, letterSpacing: 0.4 },
  input: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 12,
    color: colors.text,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  ghost: { backgroundColor: "transparent", borderWidth: 1, borderColor: colors.line },
  ghostText: { color: colors.text },
  disabled: { opacity: 0.5 },
  buttonText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginBottom: 12,
  },
  error: { color: colors.danger, marginTop: 8, marginBottom: 4 },
});
