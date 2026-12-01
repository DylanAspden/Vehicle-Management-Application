import { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useColorScheme,
  View,
} from "react-native";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import * as DocumentPicker from "expo-document-picker";
import { router, useLocalSearchParams } from "expo-router";
import { theme, ui } from "@/constants/theme";
import { MaintenanceTask } from "@/models";
import {
  getDashboardTasksAsync,
  logCompletedServiceAsync,
} from "@/controllers/DashboardController";
import { AttachmentSourceInput } from "@/services/AttachmentService";

// Format a Date object into NZ display format (DD/MM/YYYY)
function formatNzDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

// Strip non-digits and auto-format up to 8 digits as DD/MM/YYYY
function formatDigitsToNzDate(rawText: string): string {
  const digitsOnly = rawText.replace(/\D/g, "").slice(0, 8);
  if (digitsOnly.length <= 2) {
    return digitsOnly;
  }
  if (digitsOnly.length <= 4) {
    return `${digitsOnly.slice(0, 2)}/${digitsOnly.slice(2)}`;
  }
  return `${digitsOnly.slice(0, 2)}/${digitsOnly.slice(2, 4)}/${digitsOnly.slice(4)}`;
}

// Parse NZ date string (DD/MM/YYYY) into an ISO date string (YYYY-MM-DD) for storage
function parseNzDateToIso(nzDateText: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(nzDateText.trim());
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const candidate = new Date(year, month - 1, day, 12, 0, 0);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }

  return candidate.toISOString().slice(0, 10);
}

