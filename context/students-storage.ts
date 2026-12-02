// context/students-storage.ts
//
// Week 7 Exercise 2 — multi-key AsyncStorage strategy.
//
// Trade-offs vs the single-blob approach used in students-context.tsx:
//
//  Single blob (@student_directory)
//  + Simpler: one read/write per operation
//  + Atomic: the whole list is replaced at once
//  - Less efficient for large lists: the entire JSON is re-serialised on every change
//
//  Multiple keys (@student_<id>)
//  + Fine-grained: only the changed record need be written (but here we save all to stay simple)
//  + Easier to delete a single record without touching others
//  - More complex: loading requires knowing all keys first (getAllKeys + multiGet)
//  - Risk of orphaned keys if a delete is missed
//
// This module exports two helpers (saveStudentsMulti, loadStudentsMulti).
// To activate this strategy, replace the AsyncStorage calls in
// students-context.tsx with these functions.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { Student } from "../data/students";

/** Key prefix for per-student entries */
const KEY_PREFIX = "@student_";

/** Serialise a student id into a storage key */
const keyFor = (id: string) => `${KEY_PREFIX}${id}`;

/**
 * Save every student as an individual key-value pair.
 * Any key with the @student_ prefix that is NOT in the new list is removed
 * so there are no orphaned entries after a delete.
 */
export async function saveStudentsMulti(students: Student[]): Promise<void> {
    // 1. Build the new entries: [[key, value], ...]
    const entries: [string, string][] = students.map((s) => [keyFor(s.id), JSON.stringify(s)]);

    // 2. Find all existing @student_* keys and remove any that are
    //    no longer in the current list (handles deletes cleanly).
    const allKeys = await AsyncStorage.getAllKeys();
    const existingStudentKeys = allKeys.filter((k) => k.startsWith(KEY_PREFIX));
    const newKeySet = new Set(students.map((s) => keyFor(s.id)));
    const orphanedKeys = existingStudentKeys.filter((k) => !newKeySet.has(k));

    if (orphanedKeys.length > 0) {
        await AsyncStorage.multiRemove(orphanedKeys);
    }

    // 3. Write all current students in one batch
    if (entries.length > 0) {
        await AsyncStorage.multiSet(entries);
    }
}

/**
 * Load all students stored under @student_* keys.
 * Returns an empty array if none are found.
 */
export async function loadStudentsMulti(): Promise<Student[]> {
    // 1. Get all keys that belong to students
    const allKeys = await AsyncStorage.getAllKeys();
    const studentKeys = allKeys.filter((k) => k.startsWith(KEY_PREFIX));

    if (studentKeys.length === 0) return [];

    // 2. Batch-read all entries
    const pairs = await AsyncStorage.multiGet(studentKeys);

    // 3. Parse and filter out any nulls (corrupted or missing entries)
    const students: Student[] = [];
    for (const [, value] of pairs) {
        if (value) {
            try {
                students.push(JSON.parse(value) as Student);
            } catch (err) {
                console.error("Failed to parse student from storage:", err);
            }
        }
    }

    // Return in a stable order (by name) so the list is deterministic
    return students.sort((a, b) => a.name.localeCompare(b.name));
}
