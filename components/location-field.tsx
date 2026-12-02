// components/location-field.tsx

// Week 7 (optional): fetch the device's current city using
// expo-location and report it back to the parent form.
import * as Location from "expo-location";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

interface LocationFieldProps {
    // Called with the detected city name (or null if detection failed)
    onCityDetected: (city: string | null) => void;
}

export default function LocationField({ onCityDetected }: LocationFieldProps) {
    const [city, setCity] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchLocation = async () => {
        setLoading(true);
        setError(null);
        try {
            // Ask for permission first — foreground access is enough here
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== "granted") {
                setError("Permission denied");
                onCityDetected(null);
                setLoading(false);
                return;
            }

            // Balanced accuracy keeps the GPS fix quick
            const loc = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            });

            // Reverse-geocode the coordinates into a city name
            const results = await Location.reverseGeocodeAsync({
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
            });

            const detected = results[0]?.city ?? null;
            setCity(detected);
            onCityDetected(detected);
        } catch (err) {
            console.error("Location fetch error:", err);
            setError("Could not detect location");
            onCityDetected(null);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View>
            <Pressable style={[styles.button, loading && styles.buttonDisabled]} onPress={fetchLocation} disabled={loading}>
                {loading ? <ActivityIndicator color="#0D9488" /> : <Text style={styles.buttonText}>Use My Location</Text>}
            </Pressable>
            {city && <Text style={styles.result}>Detected city: {city}</Text>}
            {error && <Text style={styles.error}>{error}</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    button: {
        borderWidth: 1,
        borderColor: "#0D9488",
        borderRadius: 8,
        paddingVertical: 10,
        alignItems: "center",
        marginBottom: 16,
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    buttonText: {
        color: "#0D9488",
        fontSize: 13,
        fontWeight: "700",
    },
    result: {
        fontSize: 13,
        color: "#0D9488",
        marginBottom: 8,
        marginTop: -8,
    },
    error: {
        fontSize: 13,
        color: "#EF4444",
        marginBottom: 8,
        marginTop: -8,
    },
});
