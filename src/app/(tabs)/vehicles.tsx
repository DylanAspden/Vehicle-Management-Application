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

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: currentTheme.background }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingTop: 80,
        paddingBottom: 20,
        alignItems: "center",
      }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[ui.typography.title, { color: currentTheme.text }]}>
        Vehicles
      </Text>
      <View
        style={{
          backgroundColor: currentTheme.glassyBackground,
          padding: 20,
          width: "100%",
          borderRadius: 100,
          alignItems: "center",
        }}
      >
        <Link
          href="/modals/add-vehicle"
          style={[
            ui.controls.LinkButton,
            {
              color: currentTheme.text,
              backgroundColor: currentTheme.btnBackground,
              width: "50%",
              textAlign: "center",
            },
          ]}
        >
          Add Vehicle
        </Link>

        {vehicles.map((item) => {
          const isSelected = item.vehicle_id === activeVehicleId;
          return (
            <View
              key={item.vehicle_id}
              style={[
                ui.shadows.floatingPill,
                {
                  width: "100%",
                  padding: 25,
                  marginTop: 10,
                  backgroundColor: isSelected
                    ? currentTheme.glassySelectedBackground
                    : currentTheme.glassyCardBackground,
                  borderRadius: 50,
                },
              ]}
            >
              <Text
                style={[ui.typography.subtitle, { color: currentTheme.text }]}
              >
                {item.year} {item.make} {item.model} ({item.registration}) ·{" "}
                {item.current_mileage} km
              </Text>

              <View style={{ flexDirection: "row", gap: 5 }}>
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
      </View>
    </ScrollView>
  );
}
