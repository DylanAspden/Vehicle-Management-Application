import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useColorScheme,
  View,
} from "react-native";
import { router } from "expo-router";
import { theme, ui } from "@/constants/theme";
import {
  createVehicleProfileAsync,
  needsInitialMaintenanceTasksAsync,
} from "@/controllers/VehicleController";

export default function AddVehicleModal() {
  const colorScheme = useColorScheme();
  const currentTheme = colorScheme === "dark" ? theme.dark : theme.light;

  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [registration, setRegistration] = useState("");
  const [mileage, setMileage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSaveVehicle = async () => {
    setSubmitting(true);
    const result = await createVehicleProfileAsync({
      make,
      model,
      year: Number(year),
      registration,
      current_mileage: Number(mileage),
    });
    setSubmitting(false);

    if (!result.ok) {
      Alert.alert("Could Not Create Vehicle", result.error, [{ text: "OK" }]);
      return;
    }

    const createdVehicle = result.data.vehicle;
    const needsTasksRes = await needsInitialMaintenanceTasksAsync(
      createdVehicle.vehicle_id,
    );

    Alert.alert("Vehicle Created", result.data.message, [
      {
        text: "OK",
        onPress: () => {
          if (needsTasksRes.ok && needsTasksRes.data) {
            router.replace({
              pathname: "/modals/select-maintenance-preset",
              params: { vehicleId: String(createdVehicle.vehicle_id) },
            });
          } else {
            router.back();
          }
        },
      },
    ]);
  };

  const inputStyle = {
    width: "100%" as const,
    padding: 15,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: currentTheme.glassyBorder,
    backgroundColor: currentTheme.glassyCardBackground,
    color: currentTheme.text,
    marginBottom: 12,
  };

  return (
    <View
      style={{
        backgroundColor: currentTheme.glassyBackground,
        padding: 20,
        marginVertical: 60,
        marginTop: 130,
        width: "100%",
        flexGrow: 1,
        borderRadius: 100,
      }}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          padding: 20,
          paddingVertical: 50,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Text
          style={[
            ui.typography.title,
            { color: currentTheme.text, textAlign: "center" },
          ]}
        >
          Add Vehicle
        </Text>

        <TextInput
          placeholder="Make (e.g. Toyota)"
          placeholderTextColor={currentTheme.tabInactive}
          value={make}
          onChangeText={setMake}
          style={inputStyle}
        />

        <TextInput
          placeholder="Model (e.g. Camry Hybrid)"
          placeholderTextColor={currentTheme.tabInactive}
          value={model}
          onChangeText={setModel}
          style={inputStyle}
        />

        <TextInput
          placeholder="Year (e.g. 2022)"
          placeholderTextColor={currentTheme.tabInactive}
          value={year}
          onChangeText={setYear}
          keyboardType="number-pad"
          style={inputStyle}
        />

        <TextInput
          placeholder="Registration (e.g. ABC123)"
          placeholderTextColor={currentTheme.tabInactive}
          value={registration}
          onChangeText={setRegistration}
          autoCapitalize="characters"
          style={inputStyle}
        />

        <TextInput
          placeholder="Current Mileage in km (e.g. 38400)"
          placeholderTextColor={currentTheme.tabInactive}
          value={mileage}
          onChangeText={setMileage}
          keyboardType="number-pad"
          style={inputStyle}
        />

        <Pressable
          onPress={handleSaveVehicle}
          disabled={submitting}
          style={[
            ui.controls.primaryButton,
            {
              backgroundColor: currentTheme.btnBackground,
              opacity: submitting ? 0.6 : 1,
            },
          ]}
        >
          <Text
            style={[ui.typography.headerTitle, { color: currentTheme.text }]}
          >
            {submitting ? "Saving..." : "Save Vehicle"}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.back()}
          disabled={submitting}
          style={[
            ui.controls.primaryButton,
            { backgroundColor: currentTheme.navBackground, marginTop: 10 },
          ]}
        >
          <Text style={[ui.typography.subtitle, { color: currentTheme.text }]}>
            Cancel
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