export default function LogServiceModal() {
  const colorScheme = useColorScheme();
  const currentTheme = colorScheme === "dark" ? theme.dark : theme.light;
  const { vehicleId, taskId } = useLocalSearchParams<{
    vehicleId?: string;
    taskId?: string;
  }>();

  const parsedVehicleId = Number(vehicleId);
  const preselectedTaskId = Number(taskId);

  const [tasks, setTasks] = useState<MaintenanceTask[]>([]);
  const [loadingTasks, setLoadingTasks] = useState<boolean>(true);
  const [selectedTaskIds, setSelectedTaskIds] = useState<number[]>(() =>
    Number.isInteger(preselectedTaskId) && preselectedTaskId > 0
      ? [preselectedTaskId]
      : [],
  );

  const [pickerDate, setPickerDate] = useState<Date>(() => new Date());
  const [completionDateNz, setCompletionDateNz] = useState<string>(() =>
    formatNzDate(new Date()),
  );
  const [showDatePicker, setShowDatePicker] = useState<boolean>(false);

  const [serviceMileage, setServiceMileage] = useState<string>("");
  const [serviceNotes, setServiceNotes] = useState<string>("");
  const [selectedAttachment, setSelectedAttachment] =
    useState<AttachmentSourceInput | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const themedInputStyle = [
    ui.controls.textInput,
    {
      borderColor: currentTheme.glassyBorder,
      backgroundColor: currentTheme.glassyCardBackground,
      color: currentTheme.text,
    },
  ];

  useEffect(() => {
    let active = true;

    async function loadVehicleTasks() {
      if (!Number.isInteger(parsedVehicleId) || parsedVehicleId <= 0) {
        if (active) setLoadingTasks(false);
        return;
      }

      setLoadingTasks(true);
      const res = await getDashboardTasksAsync(parsedVehicleId);
      if (!active) return;

      setLoadingTasks(false);
      if (!res.ok) {
        Alert.alert("Could Not Load Tasks", res.error, [{ text: "OK" }]);
        return;
      }

      setTasks(res.data);
      setSelectedTaskIds((current) => {
        const validCurrent = current.filter((id) =>
          res.data.some((t) => t.task_id === id),
        );
        if (validCurrent.length > 0) {
          return validCurrent;
        }
        return res.data.length > 0 ? [res.data[0].task_id] : [];
      });
    }

    void loadVehicleTasks();
    return () => {
      active = false;
    };
  }, [parsedVehicleId]);

  const handleToggleTask = (toggledTaskId: number) => {
    setSelectedTaskIds((current) =>
      current.includes(toggledTaskId)
        ? current.filter((id) => id !== toggledTaskId)
        : [...current, toggledTaskId],
    );
  };

  const handleDateChange = (
    event: DateTimePickerEvent,
    selectedDate?: Date,
  ) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }
    if (event.type === "dismissed" || !selectedDate) {
      return;
    }
    setPickerDate(selectedDate);
    setCompletionDateNz(formatNzDate(selectedDate));
  };

  const handleNzDateInputChange = (text: string) => {
    const formatted = formatDigitsToNzDate(text);
    setCompletionDateNz(formatted);

    const parsedIso = parseNzDateToIso(formatted);
    if (parsedIso) {
      const [y, m, d] = parsedIso.split("-").map(Number);
      setPickerDate(new Date(y, m - 1, d, 12, 0, 0));
    }
  };

  const handlePickAttachment = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["image/jpeg", "application/pdf"],
      copyToCacheDirectory: true,
      multiple: false,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return;
    }

    const asset = result.assets[0];
    setSelectedAttachment({
      uri: asset.uri,
      fileName: asset.name,
      mimeType: asset.mimeType ?? null,
      sizeBytes: asset.size ?? null,
    });
  };

  const handleOpenAddTasks = () => {
    if (!Number.isInteger(parsedVehicleId) || parsedVehicleId <= 0) {
      Alert.alert("No Vehicle Selected", "Select a vehicle first.", [
        { text: "OK" },
      ]);
      return;
    }

    router.push({
      pathname: "/modals/select-maintenance-preset",
      params: { vehicleId: String(parsedVehicleId) },
    });
  };

  const handleSaveService = async () => {
    if (selectedTaskIds.length === 0) {
      Alert.alert(
        "Select Task",
        "Choose at least one maintenance task to log this service against.",
        [{ text: "OK" }],
      );
      return;
    }

    const parsedIsoDate = parseNzDateToIso(completionDateNz);
    if (!parsedIsoDate) {
      Alert.alert(
        "Invalid Date",
        "Enter a valid date in NZ format (DD/MM/YYYY) or use the date picker.",
        [{ text: "OK" }],
      );
      return;
    }

    setSubmitting(true);
    let lastWarning: string | null = null;
    let savedAttachment = false;

    for (let i = 0; i < selectedTaskIds.length; i++) {
      const res = await logCompletedServiceAsync(
        {
          vehicle_id: parsedVehicleId,
          task_id: selectedTaskIds[i],
          completion_date: parsedIsoDate,
          service_mileage: Number(serviceMileage),
          service_notes: serviceNotes,
        },
        i === 0 ? selectedAttachment : null,
      );

      if (!res.ok) {
        setSubmitting(false);
        Alert.alert("Could Not Log Service", res.error, [{ text: "OK" }]);
        return;
      }

      if (res.data.attachmentWarning) {
        lastWarning = res.data.attachmentWarning;
      }
      if (res.data.attachment) {
        savedAttachment = true;
      }
    }
    setSubmitting(false);

    const detailMessage = lastWarning
      ? lastWarning
      : savedAttachment
        ? "Service and attachment saved."
        : "Service record saved.";

    Alert.alert("Service Logged", detailMessage, [
      { text: "OK", onPress: () => router.back() },
    ]);
  };

  const hasTasks = tasks.length > 0;

  return (
    <View
      style={[
        ui.layout.modalSheet,
        { backgroundColor: currentTheme.glassyBackground },
      ]}
    >
      <ScrollView
        style={{ flex: 1 }}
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
          Log Service Event
        </Text>

        {loadingTasks ? (
          <Text
            style={[
              ui.typography.subtitle,
              { color: currentTheme.text, textAlign: "center" },
            ]}
          >
            Loading maintenance tasks...
          </Text>
        ) : !hasTasks ? (
          <View
            style={[
              ui.layout.optionCard,
              ui.shadows.floatingPill,
              {
                backgroundColor: currentTheme.glassyCardBackground,
                borderColor: currentTheme.glassyBorder,
                alignItems: "center",
              },
            ]}
          >
            <Text
              style={[
                ui.typography.headerTitle,
                { color: currentTheme.text, textAlign: "center" },
              ]}
            >
              No Maintenance Tasks Yet
            </Text>
            <Text
              style={[
                ui.typography.subtitle,
                { color: currentTheme.text, textAlign: "center" },
              ]}
            >
              Add maintenance tasks or load a preset before logging a completed
              service.
            </Text>

            <Pressable
              onPress={handleOpenAddTasks}
              style={[
                ui.controls.primaryButton,
                { backgroundColor: currentTheme.btnBackground, marginTop: 8 },
              ]}
            >
              <Text
                style={[
                  ui.typography.headerTitle,
                  { color: currentTheme.text },
                ]}
              >
                Add Maintenance Tasks
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Text
              style={[
                ui.typography.subtitle,
                { color: currentTheme.text, textAlign: "center" },
              ]}
            >
              Toggle maintenance tasks ({selectedTaskIds.length} selected)
            </Text>

            <View style={{ gap: theme.spacing.small }}>
              {tasks.map((task) => {
                const isSelected = selectedTaskIds.includes(task.task_id);
                return (
                  <Pressable
                    key={task.task_id}
                    disabled={submitting}
                    onPress={() => handleToggleTask(task.task_id)}
                    style={[
                      ui.layout.optionCard,
                      {
                        backgroundColor: isSelected
                          ? currentTheme.SelectedBackground
                          : currentTheme.glassyCardBackground,
                        borderColor: isSelected
                          ? currentTheme.tabActive
                          : theme.dark.glassyBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        ui.typography.headerTitle,
                        { color: currentTheme.text },
                      ]}
                    >
                      {isSelected ? `✓ ${task.task_name}` : task.task_name}
                    </Text>
                    <Text
                      style={[
                        ui.typography.vehicleMeta,
                        { color: currentTheme.text },
                      ]}
                    >
                      Every {task.distance_interval.toLocaleString()} km or{" "}
                      {task.time_interval} months
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <TextInput
                placeholder="DD/MM/YYYY"
                placeholderTextColor={currentTheme.tabInactive}
                value={completionDateNz}
                onChangeText={handleNzDateInputChange}
                keyboardType="number-pad"
                maxLength={10}
                style={[themedInputStyle, { flex: 1 }]}
              />

              <Pressable
                disabled={submitting}
                onPress={() => setShowDatePicker((prev) => !prev)}
                style={[
                  ui.controls.actionButton,
                  {
                    backgroundColor: currentTheme.btnBackground,
                    minHeight: 48,
                  },
                ]}
              >
                <Text
                  style={[
                    ui.typography.actionButtonText,
                    { color: currentTheme.text },
                  ]}
                >
                  {showDatePicker ? "Close" : "Calendar"}
                </Text>
              </Pressable>
            </View>

            {showDatePicker && (
              <DateTimePicker
                key={pickerDate.getTime()}
                value={pickerDate}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={handleDateChange}
              />
            )}

            <TextInput
              placeholder="Service Mileage in km (e.g. 40500)"
              placeholderTextColor={currentTheme.tabInactive}
              value={serviceMileage}
              onChangeText={setServiceMileage}
              keyboardType="number-pad"
              style={themedInputStyle}
            />

            <TextInput
              placeholder="Service Notes (optional)"
              placeholderTextColor={currentTheme.tabInactive}
              value={serviceNotes}
              onChangeText={setServiceNotes}
              multiline
              style={themedInputStyle}
            />

            <View
              style={[
                ui.layout.optionCard,
                {
                  backgroundColor: currentTheme.glassyCardBackground,
                  borderColor: currentTheme.glassyBorder,
                  alignItems: "center",
                },
              ]}
            >
              <Text
                style={[
                  ui.typography.headerTitle,
                  { color: currentTheme.text, textAlign: "center" },
                ]}
              >
                Receipt / Report (JPEG or PDF, max 10 MB)
              </Text>

              {selectedAttachment ? (
                <>
                  <Text
                    style={[
                      ui.typography.subtitle,
                      { color: currentTheme.text, textAlign: "center" },
                    ]}
                  >
                    {selectedAttachment.fileName ?? "Selected file"}
                  </Text>
                  <Pressable
                    disabled={submitting}
                    onPress={() => setSelectedAttachment(null)}
                    style={[
                      ui.controls.secondaryButton,
                      { backgroundColor: currentTheme.navBackground },
                    ]}
                  >
                    <Text
                      style={[
                        ui.typography.subtitle,
                        { color: currentTheme.text },
                      ]}
                    >
                      Remove File
                    </Text>
                  </Pressable>
                </>
              ) : (
                <Pressable
                  disabled={submitting}
                  onPress={handlePickAttachment}
                  style={[
                    ui.controls.primaryButton,
                    {
                      backgroundColor: currentTheme.btnBackground,
                      marginTop: 4,
                    },
                  ]}
                >
                  <Text
                    style={[
                      ui.typography.actionButtonText,
                      { color: currentTheme.text },
                    ]}
                  >
                    Attach JPEG / PDF
                  </Text>
                </Pressable>
              )}
            </View>

            <Pressable
              disabled={submitting}
              onPress={handleSaveService}
              style={[
                ui.controls.primaryButton,
                {
                  backgroundColor: currentTheme.btnBackground,
                  opacity: submitting ? 0.6 : 1,
                },
              ]}
            >
              <Text
                style={[
                  ui.typography.headerTitle,
                  { color: currentTheme.text },
                ]}
              >
                {submitting ? "Saving..." : "Save Service Log"}
              </Text>
            </Pressable>
          </>
        )}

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
            {hasTasks ? "Cancel" : "Back"}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
