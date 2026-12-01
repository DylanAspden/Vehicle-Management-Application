import { useCallback, useState } from "react";
import {
  Alert,
  View,
  Text,
  Pressable,
  ScrollView,
  useColorScheme,
} from "react-native";
import { useFocusEffect, Link, router } from "expo-router";
import { theme, ui } from "@/constants/theme";
import { VehicleProfile } from "@/models";
import {
  prepareVehiclesScreenAsync,
  selectActiveVehicleForDashboard,
  deleteVehicleProfileAsync,
  getVehicleIdsNeedingTasksAsync,
  clearActiveVehicleForDashboard,
} from "@/controllers/VehicleController";

export default function VehiclesScreen() {
  const colorScheme = useColorScheme();
  const currentTheme = colorScheme === "dark" ? theme.dark : theme.light;

  const [vehicles, setVehicles] = useState<VehicleProfile[]>([]);
  const [activeVehicleId, setActiveVehicleId] = useState<number | null>(null);
  const [vehiclesMissingTasks, setVehiclesMissingTasks] = useState<number[]>(
    [],
  );

  const showPopup = (title: string, message: string) => {
    Alert.alert(title, message, [{ text: "OK" }]);
  };

  const refreshVehiclesData = useCallback(async (isMounted?: () => boolean) => {
    const res = await prepareVehiclesScreenAsync();
    if (isMounted && !isMounted()) return;
    if (!res.ok) {
      showPopup("Database Error", res.error);
      return;
    }

    setVehicles(res.data.vehicles);
    setActiveVehicleId(res.data.activeVehicleId);

    const missingRes = await getVehicleIdsNeedingTasksAsync(res.data.vehicles);
    if (isMounted && !isMounted()) return;
    if (!missingRes.ok) {
      showPopup("Task Check Warning", missingRes.error);
      return;
    }

    setVehiclesMissingTasks(missingRes.data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void refreshVehiclesData(() => active);
      return () => {
        active = false;
      };
    }, [refreshVehiclesData]),
  );

  const onSelectActivePress = (vehicleId: number) => {
    if (vehicleId === activeVehicleId) {
      const res = clearActiveVehicleForDashboard();
      if (!res.ok) {
        showPopup("Deselection Failed", res.error);
        return;
      }
      setActiveVehicleId(null);
      return;
    }

    const res = selectActiveVehicleForDashboard(vehicleId);
    if (!res.ok) {
      showPopup("Selection Failed", res.error);
      return;
    }
    setActiveVehicleId(res.data);
  };

  const onDeleteVehiclePress = (item: VehicleProfile) => {
    Alert.alert(
      "Delete Vehicle",
      `Remove ${item.year} ${item.make} ${item.model} (${item.registration})?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const res = await deleteVehicleProfileAsync(item.vehicle_id);
            if (!res.ok) {
              showPopup("Delete Failed", res.error);
              return;
            }

            await refreshVehiclesData();
            showPopup(
              "Vehicle Deleted",
              `${item.year} ${item.make} ${item.model} (${item.registration}) removed.`,
            );
          },
        },
      ],
    );
  };

  const onSetupTasksPress = (vehicleId: number) => {
    router.push({
      pathname: "/modals/select-maintenance-preset",
      params: { vehicleId: String(vehicleId) },
    });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: currentTheme.background }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingTop: 80,
        paddingBottom: 50,
        alignItems: "center",
      }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[ui.typography.title, { color: currentTheme.text }]}>
        Vehicles
      </Text>

      <View
        style={[
          ui.layout.vehiclesContainer,
          { backgroundColor: currentTheme.glassyBackground, paddingBottom: 50 },
        ]}
      >
        <Link
          href="/modals/add-vehicle"
          style={[
            ui.controls.LinkButton,
            {
              color: currentTheme.text,
              backgroundColor: currentTheme.btnBackground,
              textAlign: "center",
              width: "45%",
              alignSelf: "flex-end",
              marginHorizontal: 50,
            },
          ]}
        >
          Add Vehicle
        </Link>

        {vehicles.map((item) => {
          const isSelected = item.vehicle_id === activeVehicleId;
          const needsTasks = vehiclesMissingTasks.includes(item.vehicle_id);

          return (
            <View
              key={item.vehicle_id}
              style={[
                ui.layout.vehicleCard,
                isSelected ? ui.shadows.floatingPill : null,
                {
                  backgroundColor: isSelected
                    ? currentTheme.SelectedBackground
                    : currentTheme.glassyCardBackground,
                  alignItems: "center",
                },
              ]}
            >
              <View>
                <Text
                  style={[
                    ui.typography.headerTitle,
                    { color: currentTheme.text },
                  ]}
                >
                  {isSelected ? "Active · " : ""}
                  {item.year} {item.make} {item.model}
                </Text>
                <Text
                  style={[
                    ui.typography.vehicleMeta,
                    { color: currentTheme.text, marginTop: 2 },
                  ]}
                >
                  {item.registration} · {item.current_mileage.toLocaleString()}{" "}
                  km
                </Text>
              </View>

              <View style={ui.layout.vehicleActionsRow}>
                <Pressable
                  onPress={() => onSelectActivePress(item.vehicle_id)}
                  style={[
                    ui.controls.actionButton,
                    { backgroundColor: currentTheme.btnBackground },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${item.make} ${item.model} for dashboard`}
                >
                  <Text
                    style={[
                      ui.typography.actionButtonText,
                      { color: currentTheme.text },
                    ]}
                  >
                    {isSelected ? "Deselect" : "Select"}
                  </Text>
                </Pressable>

                {needsTasks && (
                  <Pressable
                    onPress={() => onSetupTasksPress(item.vehicle_id)}
                    style={[
                      ui.controls.actionButton,
                      { backgroundColor: theme.colours.warning },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Set up maintenance tasks for ${item.make} ${item.model}`}
                  >
                    <Text
                      style={[
                        ui.typography.actionButtonText,
                        { color: theme.light.text },
                      ]}
                    >
                      Set Up Tasks
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => onDeleteVehiclePress(item)}
                  style={[
                    ui.controls.actionButton,
                    { backgroundColor: currentTheme.navBackground },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${item.make} ${item.model}`}
                >
                  <Text
                    style={[
                      ui.typography.actionButtonText,
                      { color: theme.colours.error },
                    ]}
                  >
                    Delete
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
