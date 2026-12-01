import { View, Text, ScrollView, useColorScheme } from "react-native";
import { theme, ui } from "@/constants/theme";
import { Link } from "expo-router";

export default function DashboardScreen() {
  const colorScheme = useColorScheme();
  const currentTheme = colorScheme === "dark" ? theme.dark : theme.light;

  // =========================================================================
  // 1. STATE, LIFECYCLE & CONTROLLER HOOKS
  // - Load active vehicle overview via DashboardController (vehicle, health, tasks, recentServices)
  // - Track loading/error state (using Alert popups for user errors, no console.error)
  // - Track mileage input / inline edit visibility & floating bottom-right action menu open/closed state
  // =========================================================================

  // =========================================================================
  // 2. EVENT HANDLERS & NAVIGATION ACTIONS
  // - Refresh dashboard data on screen focus / pull / after mileage or service changes
  // - Validate and save updated odometer mileage via controller
  // - Open Log Service modal (/modals/log-service) or Add/Select Vehicle flows
  // - Open full service history modal (future) or single service record details (future)
  // - Toggle bottom-right vertical action button drawer/overlay
  // =========================================================================

  // =========================================================================
  // 3. NO-VEHICLE / EMPTY SESSION GATE
  // - Conditional display when no vehicle is selected yet: prompt user to select an existing
  //   vehicle on the Vehicles tab or add a new vehicle profile before loading dashboard cards
  // =========================================================================

  return (
    // =======================================================================
    // 4. OUTER SCREEN SCROLL & CONSISTENT GLASSY CONTAINER
    // - Match consistent screen padding, ScrollView behavior, and outer glassy container
    //   used across screens so layout rhythm stays unified
    // =======================================================================
    <ScrollView
      style={{ flex: 1, backgroundColor: currentTheme.background }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingTop: 80,
        paddingBottom: 90,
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
          { backgroundColor: currentTheme.glassyBackground },
        ]}
      >
        {/* =================================================================
            5. HERO CARD: VEHICLE HEALTH SCORE & ANALYTICS
            - Top hero card for health score, condition label, and upcoming/due/overdue summary
            - Displays clean placeholder/pending state until src/engine algorithm is wired
            ================================================================= */}

        {/* =================================================================
            6. VEHICLE DETAILS & ODOMETER CARD
            - Upper-mid card showing active vehicle year, make, model, registration, and current km
            - Includes mileage update control (input + save trigger) backed by controller
            ================================================================= */}

        {/* =================================================================
            7. MAINTENANCE TASKS & REMINDERS CARD
            - Card listing the active vehicle's maintenance tasks, distance/time intervals,
              priority/status indicators, and quick trigger to log service for a task
            ================================================================= */}

        {/* =================================================================
            8. RECENT SERVICE RECORDS CARD (LAST 3 LOGGED)
            - Card header with "Add New Record" (/modals/log-service) and "View All Records"
              (future all-records modal trigger)
            - Renders up to the last 3 service records, each with its own action button
              (future record details view / attachment indicator)
            ================================================================= */}

        {/* =================================================================
            9. TEMPORARY / DEV NAVIGATION LINKS (CLEAN UP OR MOVE TO ACTIONS)
            ================================================================= */}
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
        <Link
          href="/modals/log-service"
          style={[
            ui.controls.LinkButton,
            {
              color: currentTheme.text,
              backgroundColor: currentTheme.btnBackground,
            },
          ]}
        >
          Log Service
        </Link>
      </View>

      {/* ===================================================================
          10. ANCHORED BOTTOM-RIGHT ACTION BUTTONS / COLLAPSIBLE OVERLAY
          - Positioned near bottom-right hugging the screen edge above the tab bar
          - Can toggle open a vertical stack of quick actions (Log Service, Update Mileage,
            Switch Vehicle, View All Records) without cluttering the main card stack
          =================================================================== */}
    </ScrollView>
  );
}
