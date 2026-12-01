import { Dimensions, Platform, StyleSheet } from "react-native";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

// True only for screens wider and taller than a phone (keeps landscape phones at phone scale)
const isTabletLayout =
  Math.min(screenWidth, screenHeight) >= 600 &&
  screenWidth >= 768 &&
  screenHeight >= 900;

const scale = isTabletLayout ? 1.15 : 1;

export const theme = {
  isTabletLayout,
  scale,
  spacing: {
    small: 8,
    medium: 16,
    large: 24,
  },
  borderRadius: {
    default: 50,
  },
  colours: {
    error: "#FF0000",
    warning: "#FFA500",
    success: "#008000",
    shadow: "#000000",
    backdrop: "rgba(0, 0, 0, 0.45)",
    transparent: "transparent",
  },
  light: {
    text: "#000000",
    background: "#addaff",
    navBackground: "#cae6ff",
    btnBackground: "#3aa6ca",
    tabActive: "#083461",
    tabInactive: "#68829b",
    tabHighlight: "#abe4ff",
    glassyBackground: "rgba(131, 216, 255, 0.33)",
    glassyBorder: "rgba(0, 26, 51, 0.88)",
    glassyCardBackground: "rgba(71, 197, 255, 0.2)",
    SelectedBackground: "rgb(133, 216, 255)",
    glassyCardBorder: "rgba(15, 32, 55, 0.85)",
  },
  dark: {
    text: "#FFFFFF",
    background: "#002b4e",
    navBackground: "#001a33",
    btnBackground: "#0a7ea4",
    tabActive: "#FFFFFF",
    tabInactive: "#8E9EAB",
    tabHighlight: "#0a7ea4",
    glassyBackground: "rgba(0, 26, 51, 0.70)",
    glassyBorder: "rgba(180, 231, 255, 0.25)",
    glassyCardBackground: "rgba(22, 44, 75, 0.66)",
    SelectedBackground: "rgb(40, 61, 90)",
    glassyCardBorder: "rgba(180, 231, 255, 0.22)",
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded:
      "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

export const ui = {
  layout: StyleSheet.create({
    screenCenter: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: theme.spacing.large,
    },
    headerWrapper: {
      paddingHorizontal: theme.spacing.medium,
      paddingBottom: theme.spacing.small,
      alignItems: "center",
    },
    vehiclesContainer: {
      width: "100%",
      padding: theme.spacing.medium,
      borderRadius: 100,
      alignItems: "center",
      gap: Math.round(12 * scale),
    },
    vehicleCard: {
      width: "100%",
      padding: Math.round(18 * scale),
      borderRadius: theme.borderRadius.default,
      gap: Math.round(12 * scale),
    },
    vehicleActionsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: Math.round(8 * scale),
    },
    modalSheet: {
      padding: theme.spacing.medium + 4,
      marginVertical: 60,
      marginTop: 130,
      width: "100%" as const,
      flexGrow: 1,
      borderRadius: 100,
    },
    modalScrollContent: {
      flexGrow: 1,
      padding: theme.spacing.medium + 4,
      paddingVertical: 40,
      gap: Math.round(12 * scale),
    },
    optionCard: {
      width: "100%" as const,
      padding: theme.spacing.medium,
      borderRadius: theme.borderRadius.default,
      borderWidth: 1,
      gap: Math.round(8 * scale),
    },
  }),

  typography: StyleSheet.create({
    title: {
      fontSize: Math.round(24 * scale),
      fontWeight: "bold",
      marginBottom: theme.spacing.small,
    },
    headerTitle: {
      fontSize: Math.round(18 * scale),
      fontWeight: "bold",
    },
    subtitle: {
      fontSize: Math.round(16 * scale),
    },
    vehicleMeta: {
      fontSize: Math.round(14 * scale),
      fontWeight: "600",
      opacity: 0.82,
    },
    tabLabel: {
      fontSize: Math.round(15 * scale),
      marginTop: 2,
      paddingBottom: 2,
    },
    actionButtonText: {
      fontSize: Math.round(15 * scale),
      fontWeight: "700",
    },
  }),

  shadows: StyleSheet.create({
    floatingPill: {
      shadowColor: theme.colours.shadow,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.18,
      shadowRadius: 12,
      elevation: 8,
    },
  }),

  navigation: StyleSheet.create({
    pillHeaderContainer: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      width: "100%",
      maxWidth: 900,
      height: Math.round(60 * scale),
      paddingHorizontal: 6,
      borderRadius: theme.borderRadius.default,
      borderWidth: 1.5,
    },
    tabBar: {
      borderTopWidth: 0,
      elevation: 0,
      height: 75,
      alignItems: "center",
      justifyContent: "center",
      paddingTop: 10,
    },
    tabPill: {
      borderRadius: theme.borderRadius.default,
      width: 100,
      height: 52,
      justifyContent: "center",
      alignItems: "center",
      flexDirection: "column",
    },
  }),

  controls: StyleSheet.create({
    iconBtn: {
      width: 100,
      height: 50,
      borderRadius: theme.borderRadius.default,
      justifyContent: "center",
      alignItems: "center",
    },
    LinkButton: {
      margin: 10,
      fontSize: Math.round(16 * scale),
      fontWeight: "bold",
      padding: Math.round(15 * scale),
      borderRadius: theme.borderRadius.default,
    },
    HeaderButton: {
      width: 48,
      height: 48,
      borderRadius: theme.borderRadius.default,
      justifyContent: "center",
      alignItems: "center",
    },
    HeaderSpacer: {
      width: 48,
      height: 48,
    },
    primaryButton: {
      marginTop: theme.spacing.large,
      minHeight: Math.round(48 * scale),
      minWidth: Math.round(160 * scale),
      paddingVertical: Math.round(12 * scale),
      paddingHorizontal: theme.spacing.large,
      borderRadius: theme.borderRadius.default,
      justifyContent: "center",
      alignItems: "center",
    },
    actionButton: {
      minHeight: Math.round(36 * scale),
      width: Math.round(120 * scale),
      paddingVertical: Math.round(8 * scale),
      paddingHorizontal: Math.round(14 * scale),
      borderRadius: theme.borderRadius.default,
      justifyContent: "center",
      alignItems: "center",
    },
    textInput: {
      width: "100%" as const,
      minHeight: Math.round(48 * scale),
      padding: 15,
      borderRadius: theme.borderRadius.default,
      borderWidth: 1,
      fontSize: Math.round(16 * scale),
    },
    secondaryButton: {
      marginTop: 10,
      minHeight: Math.round(48 * scale),
      minWidth: Math.round(160 * scale),
      paddingVertical: Math.round(12 * scale),
      paddingHorizontal: theme.spacing.large,
      borderRadius: theme.borderRadius.default,
      justifyContent: "center" as const,
      alignItems: "center" as const,
    },
  }),
};
