import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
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
          Set Up Maintenance Tasks
        </Text>

        <Text
          style={[
            ui.typography.subtitle,
            { color: currentTheme.text, textAlign: "center" },
          ]}
        >
          This vehicle doesn't have any maintenance tasks yet. Select a preset
          to load tasks or create your own.
        </Text>

        {AVAILABLE_MAINTENANCE_PRESETS.map((preset) => (
          <View
            key={preset.id}
            style={[
              ui.layout.optionCard,
              ui.shadows.floatingPill,
              {
                backgroundColor: currentTheme.SelectedBackground,
                borderColor: theme.dark.glassyBorder,
              },
            ]}
          >
            <Text
              style={[
                ui.typography.headerTitle,
                { color: currentTheme.text, textAlign: "center" },
              ]}
            >
              {preset.label}
            </Text>
            <Text
              style={[
                ui.typography.subtitle,
                { color: currentTheme.text, textAlign: "center" },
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
                  marginTop: 8,
                  opacity: saving ? 0.6 : 1,
                },
              ]}
            >
              <Text
                style={{
                  color: currentTheme.text,
                  fontWeight: "bold",
                  fontSize: theme.spacing.medium,
                }}
              >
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
            { backgroundColor: currentTheme.btnBackground },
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
            ui.controls.secondaryButton,
            { backgroundColor: currentTheme.navBackground },
          ]}
        >
          <Text
            style={[ui.typography.headerTitle, { color: currentTheme.text }]}
          >
            Skip For Now
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
