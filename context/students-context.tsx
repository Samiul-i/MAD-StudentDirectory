// context/students-context.tsx — API version (Week 8)

import React, { createContext, useContext, useEffect, useReducer, useState } from "react";
import { api } from "../services/api";
import { StudentsAction, StudentsState, studentsReducer } from "./students-reducer";

// ── Context shape ────────────────────────────────────────
// Week 8: the server is the single source of truth. isLoading gates
// rendering while the first fetch is in flight; error holds a
// human-readable message when the server is unreachable.
interface StudentsContextValue {
    students: StudentsState;
    dispatch: React.Dispatch<StudentsAction>;
    isLoading: boolean;
    error: string | null;
    // Re-fetch the list from the server (used by the Refresh button
    // on the Statistics screen and after a server restart).
    refresh: () => Promise<void>;
}

const StudentsContext = createContext<StudentsContextValue | null>(null);

interface StudentsProviderProps {
    children: React.ReactNode;
}

export function StudentsProvider({ children }: StudentsProviderProps) {
    // The server is the source of truth, so we start with an EMPTY
    // list — not the static STUDENTS array. Starting with defaults
    // would misrepresent what the server actually holds.
    const [students, dispatch] = useReducer(studentsReducer, []);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Shared fetch logic so the mount load and the Refresh button
    // behave identically.
    const fetchStudents = async () => {
        try {
            const { data } = await api.get<StudentsState>("/students");
            dispatch({ type: "LOAD", payload: data });
            setError(null);
        } catch (err) {
            setError("Could not load students. Is the server running?");
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    // Load the student list from the server on mount
    useEffect(() => {
        void fetchStudents();
    }, []); // [] — run once on mount only

    return (
        <StudentsContext.Provider value={{ students, dispatch, isLoading, error, refresh: fetchStudents }}>
            {children}
        </StudentsContext.Provider>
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
