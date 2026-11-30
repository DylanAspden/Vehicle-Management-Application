import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  useColorScheme,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { theme, ui } from "@/constants/theme";
import {
  applyMaintenancePresetToVehicleAsync,
  AVAILABLE_MAINTENANCE_PRESETS,
  MaintenancePresetOption,
} from "@/controllers/VehicleController";

export default function SelectMaintenancePresetModal() {
  const colorScheme = useColorScheme();
  const currentTheme = colorScheme === "dark" ? theme.dark : theme.light;
  const { vehicleId } = useLocalSearchParams<{ vehicleId?: string }>();
  const parsedVehicleId = Number(vehicleId);

  const [saving, setSaving] = useState(false);

  const handleSelectPreset = async (preset: MaintenancePresetOption) => {
    setSaving(true);
    const res = await applyMaintenancePresetToVehicleAsync(
      parsedVehicleId,
      preset.id,
    );
    setSaving(false);

    if (!res.ok) {
      Alert.alert("Preset Warning", res.error, [{ text: "OK" }]);
      return;
    }

    Alert.alert("Maintenance Tasks Added", res.data, [
      { text: "OK", onPress: () => router.back() },
    ]);
  };

  const handleCreateOwnPress = () => {
    Alert.alert(
      "Coming Soon",
      "Creating your own custom maintenance tasks isn't implemented yet.",
      [{ text: "OK" }],
    );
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
          paddingVertical: 40,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Text
          style={[
            ui.typography.title,
            { color: currentTheme.text, textAlign: "center" },
          ]}
        >
          Set Up Maintenance Tasks
        </Text>

        <Text
          style={[
            ui.typography.subtitle,
            {
              color: currentTheme.text,
              textAlign: "center",
              marginBottom: 16,
            },
          ]}
        >
          This vehicle doesn't have any maintenance tasks yet. Select a preset
          to load tasks or create your own.
        </Text>

        {AVAILABLE_MAINTENANCE_PRESETS.map((preset) => (
          <View
            key={preset.id}
            style={{
              padding: 16,
              borderRadius: 30,
              marginBottom: 12,
              backgroundColor: currentTheme.glassyCardBackground,
              borderWidth: 1,
              borderColor: currentTheme.glassyBorder,
            }}
          >
            <Text
              style={[ui.typography.headerTitle, { color: currentTheme.text }]}
            >
              {preset.label}
            </Text>
            <Text
              style={[
                ui.typography.subtitle,
                { color: currentTheme.text, marginTop: 4 },
              ]}
            >
              {preset.description}
            </Text>

            <Pressable
              disabled={saving}
              onPress={() => handleSelectPreset(preset)}
              style={[
                ui.controls.primaryButton,
                {
                  backgroundColor: currentTheme.btnBackground,
                  opacity: saving ? 0.6 : 1,
                },
              ]}
            >
              <Text style={{ color: currentTheme.text, fontWeight: "bold" }}>
                {saving ? "Loading Tasks..." : "Use Preset"}
              </Text>
            </Pressable>
          </View>
        ))}

        <Pressable
          disabled={saving}
          onPress={handleCreateOwnPress}
          style={[
            ui.controls.primaryButton,
            { backgroundColor: currentTheme.btnBackground, marginTop: 8 },
          ]}
        >
          <Text
            style={[ui.typography.headerTitle, { color: currentTheme.text }]}
          >
            Create Your Own
          </Text>
        </Pressable>

        <Pressable
          disabled={saving}
          onPress={() => router.back()}
          style={[
            ui.controls.primaryButton,
            { backgroundColor: currentTheme.navBackground, marginTop: 10 },
          ]}
        >
          <Text style={[ui.typography.subtitle, { color: currentTheme.text }]}>
            Skip For Now
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
