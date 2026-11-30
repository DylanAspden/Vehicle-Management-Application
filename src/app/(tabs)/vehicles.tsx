import { useCallback, useState } from "react";
import {
  Alert,
  View,
  Text,
  Pressable,
  ScrollView,
  useColorScheme,
} from "react-native";
import { useFocusEffect, Link } from "expo-router";
import { theme, ui } from "@/constants/theme";
import { VehicleProfile } from "@/models";
import {
  createVehicleProfileAsync,
  loadVehiclesTabStateAsync,
  prepareVehiclesScreenAsync,
  selectActiveVehicleForDashboard,
} from "@/controllers/VehicleController";

export default function VehiclesScreen() {
  const colorScheme = useColorScheme();
  const currentTheme = colorScheme === "dark" ? theme.dark : theme.light;

  const [vehicles, setVehicles] = useState<VehicleProfile[]>([]);
  const [activeVehicleId, setActiveVehicleId] = useState<number | null>(null);

  const showPopup = (title: string, message: string) => {
    Alert.alert(title, message, [{ text: "OK" }]);
  };

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const res = await prepareVehiclesScreenAsync();
        if (!active) return;
        if (!res.ok) {
          showPopup("Database Error", res.error);
          return;
        }
        setVehicles(res.data.vehicles);
        setActiveVehicleId(res.data.activeVehicleId);
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  const onSelectActivePress = (vehicleId: number) => {
    const res = selectActiveVehicleForDashboard(vehicleId);
    if (!res.ok) {
      showPopup("Selection Failed", res.error);
      return;
    }
    setActiveVehicleId(res.data);
  };

  const onQuickAddSamplePress = async () => {
    const res = await createVehicleProfileAsync({
      make: "Toyota",
      model: "Camry Hybrid",
      year: 2023,
      current_mileage: 38400,
      registration: "ABC123",
    });
    if (!res.ok) {
      showPopup("Could Not Save Vehicle", res.error);
      return;
    }

    const refreshed = await loadVehiclesTabStateAsync();
    if (refreshed.ok) {
      setVehicles(refreshed.data.vehicles);
      setActiveVehicleId(refreshed.data.activeVehicleId);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: currentTheme.background }}
      contentContainerStyle={{
        flexGrow: 1,
        padding: 16,
        paddingVertical: 80,
        alignItems: "center",
      }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[ui.typography.title, { color: currentTheme.text }]}>
        Vehicles
      </Text>

      <Link
        href="/modals/add-vehicle"
        style={[
          ui.controls.LinkButton,
          {
            color: currentTheme.text,
            backgroundColor: currentTheme.btnBackground,
          },
        ]}
      >
        Add Vehicle
      </Link>

      <Pressable
        onPress={onQuickAddSamplePress}
        style={[
          ui.controls.primaryButton,
          { backgroundColor: currentTheme.btnBackground, marginTop: 8 },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Quick add sample vehicle"
      >
        <Text style={[ui.typography.headerTitle, { color: currentTheme.text }]}>
          Quick Add Sample Vehicle
        </Text>
      </Pressable>

      {vehicles.map((item) => {
        const isSelected = item.vehicle_id === activeVehicleId;
        return (
          <View
            key={item.vehicle_id}
            style={{
              width: "100%",
              padding: 12,
              marginTop: 10,
              borderRadius: 10,
              backgroundColor: isSelected
                ? currentTheme.btnBackground
                : "transparent",
            }}
          >
            <Text
              style={[ui.typography.subtitle, { color: currentTheme.text }]}
            >
              {isSelected ? "Active · " : ""}
              {item.year} {item.make} {item.model} ({item.registration}) ·{" "}
              {item.current_mileage} km
            </Text>

            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
              <Pressable
                onPress={() => onSelectActivePress(item.vehicle_id)}
                style={[
                  ui.controls.primaryButton,
                  { backgroundColor: currentTheme.btnBackground },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Select ${item.make} ${item.model} for dashboard`}
              >
                <Text style={{ color: currentTheme.text }}>
                  {isSelected ? "Selected" : "Set Active"}
                </Text>
              </Pressable>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}
