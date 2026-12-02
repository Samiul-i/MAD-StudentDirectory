// context/students-context.tsx

// Week 7: AsyncStorage — key/value storage that survives app restarts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useReducer, useState } from "react";
import { STUDENTS } from "../data/students";
import { StudentsAction, StudentsState, studentsReducer } from "./students-reducer";

// ── Context shape ────────────────────────────────────────
// Any component that consumes this context receives both
// the current list AND the dispatch function to update it.
// Week 7: isLoading is true while the saved list is being read
// from disk. Consumers should gate rendering on it.
interface StudentsContextValue {
    students: StudentsState;
    dispatch: React.Dispatch<StudentsAction>;
    isLoading: boolean;
}

// createContext requires a default value.
// We use null and guard against it in the custom hook below.
const StudentsContext = createContext<StudentsContextValue | null>(null);

// Week 7: the single key under which the student list is stored.
// The '@' prefix is the AsyncStorage convention for app keys.
export const STORAGE_KEY = "@student_directory";
// Exercise 3: key for the last-opened timestamp.
export const LAST_OPENED_KEY = "@last_opened";

// ── Provider component ───────────────────────────────────
// Wraps the app and supplies state to all children.
interface StudentsProviderProps {
    children: React.ReactNode;
}

export function StudentsProvider({ children }: StudentsProviderProps) {
    // useReducer wires the reducer function to the initial state.
    // dispatch is a stable function — safe to pass without useCallback.
    const [students, dispatch] = useReducer(studentsReducer, STUDENTS);

    // Week 7: true until the load effect finishes. The save effect
    // skips while this is true so it cannot overwrite the saved
    // list with the default STUDENTS array before loading completes.
    const [isLoading, setIsLoading] = useState(true);

    // ── LOAD: read saved data from disk on mount ──────────
    // Two separate effects, NOT one: load runs once ([]),
    // save runs whenever students changes ([students, isLoading]).
    useEffect(() => {
        AsyncStorage.getItem(STORAGE_KEY)
            .then((raw) => {
                if (raw) {
                    const saved = JSON.parse(raw) as StudentsState;
                    dispatch({ type: "LOAD", payload: saved });
                }
            })
            .catch((err) => console.error("AsyncStorage load error:", err))
            .finally(() => setIsLoading(false));

        // Exercise 3: record when the app was last opened, right
        // after the student list is loaded.
        AsyncStorage.setItem(LAST_OPENED_KEY, new Date().toISOString()).catch((err) =>
            console.error("AsyncStorage last-opened save error:", err)
        );
    }, []); // [] — run once on mount only

    // ── SAVE: write to disk whenever students changes ─────
    useEffect(() => {
        // Skip saving during the initial load phase
        if (isLoading) return;
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(students)).catch((err) =>
            console.error("AsyncStorage save error:", err)
        );
    }, [students, isLoading]); // re-run when students or isLoading changes

    return (
        <StudentsContext.Provider value={{ students, dispatch, isLoading }}>{children}</StudentsContext.Provider>
    );
}

// ── Custom hook ──────────────────────────────────────────
// Wraps useContext with a guard: throws a helpful error if
// a component tries to use this hook outside the Provider.
export function useStudents(): StudentsContextValue {
    const ctx = useContext(StudentsContext);
    if (!ctx) {
        throw new Error("useStudents must be used inside a StudentsProvider");
    }
    return ctx;
}
