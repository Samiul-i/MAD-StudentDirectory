// components/student-detail.tsx — API version (Week 8)

import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useEffect, useState } from "react";
import { useStudents } from "../context/students-context";
import { Student } from "../data/students";
import { api } from "../services/api";
import { showAlert } from "../services/alert";

interface StudentDetailProps {
    student: Student;
}

export default function StudentDetail({ student }: StudentDetailProps) {
    // Week 5: dispatch is available from the global context
    const { dispatch } = useStudents();

    // Feature 1: the freshest copy of the student, fetched from
    // GET /students/:id every time the detail card opens.
    const [current, setCurrent] = useState<Student>(student);

    // Feature 2: edit-bio mode state
    const [editing, setEditing] = useState(false);
    const [bioDraft, setBioDraft] = useState(student.bio);
    const [saving, setSaving] = useState(false);

    // Feature 1: refetch the student from the server when the card
    // opens, so the card always shows fresh server data.
    useEffect(() => {
        let cancelled = false;
        setCurrent(student); // instant placeholder, then the server copy
        setBioDraft(student.bio);

        api.get<Student>(`/students/${student.id}`)
            .then(({ data }) => {
                if (cancelled) return;
                setCurrent(data);
                setBioDraft(data.bio);
                // Keep the context copy in sync with the server
                dispatch({ type: "UPDATE_STUDENT", payload: data });
            })
            .catch(() => {
                // 404 means the student was removed elsewhere — silently
                // keep showing what we have; other errors are noise here.
            });

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [student.id]);

    // Week 8: DELETE on the server first, dispatch only after it confirms.
    const removeStudent = async () => {
        try {
            await api.delete(`/students/${current.id}`);
            // Only remove from context after the server confirms
            dispatch({ type: "REMOVE_STUDENT", payload: current.id });
        } catch {
            showAlert("Error", "Could not remove student. Is the server running?");
        }
    };

    // Ask for confirmation, then remove the student from the global list.
    // Alert.alert does nothing in the web browser, so on web we use the
    // browser's own confirm dialog instead.
    const handleRemove = () => {
        const message = `Remove ${current.name} from the directory?`;

        if (Platform.OS === "web") {
            if (window.confirm(message)) {
                void removeStudent();
            }
            return;
        }

        Alert.alert("Remove Student", message, [
            { text: "Cancel", style: "cancel" },
            { text: "Remove", style: "destructive", onPress: () => void removeStudent() },
        ]);
    };

    // Feature 2: save the edited bio via PATCH /students/:id.
    // Only the bio field is sent — the server merges it.
    const handleSaveBio = async () => {
        setSaving(true);
        try {
            const { data } = await api.patch<Student>(`/students/${current.id}`, { bio: bioDraft.trim() });
            dispatch({ type: "UPDATE_STUDENT", payload: data });
            setCurrent(data);
            setEditing(false);
        } catch {
            showAlert("Error", "Could not update bio. Is the server running?");
        } finally {
            setSaving(false);
        }
    };

    return (
        <View style={styles.card}>
            {/* Header row: name + department */}
            <Text style={styles.name}>{current.name}</Text>
            <Text style={styles.department}>{current.department}</Text>
            <Text style={styles.idBadge}>ID: {current.studentId}</Text>
            {/* Week 7 (optional): show city if recorded */}
            {current.city && <Text style={styles.cityBadge}>📍 {current.city}</Text>}

            <View style={styles.divider} />

            {/* Bio — with Feature 2's edit mode */}
            <Text style={styles.sectionLabel}>About</Text>
            {editing ? (
                <View>
                    <TextInput
                        style={styles.bioInput}
                        value={bioDraft}
                        onChangeText={setBioDraft}
                        multiline
                        placeholder="Update the bio..."
                    />
                    <View style={styles.editActions}>
                        <Pressable style={styles.saveButton} onPress={() => void handleSaveBio()} disabled={saving}>
                            <Text style={styles.saveButtonText}>{saving ? "Saving..." : "Save"}</Text>
                        </Pressable>
                        <Pressable style={styles.cancelButton} onPress={() => setEditing(false)} disabled={saving}>
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </Pressable>
                    </View>
                </View>
            ) : (
                <View style={styles.bioRow}>
                    <Text style={styles.bio}>{current.bio}</Text>
                    {/* Feature 2: reveal the bio editor */}
                    <Pressable style={styles.editBioButton} onPress={() => setEditing(true)}>
                        <Text style={styles.editBioText}>Edit Bio</Text>
                    </Pressable>
                </View>
            )}

            {/* Skills */}
            <Text style={styles.sectionLabel}>Skills</Text>
            <View style={styles.skillsRow}>
                {current.skills.map((skill, index) => (
                    <View key={index} style={styles.skillBadge}>
                        <Text style={styles.skillText}>{skill}</Text>
                    </View>
                ))}
            </View>

            {/* Week 5: remove this student from the directory */}
            <Pressable style={styles.removeButton} onPress={handleRemove}>
                <Text style={styles.removeText}>Remove from Directory</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        margin: 12,
        padding: 20,
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        elevation: 3,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
    },
    name: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#0D1F4E",
        marginBottom: 2,
    },
    department: {
        fontSize: 13,
        color: "#0D9488",
        marginBottom: 6,
    },
    idBadge: {
        fontSize: 11,
        color: "#0D9488",
        backgroundColor: "#E1F5EE",
        alignSelf: "flex-start",
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 20,
        overflow: "hidden",
        marginBottom: 14,
    },
    divider: {
        height: 1,
        backgroundColor: "#F1F5F9",
        marginBottom: 14,
    },
    sectionLabel: {
        fontSize: 11,
        fontWeight: "700",
        color: "#94A3B8",
        textTransform: "uppercase",
        letterSpacing: 1,
        marginBottom: 6,
    },
    bioRow: {
        flexDirection: "row",
        alignItems: "flex-start",
    },
    bio: {
        flex: 1,
        fontSize: 13,
        color: "#64748B",
        lineHeight: 20,
        marginBottom: 14,
    },
    editBioButton: {
        borderWidth: 1,
        borderColor: "#0D9488",
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 5,
        marginLeft: 8,
        marginTop: 2,
    },
    editBioText: {
        color: "#0D9488",
        fontSize: 12,
        fontWeight: "700",
    },
    bioInput: {
        borderWidth: 1,
        borderColor: "#CBD5E1",
        borderRadius: 8,
        padding: 10,
        fontSize: 13,
        color: "#334155",
        minHeight: 80,
        textAlignVertical: "top",
        marginBottom: 8,
    },
    editActions: {
        flexDirection: "row",
        gap: 8,
        marginBottom: 14,
    },
    saveButton: {
        backgroundColor: "#0D9488",
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    saveButtonText: {
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: "700",
    },
    cancelButton: {
        borderWidth: 1,
        borderColor: "#CBD5E1",
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    cancelButtonText: {
        color: "#64748B",
        fontSize: 13,
        fontWeight: "700",
    },
    skillsRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    skillBadge: {
        backgroundColor: "#EFF6FF",
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: "#BFDBFE",
    },
    skillText: {
        fontSize: 12,
        color: "#1D4ED8",
        fontWeight: "500",
    },
    removeButton: {
        marginTop: 16,
        paddingVertical: 10,
        alignItems: "center",
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#EF4444",
    },
    cityBadge: {
        fontSize: 11,
        color: "#1D4ED8",
        backgroundColor: "#EFF6FF",
        alignSelf: "flex-start",
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 20,
        overflow: "hidden",
        marginTop: 6,
        marginBottom: 10,
    },
    removeText: {
        color: "#EF4444",
        fontSize: 13,
        fontWeight: "600",
    },
});
