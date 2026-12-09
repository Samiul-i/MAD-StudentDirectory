import { router } from "expo-router";
// Week 7: ActivityIndicator shown while AsyncStorage data loads
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import StudentItem from "@/components/student-item";
import { Student } from "@/data/students";
import { SafeAreaView } from "react-native-safe-area-context";
import SearchBar from "@/components/search-bar";
import { useCallback, useEffect, useRef, useState } from "react";
// NEW: import the StudentDetail component to show student details when selected
import StudentDetail from "@/components/student-detail";
// NEW (Week 5): read the student list from the global context
import { useStudents } from "@/context/students-context";
// NEW (Week 6): custom debounce hook
import { useDebounce } from "@/hooks/use-debounce";
// Week 8: the shared axios instance for server-side search
import { api } from "@/services/api";

export default function HomeScreen() {
    // State 1: the current search query
    const [query, setQuery] = useState<string>("");

    // NEW (Week 6): a ref to the search TextInput, so we can focus it from code
    const searchRef = useRef<TextInput>(null);

    // NEW (Week 6): focus the search bar 300ms after mount (lets the tab animation finish)
    useEffect(() => {
        const timer = setTimeout(() => {
            searchRef.current?.focus();
        }, 300);
        return () => clearTimeout(timer);
    }, []); // [] — run once on mount only

    // NEW (Week 6): debounce the query. The filter only runs 300ms after typing stops
    const debouncedQuery = useDebounce(query, 300);

    // Week 5: read students directly from the global context
    // Week 7: also read isLoading to gate rendering
    // Week 8: error is set when the server is unreachable
    const { students, isLoading, error } = useStudents();

    // NEW: State 2: the currently selected student (null = none selected)
    const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

    // NEW: Toggle selection: tap same student to select and deselect
    // NEW (Week 6): useCallback. Empty deps are correct: only the stable setter is used
    const handleSelect = useCallback((student: Student) => {
        setSelectedStudent((prev) => (prev?.id === student.id ? null : student));
    }, []);

    // NEW (Week 5): derive the selected student from the global list.
    // If the selected student was removed, this becomes null and the
    // detail panel closes on its own.
    const selected = students.find((s) => s.id === selectedStudent?.id) ?? null;

    // ── Feature 3: server-side search ─────────────────────
    // The search bar no longer filters the client-side list. When the
    // user types, the debounced query is sent to the server as the ?q=
    // query parameter and the SERVER filters the list before returning it.
    //
    // Trade-offs, client-side vs server-side filtering:
    // - Client-side (Week 6): zero network traffic after the initial load,
    //   instant results, but only filters data the app already has —
    //   stale if other devices changed the list, and scales badly when
    //   the dataset grows beyond what fits in memory.
    // - Server-side (this): always filters the authoritative, up-to-date
    //   data; the server can use a database index, so it scales to large
    //   datasets; but every search costs a network round-trip, so results
    //   lag by the request latency (which is why we debounce), and the
    //   server is a single point of failure.
    const [searchResults, setSearchResults] = useState<Student[]>([]);

    useEffect(() => {
        // No query: show the full context list, no request needed
        if (!debouncedQuery) {
            setSearchResults([]);
            return;
        }

        let cancelled = false;
        api.get<Student[]>("/students", { params: { q: debouncedQuery } })
            .then(({ data }) => {
                if (!cancelled) setSearchResults(data);
            })
            .catch(() => {
                // On failure keep showing the previous results; the main
                // error guard only covers the initial load.
            });

        return () => {
            cancelled = true;
        };
    }, [debouncedQuery]);

    // What the FlatList renders: the server's filtered results while
    // searching, otherwise the full context list.
    const displayed = debouncedQuery ? searchResults : students;

    // Week 7/8: loading guard. Placed AFTER all hooks and directly before
    // the final return, so hook order stays the same on every render.
    if (isLoading) {
        return (
            <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#F0F4F8" }}>
                <ActivityIndicator size="large" color="#0D9488" />
                <Text style={{ marginTop: 12, color: "#64748B" }}>Loading students...</Text>
            </View>
        );
    }

    // Week 8: error state — the server is unreachable or crashed
    if (error) {
        return (
            <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 24, backgroundColor: "#F0F4F8" }}>
                <Text style={{ fontSize: 18, fontWeight: "bold", color: "#EF4444" }}>Connection Error</Text>
                <Text style={{ color: "#64748B", marginTop: 8, textAlign: "center" }}>{error}</Text>
            </View>
        );
    }

    return (
        // View is the container that contains the list of students.
        <SafeAreaView style={styles.container}>
            <View style={styles.titleBar}>
                <Text style={styles.title}>Student Directory</Text>
                {/* NEW (Week 5): navigate to the AddStudent screen, no prop passing needed */}
                <Pressable style={styles.addButton} onPress={() => router.push("/(tabs)/add-student")}>
                    <Text style={styles.addButtonText}>+ Add</Text>
                </Pressable>
            </View>

            {/* update the value and onChangeText function in the Search Bar */}
            <SearchBar ref={searchRef} value={query} onChangeText={setQuery} />

            <FlatList
                data={displayed}
                keyExtractor={(item) => item.id}
                // NEW: update the onPress handler to toggle selection and pass isSelected prop to StudentItem
                // and the isSelected prop is used to conditionally style the selected student item in the list (e.g., highlight it)
                renderItem={({ item }) => <StudentItem student={item} onPress={handleSelect} isSelected={selectedStudent?.id === item.id} />}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={styles.emptyText}>No students match &ldquo;{query}&rdquo;</Text>
                    </View>
                }
            />

            {/* NEW: Detail panel — only shown when a student is selected */}
            {selected && <StudentDetail student={selected} />}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F0F4F8",
    },
    titleContainer: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    stepContainer: {
        gap: 8,
        marginBottom: 8,
    },
    reactLogo: {
        height: 178,
        width: 290,
        bottom: 0,
        left: 0,
        position: "absolute",
    },
    titleBar: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 14,
        backgroundColor: "#0D1F4E",
    },
    title: {
        fontSize: 20,
        fontWeight: "bold",
        color: "#FFFFFF",
    },
    addButton: {
        backgroundColor: "#0D9488",
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 8,
    },
    addButtonText: {
        color: "#FFFFFF",
        fontWeight: "700",
        fontSize: 13,
    },
    count: {
        fontSize: 12,
        color: "#CCFBF1",
    },
    empty: {
        padding: 40,
        alignItems: "center",
    },
    emptyText: {
        fontSize: 14,
        color: "#94A3B8",
    },
});
