// app/(tabs)/statistics.tsx

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import StatBar from "@/components/stat-bar";
import { STORAGE_KEY, useStudents } from "@/context/students-context";

const BAR_COLOURS = ["#0D9488", "#185FA5", "#7C3AED", "#F59E0B", "#EF4444", "#059669"];

export default function Statistics() {
    const { students, dispatch, isLoading } = useStudents();

    // Exercise 3: the timestamp of the last time the app was opened,
    // read from AsyncStorage in its own effect.
    const [lastOpened, setLastOpened] = useState<string | null>(null);

    useEffect(() => {
        AsyncStorage.getItem("@last_opened")
            .then((raw) => {
                if (raw) setLastOpened(new Date(raw).toLocaleString());
            })
            .catch((err) => console.error("last_opened read error:", err));
    }, []);

    // Derived value 1: department breakdown
    // Only recomputes when students changes.
    const deptStats = useMemo(() => {
        const counts: Record<string, number> = {};
        students.forEach((s) => {
            counts[s.department] = (counts[s.department] ?? 0) + 1;
        });
        return Object.entries(counts)
            .map(([dept, count]) => ({ dept, count }))
            .sort((a, b) => b.count - a.count);
    }, [students]);

    // Derived value 2: top skills ranking
    const topSkills = useMemo(() => {
        const counts: Record<string, number> = {};
        students.forEach((s) => {
            s.skills.forEach((skill) => {
                counts[skill] = (counts[skill] ?? 0) + 1;
            });
        });
        return Object.entries(counts)
            .map(([skill, count]) => ({ skill, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
    }, [students]);

    // Week 5 Exercise 1 (used in Week 7 Section 5.2 testing): restore the
    // original list. The save effect persists the reset automatically.
    const handleReset = () => {
        dispatch({ type: "RESET" });
    };

    // Exercise 1: clear the saved data from disk, then restore defaults.
    const confirmClear = async () => {
        // removeItem returns a Promise — await it BEFORE dispatching RESET,
        // so the storage is cleared before the save effect fires again.
        await AsyncStorage.removeItem(STORAGE_KEY);
        dispatch({ type: "RESET" });
    };

    const handleClearStorage = () => {
        const message = "This deletes the saved student list from device storage and restores the default directory. Continue?";

        if (Platform.OS === "web") {
            if (window.confirm(message)) {
                confirmClear();
            }
            return;
        }

        Alert.alert("Clear Storage", message, [
            { text: "Cancel", style: "cancel" },
            { text: "Clear", style: "destructive", onPress: () => void confirmClear() },
        ]);
    };

    if (isLoading) {
        return (
            <SafeAreaView style={[styles.screen, styles.center]}>
                <Text style={styles.loadingText}>Loading…</Text>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.screen}>
            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryNumber}>{students.length}</Text>
                    <Text style={styles.summaryLabel}>Total Students</Text>
                </View>

                <Text style={styles.sectionTitle}>By Department</Text>
                <View style={styles.card}>
                    {deptStats.map(({ dept, count }, i) => (
                        <StatBar key={dept} label={dept} count={count} total={students.length} colour={BAR_COLOURS[i % BAR_COLOURS.length]} />
                    ))}
                </View>

                <Text style={styles.sectionTitle}>Top Skills</Text>
                <View style={styles.card}>
                    {topSkills.map(({ skill, count }, i) => (
                        <View key={skill} style={styles.skillRow}>
                            <Text style={styles.rank}>#{i + 1}</Text>
                            <Text style={styles.skillName}>{skill}</Text>
                            <Text style={styles.skillCount}>
                                {count} student{count !== 1 ? "s" : ""}
                            </Text>
                        </View>
                    ))}
                </View>

                {/* Exercise 3: last-opened timestamp */}
                {lastOpened && (
                    <View style={styles.card}>
                        <Text style={styles.lastOpenedLabel}>Last opened</Text>
                        <Text style={styles.lastOpenedValue}>{lastOpened}</Text>
                    </View>
                )}

                {/* Week 5 Exercise 1 / Week 7 Section 5.2 */}
                <Pressable style={styles.resetButton} onPress={handleReset}>
                    <Text style={styles.resetText}>Reset Directory</Text>
                </Pressable>

                {/* Week 7 Exercise 1 */}
                <Pressable style={styles.clearButton} onPress={handleClearStorage}>
                    <Text style={styles.clearText}>Clear Storage</Text>
                </Pressable>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: "#F0F4F8" },
    center: { justifyContent: "center", alignItems: "center" },
    loadingText: { fontSize: 14, color: "#94A3B8" },
    content: { padding: 16, paddingBottom: 40 },
    summaryCard: { backgroundColor: "#0D1F4E", borderRadius: 14, padding: 24, alignItems: "center", marginBottom: 20 },
    summaryNumber: { fontSize: 48, fontWeight: "800", color: "#FFFFFF" },
    summaryLabel: { fontSize: 14, color: "#CCFBF1", marginTop: 4 },
    sectionTitle: {
        fontSize: 11,
        fontWeight: "700",
        color: "#94A3B8",
        textTransform: "uppercase",
        letterSpacing: 1,
        marginBottom: 10,
        marginTop: 4,
    },
    card: {
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    skillRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
    rank: { fontSize: 14, fontWeight: "700", color: "#0D9488", width: 32 },
    skillName: { flex: 1, fontSize: 14, color: "#334155" },
    skillCount: { fontSize: 12, color: "#94A3B8" },
    lastOpenedLabel: { fontSize: 11, fontWeight: "700", color: "#94A3B8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 },
    lastOpenedValue: { fontSize: 14, color: "#334155" },
    resetButton: {
        backgroundColor: "#0D9488",
        borderRadius: 10,
        paddingVertical: 12,
        alignItems: "center",
        marginBottom: 12,
    },
    resetText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
    clearButton: {
        backgroundColor: "#FFFFFF",
        borderRadius: 10,
        paddingVertical: 12,
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#EF4444",
    },
    clearText: { color: "#EF4444", fontSize: 14, fontWeight: "700" },
});
