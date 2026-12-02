import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Alert,
  View,
  Text,
  ScrollView,
  useColorScheme,
  TextInput,
  KeyboardAvoidingView,
} from "react-native";
import { useFocusEffect, Link, router } from "expo-router";
import { theme, ui } from "@/constants/theme";
import {
  DashboardOverview,
  deleteServiceRecordAsync,
  prepareDashboardScreenAsync,
  updateVehicleMileageAsync,
} from "@/controllers/DashboardController";
import { evaluateMaintenanceTask } from "@/engine/MaintenanceTask";

export default function DashboardScreen() {
  const colorScheme = useColorScheme();
  const currentTheme = colorScheme === "dark" ? theme.dark : theme.light;

  const [overview, setOverview] = useState<DashboardOverview>({
    vehicle: null,
    health: null,
    tasks: [],
    recentServices: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [mileageInput, setMileageInput] = useState("");
  const [savingMileage, setSavingMileage] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const showPopup = (title: string, message: string) => {
    Alert.alert(title, message, [{ text: "OK" }]);
  };

  const refreshDashboard = useCallback(async (isMounted?: () => boolean) => {
    const res = await prepareDashboardScreenAsync();
    if (isMounted && !isMounted()) return;

    setIsLoading(false);

    if (!res.ok) {
      showPopup("Dashboard Error", res.error);
      return;
    }

    setOverview(res.data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void refreshDashboard(() => active);
      return () => {
        active = false;
      };
    }, [refreshDashboard]),
  );

  const onSaveMileagePress = async () => {
    if (!overview.vehicle) return;

    const trimmed = mileageInput.trim();
    const numericMileage = Number(trimmed);
    if (!trimmed || Number.isNaN(numericMileage)) {
      showPopup("Invalid Mileage", "Enter a valid odometer reading in km.");
      return;
    }

    setSavingMileage(true);
    const res = await updateVehicleMileageAsync(
      overview.vehicle.vehicle_id,
      numericMileage,
    );
    setSavingMileage(false);

    if (!res.ok) {
      showPopup("Mileage Update Failed", res.error);
      return;
    }

    await refreshDashboard();
    setMileageInput("");
    showPopup(
      "Mileage Updated",
      `Odometer set to ${res.data.toLocaleString()} km.`,
    );
  };

  const handleDeleteServiceRecord = (serviceId: number) => {
    Alert.alert(
      "Delete Service Record",
      "Are you sure you want to delete this service entry and any linked attachment?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeletingId(serviceId);
            const res = await deleteServiceRecordAsync(
              serviceId,
              overview.vehicle?.vehicle_id,
            );
            setDeletingId(null);

            if (!res.ok) {
              showPopup("Delete Failed", res.error);
              return;
            }

            await refreshDashboard();
            showPopup("Deleted", "Service record removed.");
          },
        },
      ],
    );
  };

  if (isLoading) {
    return (
      <View
        style={[
          ui.layout.screenCenter,
          { backgroundColor: currentTheme.background },
        ]}
      >
        <ActivityIndicator size="large" color={currentTheme.btnBackground} />
        <Text
          style={[
            ui.typography.subtitle,
            { color: currentTheme.text, marginTop: theme.spacing.medium },
          ]}
        >
          Loading dashboard...
        </Text>
      </View>
    );
  }

  if (!isLoading && !overview.vehicle) {
    return (
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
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
            Dashboard
          </Text>

          <View
            style={[
              ui.layout.vehiclesContainer,
              {
                backgroundColor: currentTheme.glassyBackground,
                paddingVertical: 50,
              },
            ]}
          >
            <View
              style={[
                ui.layout.vehicleCard,
                {
                  backgroundColor: currentTheme.glassyCardBackground,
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
                No Active Vehicle Selected
              </Text>
              <Text
                style={[
                  ui.typography.subtitle,
                  { color: currentTheme.text, textAlign: "center" },
                ]}
              >
                Add a vehicle profile or select one from the Vehicles tab to
                view maintenance reminders, health scores, and service logs.
              </Text>

              <View style={ui.layout.vehicleActionsRow}>
                <Link
                  href="/modals/add-vehicle"
                  style={[
                    ui.controls.LinkButton,
                    {
                      color: currentTheme.text,
                      backgroundColor: currentTheme.btnBackground,
                      textAlign: "center",
                    },
                  ]}
                >
                  Add Vehicle
                </Link>

                <Link
                  href="/vehicles"
                  style={[
                    ui.controls.LinkButton,
                    {
                      color: currentTheme.text,
                      backgroundColor: currentTheme.navBackground,
                      textAlign: "center",
                    },
                  ]}
                >
                  Go to Vehicles
                </Link>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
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
          Dashboard
        </Text>

        <View
          style={[
            ui.layout.vehiclesContainer,
            {
              backgroundColor: currentTheme.glassyBackground,
              paddingVertical: 40,
            },
          ]}
        >
          {overview.vehicle && (
            <View
              style={[
                ui.layout.vehicleCard,
                ui.shadows.floatingPill,
                {
                  backgroundColor: currentTheme.SelectedBackground,
                  borderWidth: 1,
                  borderColor: theme.dark.glassyCardBorder,
                  alignItems: "center",
                },
              ]}
            >
              <Text
                style={[
                  ui.typography.title,
                  {
                    color: currentTheme.text,
                    textTransform: "capitalize",
                    textAlign: "center",
                  },
                ]}
              >
                Vehicle Health Overview
              </Text>

              <Text
                style={[
                  ui.typography.title,
                  {
                    color: currentTheme.text,
                    fontSize: Math.round(36 * theme.scale),
                    marginBottom: 0,
                  },
                ]}
              >
                {overview.health
                  ? `${overview.health.current_score} / 100`
                  : "-- / 100"}
              </Text>

              <Text
                style={[
                  ui.typography.headerTitle,
                  { color: currentTheme.text, textAlign: "center" },
                ]}
              >
                {overview.health
                  ? overview.health.condition_label
                  : "Health Engine Pending"}
              </Text>

              <Text
                style={[
                  ui.typography.subtitle,
                  {
                    color: currentTheme.text,
                    textAlign: "center",
                    opacity: 0.85,
                  },
                ]}
              >
                {overview.health
                  ? `Last updated: ${overview.health.last_calculated}`
                  : `${overview.tasks.length} maintenance tasks configured · ${overview.recentServices.length} services logged`}
              </Text>
            </View>
          )}

          {overview.vehicle && (
            <>
              <View
                style={[
                  ui.layout.vehicleCard,
                  {
                    backgroundColor: currentTheme.glassyCardBackground,
                    borderWidth: 1,
                    borderColor: theme.dark.glassyCardBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    ui.typography.title,
                    {
                      color: currentTheme.text,
                      textAlign: "center",
                    },
                  ]}
                >
                  {overview.vehicle.year} {overview.vehicle.make}{" "}
                  {overview.vehicle.model}
                </Text>

                <Text
                  style={[
                    ui.typography.headerTitle,
                    {
                      color: currentTheme.text,
                      marginTop: 2,
                      textAlign: "center",
                    },
                  ]}
                >
                  Rego: {overview.vehicle.registration} · Current:{" "}
                  {overview.vehicle.current_mileage.toLocaleString()} km
                </Text>
              </View>

              <View
                style={{
                  marginTop: theme.spacing.small,
                  gap: theme.spacing.small,
                  width: "65%",
                }}
              >
                <TextInput
                  placeholder="Update odometer (km)"
                  placeholderTextColor={currentTheme.tabInactive}
                  value={mileageInput}
                  onChangeText={setMileageInput}
                  keyboardType="number-pad"
                  style={{
                    width: "100%",
                    paddingVertical: 12,
                    paddingHorizontal: 18,
                    borderRadius: theme.borderRadius.default,
                    backgroundColor: currentTheme.navBackground,
                    color: currentTheme.text,
                    fontSize: Math.round(16 * theme.scale),
                  }}
                />

                <Pressable
                  onPress={onSaveMileagePress}
                  disabled={savingMileage}
                  style={[
                    ui.controls.primaryButton,
                    {
                      marginTop: 0,
                      backgroundColor: currentTheme.btnBackground,
                      opacity: savingMileage ? 0.6 : 1,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Save updated vehicle mileage"
                >
                  <Text
                    style={[
                      ui.typography.actionButtonText,
                      { color: currentTheme.text },
                    ]}
                  >
                    {savingMileage ? "Saving..." : "Save Mileage"}
                  </Text>
                </Pressable>
              </View>
            </>
          )}

          {overview.vehicle && (
            <View
              style={[
                ui.layout.vehicleCard,
                {
                  backgroundColor: currentTheme.glassyCardBackground,
                  borderWidth: 1,
                  borderColor: theme.dark.glassyCardBorder,
                  paddingHorizontal: 20,
                  paddingVertical: 40,
                },
              ]}
            >
              <Text
                style={[
                  ui.typography.title,
                  { color: currentTheme.text, textAlign: "center" },
                ]}
              >
                Maintenance Tasks & Reminders
              </Text>

              {overview.tasks.length === 0 ? (
                <Text
                  style={[
                    ui.typography.subtitle,
                    {
                      color: currentTheme.text,
                      textAlign: "center",
                      opacity: 0.85,
                    },
                  ]}
                >
                  No maintenance tasks configured for this vehicle yet.
                </Text>
              ) : (
                <View style={{ gap: theme.spacing.small }}>
                  {overview.tasks.map((task) => {
                    const evaluated = evaluateMaintenanceTask(
                      overview.vehicle!,
                      task,
                      overview.recentServices,
                    );

                    return (
                      <View
                        key={task.task_id}
                        style={{
                          padding: theme.spacing.large,
                          borderRadius: theme.borderRadius.default,
                          backgroundColor: currentTheme.navBackground,
                          gap: 5,
                        }}
                      >
                        <Text
                          style={[
                            ui.typography.headerTitle,
                            { color: currentTheme.text },
                          ]}
                        >
                          {task.task_name} · {evaluated.status}
                        </Text>

                        <Text
                          style={[
                            ui.typography.subtitle,
                            { color: currentTheme.text },
                          ]}
                        >
                          Every {task.distance_interval.toLocaleString()} km ·
                          Every {task.time_interval} mo · Priority{" "}
                          {task.priority}/5
                        </Text>

                        <Text
                          style={[
                            ui.typography.vehicleMeta,
                            { color: currentTheme.text, opacity: 0.8 },
                          ]}
                        >
                          Next due: {evaluated.nextDueMileage.toLocaleString()}{" "}
                          km · {evaluated.nextDueDate}
                          {evaluated.overdueFactor > 0
                            ? ` · Overdue ×${evaluated.overdueFactor}`
                            : ""}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          {overview.vehicle && (
            <View
              style={[
                ui.layout.vehicleCard,
                {
                  backgroundColor: currentTheme.glassyCardBackground,
                  borderWidth: 1,
                  borderColor: theme.dark.glassyCardBorder,
                },
              ]}
            >
              <Text
                style={[
                  ui.typography.title,
                  { color: currentTheme.text, textAlign: "center" },
                ]}
              >
                Service Records
              </Text>

              <View
                style={[
                  ui.layout.vehicleActionsRow,
                  { justifyContent: "center" },
                ]}
              >
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/modals/log-service",
                      params: {
                        vehicleId: String(overview.vehicle!.vehicle_id),
                      },
                    })
                  }
                  style={[
                    ui.controls.actionButton,
                    { backgroundColor: currentTheme.btnBackground },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Add new service record"
                >
                  <Text
                    style={[
                      ui.typography.actionButtonText,
                      { color: currentTheme.text },
                    ]}
                  >
                    Add Record
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() =>
                    showPopup(
                      "All Service Records",
                      "Full service history modal is coming soon.",
                    )
                  }
                  style={[
                    ui.controls.actionButton,
                    { backgroundColor: currentTheme.navBackground },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="View all service records"
                >
                  <Text
                    style={[
                      ui.typography.actionButtonText,
                      { color: currentTheme.text },
                    ]}
                  >
                    View All
                  </Text>
                </Pressable>
              </View>

              {overview.recentServices.length === 0 ? (
                <Text
                  style={[
                    ui.typography.subtitle,
                    {
                      color: currentTheme.text,
                      textAlign: "center",
                      opacity: 0.85,
                    },
                  ]}
                >
                  No service records logged yet.
                </Text>
              ) : (
                <View style={{ gap: theme.spacing.small }}>
                  {overview.recentServices.slice(0, 3).map((record) => (
                    <View
                      key={record.service_id}
                      style={{
                        padding: theme.spacing.medium,
                        borderRadius: theme.borderRadius.default,
                        backgroundColor: currentTheme.navBackground,
                        gap: 6,
                      }}
                    >
                      <Text
                        style={[
                          ui.typography.headerTitle,
                          { color: currentTheme.text, textAlign: "center" },
                        ]}
                      >
                        {record.service_mileage.toLocaleString()} km ·{" "}
                        {record.completion_date}
                      </Text>

                      <Text
                        style={[
                          ui.typography.subtitle,
                          { color: currentTheme.text, opacity: 0.85 },
                        ]}
                      >
                        {(Array.isArray(record.task_ids) &&
                        record.task_ids.length > 0
                          ? record.task_ids
                              .map(
                                (taskId) =>
                                  overview.tasks.find(
                                    (task) => task.task_id === taskId,
                                  )?.task_name ?? `Task #${taskId}`,
                              )
                              .join(", ")
                          : "No tasks linked") +
                          (record.service_notes
                            ? ` · ${record.service_notes}`
                            : "")}
                      </Text>

                      <View
                        style={[
                          ui.layout.vehicleActionsRow,
                          { marginTop: 4, justifyContent: "center" },
                        ]}
                      >
                        <Pressable
                          disabled={deletingId === record.service_id}
                          onPress={() =>
                            handleDeleteServiceRecord(record.service_id)
                          }
                          style={[
                            ui.controls.actionButton,
                            {
                              backgroundColor: currentTheme.navBackground,
                              borderWidth: 1,
                              borderColor: currentTheme.glassyCardBorder,
                            },
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`Delete service record ${record.service_id}`}
                        >
                          <Text
                            style={[
                              ui.typography.actionButtonText,
                              { color: theme.colours.error },
                            ]}
                          >
                            {deletingId === record.service_id
                              ? "Deleting..."
                              : "Delete"}
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() =>
                            showPopup(
                              "Service Record Details",
                              "Detailed service view and attachments are coming soon.",
                            )
                          }
                          style={[
                            ui.controls.actionButton,
                            { backgroundColor: currentTheme.btnBackground },
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`View details for service record ${record.service_id}`}
                        >
                          <Text
                            style={[
                              ui.typography.actionButtonText,
                              { color: currentTheme.text },
                            ]}
                          >
                            Details
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
