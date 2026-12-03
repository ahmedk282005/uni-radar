import { StyleSheet } from "react-native";

// Shared by the join and create forms, so both cards look the same wherever they appear.
export const formStyles = StyleSheet.create({
  card: {
    marginBottom: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    backgroundColor: "#ffffff",
  },
  cardTitle: {
    marginBottom: 12,
    fontSize: 17,
    fontWeight: "600",
  },
  input: {
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#cccccc",
    borderRadius: 8,
  },
  error: {
    marginBottom: 12,
    color: "#b3261e",
  },
  spinner: {
    marginTop: 8,
  },
});
