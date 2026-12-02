// context/students-reducer.ts

import { Student, STUDENTS } from "../data/students";

// ── State shape ─────────────────────────────────────────
// The reducer manages an array of students.
// This type alias makes it clear what the state is.
export type StudentsState = Student[];

// ── Action union type ────────────────────────────────────
// Every possible mutation is a named action object.
// TypeScript's union type ensures only valid actions can be dispatched.
export type StudentsAction =
    | { type: "ADD_STUDENT"; payload: Student }
    | { type: "REMOVE_STUDENT"; payload: string } // payload = student id
    | { type: "RESET" }
    // Week 7: LOAD replaces the entire list with the array hydrated
    // from AsyncStorage. Dispatched once, on app startup.
    | { type: "LOAD"; payload: Student[] };

// ── Reducer function ─────────────────────────────────────
// Takes current state + an action, returns the next state.
// Never mutates state directly — always returns a new array.
export function studentsReducer(state: StudentsState, action: StudentsAction): StudentsState {
    switch (action.type) {
        case "ADD_STUDENT":
            // Prepend the new student so it appears at the top of the list
            return [action.payload, ...state];

        case "REMOVE_STUDENT":
            // Return all students except the one with the matching id
            return state.filter((s) => s.id !== action.payload);

        case "RESET":
            // Replace the entire list with the original static data
            return STUDENTS;

        // Week 7: replace the whole list in one dispatch — one state
        // update, one render, no cascading saves from ADD_STUDENT loops.
        case "LOAD":
            return action.payload;

        default:
            // Unknown action — return state unchanged
            return state;
    }
}
