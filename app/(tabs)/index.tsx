import { RotateCcw } from "lucide-react-native";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";

export default function HomeScreen() {
  const onRefresh = () => {
    console.log("Refresh pressed");
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Townr Header */}
      <View style={styles.header}>
        <Text style={styles.brand}>🗺️ Townr</Text>

        <Pressable onPress={onRefresh} style={styles.refreshBtn}>
          <RotateCcw size={18} color="#111" />
          <Text style={styles.refreshText}>Refresh</Text>
        </Pressable>
      </View>

      {/* Beginner Test Card */}
      <View style={styles.body}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Example Place</Text>
          <Text style={styles.cardSub}>123 Main St • Food & Drink</Text>
          <Text style={styles.hint}>Next: we’ll make this swipeable →</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },

  header: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#eee",
  },

  brand: { fontSize: 18, fontWeight: "700" },

  refreshBtn: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: "#f4f4f5",
  },

  refreshText: { fontSize: 14, fontWeight: "600" },

  body: { flex: 1, justifyContent: "center", alignItems: "center" },

  card: {
    width: "88%",
    borderRadius: 18,
    padding: 16,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },

  cardTitle: { fontSize: 18, fontWeight: "700" },
  cardSub: { marginTop: 6, color: "#555" },
  hint: { marginTop: 18, color: "#999" },
});