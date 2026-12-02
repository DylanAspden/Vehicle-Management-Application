import { useState } from "react";
import {
  KeyboardAvoidingView,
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

  const themedInputStyle = [
    ui.controls.textInput,
    {
      borderColor: currentTheme.glassyBorder,
      backgroundColor: currentTheme.glassyCardBackground,
      color: currentTheme.text,
    },
  ];

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView
        style={[
          ui.layout.modalSheet,
          { backgroundColor: currentTheme.glassyBackground },
        ]}
        contentContainerStyle={ui.layout.modalScrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={true}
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
          style={themedInputStyle}
        />

        <TextInput
          placeholder="Model (e.g. Camry Hybrid)"
          placeholderTextColor={currentTheme.tabInactive}
          value={model}
          onChangeText={setModel}
          style={themedInputStyle}
        />

        <TextInput
          placeholder="Year (e.g. 2022)"
          placeholderTextColor={currentTheme.tabInactive}
          value={year}
          onChangeText={setYear}
          keyboardType="number-pad"
          style={themedInputStyle}
        />

        <TextInput
          placeholder="Registration (e.g. ABC123)"
          placeholderTextColor={currentTheme.tabInactive}
          value={registration}
          onChangeText={setRegistration}
          autoCapitalize="characters"
          style={themedInputStyle}
        />

        <TextInput
          placeholder="Current Mileage in km (e.g. 00000)"
          placeholderTextColor={currentTheme.tabInactive}
          value={mileage}
          onChangeText={setMileage}
          keyboardType="number-pad"
          style={themedInputStyle}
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
            ui.controls.secondaryButton,
            { backgroundColor: currentTheme.navBackground },
          ]}
        >
          <Text
            style={[ui.typography.headerTitle, { color: currentTheme.text }]}
          >
            Cancel
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
